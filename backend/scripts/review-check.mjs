// Exercise only an isolated ephemeral local database, with mail off and synthetic customers.
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,mkdir,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import net from 'node:net'
const root=await mkdtemp(join(tmpdir(),'fabri-test-'))
const tmpServer=net.createServer().listen(0,'127.0.0.1')
await once(tmpServer,'listening')
const port=tmpServer.address().port
tmpServer.close()
await mkdir(join(root,'db'))
const database=spawn('mongod',['--dbpath',join(root,'db'),'--bind_ip','127.0.0.1','--port',String(port),'--logpath',join(root,'db.log')],{stdio:'ignore'})
let server
try{
  for(let i=0;i<80;i++){
    if(database.exitCode!==null)throw Error('Test database unavailable')
    const started=await readFile(join(root,'db.log'),'utf8').catch(()=>'')
    if(started.includes('Waiting for connections'))break
    await wait(150)
  }
  Object.assign(process.env,{STUDIO_LOCAL_DIR:root,PORT:'0',FABRI_REVIEW:'1',BIND_HOST:'127.0.0.1',STUDIO_ADMIN:'local',STUDIO_ASSISTANT_ENABLED:'true',STUDIO_DATABASE:'off',STUDIO_GMAIL_KEYCHAIN:'false',ENQUIRY_MAIL_ENABLED:'false',STUDIO_LOCAL_AI:'off',MONGO_URI:'mongodb://127.0.0.1:'+port+'/isolated'})
  ;({server}=await import('../src/index.js'))
  if(!server.listening) await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  let cookie=''
  const call=(path,data,raw=false)=>fetch(origin+path,{headers:{origin,cookie,'Content-Type':raw?'application/octet-stream':'application/json'},...(data?{method:'POST',body:raw?data:JSON.stringify(data)}:{})})
  const admin=async(path,data,raw=false)=>{
    const res=await call('/studio-admin/'+path,data,raw)
    if(res.status!==200)throw Error(path+' '+res.status+' '+(await res.text()).slice(0,160))
    if(path==='login') cookie=res.headers.get('set-cookie').split(';')[0]
    return res.json()
  }
  for(let i=0;i<60;i++){
    if((await call('/studio-admin/auth-mode')).ok)break
    await wait(200)
  }
  assert.equal((await call('/studio-admin/latest')).status,401)
  assert.ok((await call('/studio-admin/work.js')).ok)
  const password=(await readFile(join(root,'himanshu-access.txt'),'utf8')).match(/Password: (.+)/)[1]
  await admin('login',{account:'himanshu',password})
  assert.ok((await admin('knowledge')).rows.length>10)
  assert.ok((await (await call('/api/chat/knowledge')).json()).entries['gift.image'].price)
  assert.ok((await call('/studio-admin/work.js')).ok)
  const chat={consent:1,question:'Can I ask for help?',answer:'Yes',id:'f'.repeat(32),token:'c'.repeat(64)}
  assert.equal((await call('/api/chat/review',chat)).status,204)
  assert.equal((await admin('conversations')).items.length,1)
  assert.equal((await call('/api/chat/review/forget',{token:chat.token})).status,204)
  assert.equal((await admin('conversations')).items.length,0)
  console.log('Private sign-in, knowledge, optional chat and erasure passed')
  for(const channel of ['FS','FG']){
    const gift=channel==='FG',url=gift?'/api/gift-orders':'/api/inquiries'
    const base={name:'Test customer',phone:'+12025550108',message:'Test only'}
    for(const kind of ['Callback','Support']){
      const result=await call(url,{...base,requestId:crypto.randomUUID(),kind,method:'WhatsApp'})
      assert.equal(result.status,201)
      const saved=await result.json()
      assert.equal(saved.emailCopy,'unavailable')
      assert.equal((await admin('latest'))[channel],saved.receipt)
      const row=(await admin('inbox?channel='+channel+'&receipt='+saved.receipt)).items[0]
      assert.equal(row.kind,kind)
      assert.equal(row.phone,base.phone)
    }
    const customer={...base,requestId:crypto.randomUUID(),...(gift?{occasion:'birthday',packageId:'image'}:{service:'Websites'})}
    assert.equal((await call(url,customer)).status,400)
    const receipt=(await (await call(url,{...customer,acceptedTerms:true})).json()).receipt
    const path='work/'+receipt
    const proof='Synthetic approval'
    await admin(path,{action:'confirm',approved:true,proof,total:'199',currency:'INR',scope:'Demo'})
    await admin(path,{action:'payment',verified:true,amount:'199',reference:'Synthetic payment'})
    await admin(path,{action:'permission',use:'ai',allowed:true,proof})
    await admin(path+'/files?name=example.txt',Buffer.from('Test bytes'),true)
    const job=await admin(path)
    assert.equal(job.payments[0].amount,19900)
    assert.equal(job.ai,true)
    const download='/studio-admin/'+path+'/files/'+job.files[0].id
    assert.equal(await (await call(download)).text(),'Test bytes')
    const now=new Date()
    await admin(path,{action:'delivery',proof,approved:true,delivered:now})
    const delivered=await admin(path)
    assert.equal(Date.parse(delivered.expires)-now,(gift?30:90)*86400000)
    assert.equal(delivered.invoice.total,19900)
    await admin(path,{action:'extend',until:new Date(+now+150*86400000),approved:true,proof})
    await mongoose.connection.db.collection('studio_clientWork').updateOne({_id:receipt},{$set:{expires:new Date(0)}})
    assert.equal((await call(download)).status,410)
    await (await import('../src/studio/work.js')).expireWork()
    assert.equal((await readdir(join(root,'working-files'))).length,0)
    assert.equal((await admin(path)).invoice.total,19900)
    console.log(channel,'inbox, callbacks, support, acceptance, payment, consent, invoice, extension and timed cleanup passed')
  }
}finally{
  server?.close()
  await mongoose.disconnect()
  database.kill('SIGTERM')
}
