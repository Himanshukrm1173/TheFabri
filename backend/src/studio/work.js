// Founder-only operations. The working folder and records live on the studio Mac,
// separate from published assets, portfolio media and the public enquiry API.
import {randomUUID} from 'node:crypto'
import {mkdir,writeFile,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import express from 'express'
import mongoose from 'mongoose'
import {db,check,serial} from './catalogue.js'
import {managed,store} from './postgres.js'

const jobs=()=>db('clientWork')
const directory=()=>join(process.env.STUDIO_LOCAL_DIR,'working-files')
const day=86400000
export const expiry=(gift,at)=>new Date(+at+(gift?30:90)*day)
const clean=(s,max=200)=>{
  check(typeof s==='string'&&s.trim()&&s.length<=max&&!s.includes('\0'),'Complete the required details.')
  return s.trim()
}
const amount=v=>{
  check(typeof v==='string'&&/^\d{1,9}(\.\d{1,2})?$/.test(v)&&Number(v)>0,'Enter a positive amount with up to two decimals.')
  return Math.round(Number(v)*100)
}
async function erase(job){
  for(const file of job.files||[]){
    check(/^[a-f0-9-]{36}$/.test(file.id))
    try{await unlink(join(directory(),file.id))}catch(e){if(e.code!=='ENOENT') throw e}
  }
  await jobs().updateOne({_id:job._id},{$set:{files:[],clearedAt:new Date()}})
}
export async function expireWork(){
  for await(const job of jobs().find({expires:{$lte:new Date()},'files.0':{$exists:true}})) await erase(job)
}
async function lookup(ref){
  check(/^F[SG]-[A-F0-9]{16}$/.test(ref))
  const row=managed()?(await store().inbox(ref.slice(0,2),ref,0))[0]:
    await mongoose.connection.db.collection(ref.startsWith('FG')?'gift_orders':'studio_inquiries').findOne({receipt:ref})
  check(row&&!row.kind,'Select a project or gift enquiry.',404)
  return row
}
function assertActive(job){
  check(!job.clearedAt&&(!job.expires||job.expires>new Date()),'Working files are expired or cleared.',410)
}
export function change(job,lead,body,actor,at=new Date()){
  const event={action:body.action,actor,at}
  const updates={}
  const gift=lead.receipt.startsWith('FG')
  if(body.action==='confirm'){
    check(!job.confirmed && lead.termsVersion && body.approved===true,'Record written client acceptance of the quotation first.')
    const total=amount(body.total)
    check(/^[A-Z]{3}$/.test(body.currency),'Enter a 3-letter currency.')
    updates.confirmed={total,currency:body.currency,scope:clean(body.scope,1000),proof:clean(body.proof),terms:lead.termsVersion,at}
  }else if(body.action==='permission'){
    check(['ai','showcase'].includes(body.use)&&typeof body.allowed==='boolean')
    if(body.allowed&&body.use==='ai') check(lead.photoPreference!=='No AI','This customer requested a non-AI option.')
    event.proof=clean(body.proof)
    event.use=body.use
    event.allowed=body.allowed
    updates[body.use]=body.allowed
  }else if(body.action==='delivery'){
    check(job.confirmed&&!job.delivered&&body.approved===true,'Confirm the project and final handover first.')
    const when=new Date(body.delivered)
    check(Number.isFinite(+when)&&when<=at&&when>=new Date(job.confirmed.at),'Check the delivery date.')
    updates.delivered=when
    updates.expires=expiry(gift,when)
    updates.invoice={id:'INV-'+lead.receipt,at,total:job.confirmed.total}
    event.proof=clean(body.proof)
  }else if(body.action==='extend'){
    assertActive(job)
    const until=new Date(body.until)
    check(job.expires&&until>job.expires&&Number.isFinite(+until)&&body.approved===true,'A later date and explicit client approval are required.')
    event.proof=clean(body.proof)
    event.until=until
    updates.expires=until
  }else if(body.action==='payment'){
    check(job.confirmed&&body.verified===true,'Verify payment before issuing a receipt.')
    const payments=job.payments||[]
    const reference=clean(body.reference,90)
    check(!payments.some(p=>p.reference===reference),'This payment is already recorded.',409)
    const value=amount(body.amount)
    check(payments.reduce((s,p)=>s+p.amount,0)+value<=job.confirmed.total,'Payment exceeds the unpaid balance.')
    updates.payments=[...payments,{id:'RCPT-'+lead.receipt+'-'+(payments.length+1),amount:value,reference,at}]
  }else check(false,'Unknown action.')
  return {updates,event}
}
export function mountWork(router,wrap){
  router.get('/work/:ref',wrap(async(req,res)=>{
    const lead=await lookup(req.params.ref)
    res.json(await jobs().findOne({_id:lead.receipt})||{files:[]})
  }))
  router.post('/work/:ref',wrap(async(req,res)=>serial(async()=>{
    const lead=await lookup(req.params.ref)
    const key={_id:lead.receipt}
    const job=await jobs().findOne(key)||{}
    const body=req.body||{}
    if(body.action==='clear'){
      check(body.proof===lead.receipt&&job.files?.length,'Type the exact reference to permanently remove the managed files.')
      await erase(job)
    }else{
      const {updates,event}=change(job,lead,body,req.account)
      await jobs().updateOne(key,{$set:updates,$push:{events:event}},{upsert:true})
    }
    res.json({ok:true})
  })))
  router.post('/work/:ref/files',express.raw({type:'application/octet-stream',limit:'100mb'}),wrap(async(req,res)=>serial(async()=>{
    const lead=await lookup(req.params.ref)
    const job=await jobs().findOne({_id:lead.receipt})
    check(job?.confirmed&&!job.delivered&&Buffer.isBuffer(req.body)&&req.body.length,'Upload before delivery, after confirmation.')
    assertActive(job)
    const file={id:randomUUID(),name:clean(req.query.name,180),size:req.body.length}
    await mkdir(directory(),{recursive:true,mode:0o700})
    // Register first so a crash never leaves an untracked customer file.
    await jobs().updateOne({_id:job._id},{$push:{files:file}})
    try{await writeFile(join(directory(),file.id),req.body,{flag:'wx',mode:0o600})}
    catch(err){await jobs().updateOne({_id:job._id},{$pull:{files:{id:file.id}}});throw err}
    res.json({ok:true})
  })))
  router.get('/work/:ref/files/:id',wrap(async(req,res)=>{
    await lookup(req.params.ref)
    const job=await jobs().findOne({_id:req.params.ref})
    const file=job?.files?.find(f=>f.id===req.params.id)
    check(file,'File unavailable.',404)
    assertActive(job)
    res.type('application/octet-stream').attachment(file.name).set('Content-Type','application/octet-stream')
    res.sendFile(file.id,{root:directory(),cacheControl:false})
  }))
}
