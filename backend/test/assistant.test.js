import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { guide, defaults } from '../src/studioGuide.js';
import { publicEntries, validateEntry, reviewRouter, reviewTurn, founderAssistant } from '../src/studio/assistant.js';

const faq = {enabled:true,questions:['Do you do samples?'],answers:['Sample answer','नमूना','Sample hai']};
const key='faq.'+randomUUID();
test('public data is validated, strips extra fields and never returns unpublished FAQs',()=>{
  const rows=Object.entries(defaults).map(([key,entry])=>({key,entry}));
  assert.deepEqual(publicEntries(rows),defaults);
  assert.equal(publicEntries([{key,entry:{...faq,enabled:false}}])[key],undefined);
  const entries=publicEntries([...rows,{key,entry:{...faq,internal:'private'}}]);
  assert.equal(entries[key].internal,undefined);
  assert.equal(guide('Do YOU do samples!',[],entries).reply,faq.answers[0]);
  assert.throws(()=>validateEntry('gift.image',{...defaults['gift.image'],price:50}));
  assert.throws(()=>validateEntry('__proto__',faq));
  assert.throws(()=>validateEntry('policy.delivery',faq));
  assert.throws(()=>validateEntry('gift.image',{...defaults['gift.image'],time:'5–3 days'}));
  assert.throws(()=>validateEntry(key,{...faq,questions:['??']}));
});
test('package edits apply to follow-ups and estimates, with the offline guide intact',()=>{
  const entries=publicEntries([{key:'gift.image',entry:{...defaults['gift.image'],price:59,time:'Within 8 hours'}}]);
  const history=[{sender:'user',text:'I want to make a gift for my gf'}];
  assert.match(guide('what can be made in the 59?',history,entries).reply,/₹59[\s\S]*8 hours/);
  assert.match(guide('what can be made in the 49?',history).reply,/₹49[\s\S]*6 hours/);
  assert.equal(guide('xyzzy').needsReview,true);
});
const payload={id:'a'.repeat(32),token:'b'.repeat(64),question:'Email test@example.invalid or +91 00000 00000',answer:'OTP: 123456 https://example.invalid',consent:1};
test('shared messages are bounded and common contact details and secrets are removed',()=>{
  const turn=reviewTurn({...payload,history:['earlier'],service:'someone@example.invalid'});
  assert.equal(turn.service,'General');
  assert.doesNotMatch(JSON.stringify(turn),/earlier|example|00000|123456|bbbb/);
  for (const patch of [{consent:0},{token:'wrong'},{question:'a'.repeat(1501)}]) {
    assert.throws(()=>reviewTurn({...payload,...patch}));
  }
});
async function serve(t,router) {
  const app=express();
  app.use(express.json(),router);
  app.use((error,_req,res,_next)=>res.sendStatus(error.status||500));
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  return (path,body,headers={})=>fetch('http://127.0.0.1:'+server.address().port+path,
    body ? {method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)} : {});
}
test('review API has no public reads and requires consent, same origin and a token to erase',async t=>{
  let enabled=false;
  const writes=[];
  const router=reviewRouter(()=>enabled,()=>({appendTurn:(hash,turn)=>writes.push([hash,turn]),forgetChat:hash=>writes.push([hash])}));
  const request=await serve(t,router);
  assert.equal((await request('/',payload)).status,503);
  enabled=true;
  assert.equal((await request('/')).status,403);
  assert.equal((await request('/',payload,{'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await request('/',{...payload,consent:false})).status,400);
  assert.equal((await request('/',payload)).status,204);
  assert.equal((await request('/forget',{})).status,400);
  assert.equal((await request('/forget',{token:payload.token})).status,204);
  assert.equal(writes.length,2);
  assert.notEqual(writes[0][0],payload.token);
  assert.equal(writes[0][0],writes[1][0]);
});
test('both founders can publish, and a stale edit fails instead of overwriting',async t=>{
  const router=express.Router();
  let actor='himanshu',revision=0;
  const editors=[];
  router.use((req,res,next)=>{req.account=actor;next()});
  founderAssistant(router, fn=>(req,res,next)=>fn(req,res).catch(next),()=>true,()=>({
    publishAnswer:(_k,version,_v,editor)=>{
      if(version!==revision) return;
      editors.push(editor);
      return ++revision;
    },
  }));
  const request=await serve(t,router);
  assert.equal((await request('/knowledge',{key:'new',revision:0,entry:faq})).status,200);
  actor='anmol';
  const edit={key,revision:1,entry:faq};
  assert.equal((await request('/knowledge',edit)).status,200);
  assert.equal((await request('/knowledge',edit)).status,409);
  assert.deepEqual(editors,['himanshu','anmol']);
});
