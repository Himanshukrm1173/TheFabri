import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freeCapacity, validLink, removeCloud} from '../src/studio/cloud.js';
import {createPool,repository} from '../src/studio/postgres.js';

test('only a verified Free plan with headroom can accept studio uploads',()=>{
  const free={plan:'Free',credits:{limit:25,usage:0.5}};
  assert.ok(freeCapacity(free));
  for(const input of [{},{...free,plan:'Plus'},{plan:'Free',credits:{limit:25,usage:24.4}}]) {
    assert.equal(freeCapacity(input),false);
  }
});
test('portfolio links stay in the designated account and cannot be removed by dashboard cleanup',async()=>{
  const file={resource:'image',cloudId:'the-fabri/portfolio/example',format:'webp'};
  const url='https://res.cloudinary.com/ycaecbwi/image/authenticated/s--example--/v1/the-fabri/portfolio/example.webp';
  assert.ok(validLink(url,file));
  for(const other of [url+'?token=x',url.replace('ycaecbwi','other'),url.replace('authenticated','upload'),url.replace('.com','.com.example.org')]) {
    assert.equal(validLink(other,file),false);
  }
  await assert.rejects(removeCloud(file),/Unknown media/);
});
test('database client rejects unexpected hosts before opening a connection',()=>{
  assert.throws(()=>createPool({project:'x'.repeat(20),host:'example.com',password:'test'}));
});
test('replayed requests read the first receipt without replacing details',async()=>{
  const receipt='FS-1234567890ABCDEF',calls=[];
  const db=repository({async query(sql,args) {
    calls.push({sql,args});
    return {rows:calls.length===1?[]:[{details:{name:'Example'},receipt,emailCopy:'pending'}]};
  }});
  const saved=await db.saveEnquiry('FS',{name:'Changed',_id:'example',receipt:'ignored'});
  assert.equal(saved.receipt,receipt);
  assert.equal(saved.name,'Example');
  assert.match(calls[0].sql,/on conflict.*do nothing/);
  assert.match(calls[1].sql,/select/);
});

import { credentials, setupMessage } from '../src/studio/mediaSetup.js';
import { checkAccount } from '../src/studio/cloud.js';
test('setup recognises copied labels, rejects masked fields and never echoes the key',()=>{
  const value='fake_value_for_tests';
  const pair=credentials(' API Key: 1234567890 ', 'CLOUDINARY_API_SECRET="'+value+'"');
  assert.equal(pair.settings.api_secret,value);
  assert.equal(credentials('not a number',value).error,'KEY_FORMAT');
  assert.equal(credentials('1234567890','*************').error,'SECRET_FORMAT');
  const refusal=setupMessage({error:{http_code:401,message:value}},'account');
  assert.match(refusal,/401/);
  assert.ok(!refusal.includes(value));
  assert.match(setupMessage({http_code:404},'portfolio'),/image/);
  assert.match(setupMessage(new Error(value),'keychain'),/Keychain/);
});
test('setup verifies free capacity and the exact private asset even without optional folder metadata',async()=>{
  const settings=credentials('1234567890','fake_value_for_tests').settings;
  const usage=async()=>({plan:'Free',credits:{usage:0.19,limit:25}});
  const resource=async (public_id,options)=>({public_id,bytes:122098,type:options.type,resource_type:options.resource_type});
  const stages=[];
  await checkAccount(settings,s=>stages.push(s),{usage,resource});
  assert.deepEqual(stages,['portfolio']);
  await assert.rejects(checkAccount(settings,undefined,{usage:async()=>({plan:'Paid'})}),{code:'NOT_FREE'});
  await assert.rejects(checkAccount(settings,undefined,{usage,resource:async(...a)=>({...await resource(...a),asset_folder:'other'})}),{code:'WRONG_ASSET'});
  await assert.rejects(checkAccount(settings,undefined,{usage,resource:async(...a)=>({...await resource(...a),type:'upload'})}),{code:'WRONG_ASSET'});
});
