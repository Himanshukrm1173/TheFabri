import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {authenticate, validSession, closeSession, validateBinding, project, authFetch} from '../src/studio/founderAuth.js';
const binding={project,key:'sb_publishable_for_test_only',...Object.fromEntries(['himanshu','anmol'].map(name=>[name,{
  id:randomUUID(), email:name+'@example.invalid',firstLogin:false,
}]))};
const identities=Object.fromEntries(['himanshu','anmol'].map(name=>[name,{...binding[name],email_confirmed_at:new Date().toISOString()}]));
function loginAs(name) {
  let user=identities[name], revoked=false;
  return {
    async signInWithPassword(){return {data:{user,session:{}}};},
    async getUser(){return revoked?{error:{}}:{data:{user}};},
    async signOut({scope}){assert.equal(scope,'local');revoked=true;},
    replace(value){user=value;},
  };
}
test('only the two linked, confirmed Supabase identities can use the dashboard',async()=>{
  for(const name of ['himanshu','anmol']){
    const client=loginAs(name);
    const session=await authenticate(binding,name,'test',()=>client);
    assert.ok(await validSession(session,binding[name]));
    client.replace({...identities[name],id:randomUUID(),user_metadata:{role:'admin'}});
    assert.equal(await validSession(session,binding[name]),false);
    client.replace({...identities[name],email_confirmed_at:null});
    assert.equal(await validSession(session,binding[name]),false);
    client.replace({...identities[name],email:'different@example.invalid'});
    assert.equal(await validSession(session,binding[name]),false);
    client.replace(identities[name]);
    await closeSession(session);
    assert.equal(await validSession(session,binding[name]),false);
  }
  assert.equal(await authenticate(binding,'anmol','test',()=>loginAs('himanshu')),null);
  assert.equal(await authenticate(binding,'visitor','test',()=>loginAs('himanshu')),null);
});
test('wrong project, duplicate identities, non-publishable keys and external destinations fail closed',()=>{
  assert.throws(()=>validateBinding({...binding,project:'other'}));
  assert.throws(()=>validateBinding({...binding,anmol:binding.himanshu}));
  assert.throws(()=>validateBinding({...binding,key:'private'}));
  assert.throws(()=>authFetch('https://example.invalid/auth/v1/token'));
});
test('invalid passwords and service outages never try a second login method',async()=>{
  const reject=status=>()=>({async signInWithPassword(){return {error:{status}};}});
  assert.equal(await authenticate(binding,'anmol','wrong',reject(400)),null);
  await assert.rejects(authenticate(binding,'himanshu','ignored',reject(503)));
});
