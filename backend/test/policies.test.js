import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guide} from '../src/studioGuide.js'
import {change,expiry} from '../src/studio/work.js'
for(const gift of [false,true]){
  test((gift?'Gifts':'Studio')+' audited questions',()=>{
    for(const [text,re] of [
      ['Do I get a receipt?',/receipt/],['How do I get a progress update?',/Support/],
      ['What if you cannot complete my project?',/full refund/],['What is your support email?',/hello@thefabri.online/],
      ['Will you keep my photos private?',/permission/],['How do I opt out of AI photo processing?',/decline/],
      ['Can I have a sample?',/sample|preview/],['Do you work outside India?',/worldwide/],
      ['Who owns the project?',/transferable/],['What are your payment methods?',/international bank transfer/],
      ['मुझे रसीद मिलेगी?',/रसीद/],['mujhe invoice kab milega?',/milega/],
    ])assert.match(guide(text,[],undefined,gift).reply,re,text)
  })
  test((gift?'Gifts':'Studio')+' approval, documents, consent and retention',()=>{
    const lead={receipt:gift?'FG-TEST':'FS-TEST',termsVersion:'v1'}
    const job={}
    const now=new Date('2025-01-01T00:00:00Z')
    const act=(action,options={})=>Object.assign(job,change(job,lead,{action,...options},'test',now).updates)
    const proof='Written acceptance ABC'
    const terms={proof,scope:'Project',currency:'INR',total:'600.00'}
    assert.throws(()=>act('confirm',terms))
    act('confirm',{...terms,approved:true})
    const tx={reference:'A',amount:'200',verified:true}
    act('payment',tx)
    assert.throws(()=>act('payment',tx))
    assert.throws(()=>act('payment',{...tx,reference:'B',amount:'401'}))
    assert.throws(()=>act('payment',{...tx,reference:'B',verified:false}))
    assert.equal(job.payments[0].amount,20000)
    act('permission',{use:'ai',proof,allowed:true})
    act('permission',{use:'showcase',proof,allowed:false})
    assert.equal(job.showcase,false)
    assert.equal(job.ai,true)
    act('permission',{use:'ai',proof,allowed:false})
    lead.photoPreference='No AI'
    assert.throws(()=>act('permission',{use:'ai',proof,allowed:true}))
    act('delivery',{approved:true,proof,delivered:now.toISOString()})
    assert.equal(job.invoice.total,60000)
    assert.equal(+job.expires-+now,(gift?30:90)*86400000)
    job.expires=expiry(gift,new Date())
    const until=new Date(Date.now()+120*86400000)
    assert.throws(()=>act('extend',{until,proof}))
    act('extend',{until,proof,approved:true})
    assert.equal(+job.expires,+until)
  })
}
