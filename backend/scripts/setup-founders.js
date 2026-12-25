import { AuthAdminApi } from '@supabase/auth-js';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, isAbsolute } from 'node:path';
import mongoose from 'mongoose';
import { project, authUrl, authFetch, accounts, makeClient, validateBinding, matches, closeSession } from '../src/studio/founderAuth.js';
import { load } from '../src/studio/keychain.js';

const root=process.env.STUDIO_LOCAL_DIR;
const ask=(label,hidden=false)=>{
  process.stdout.write(label);
  try {
    return execFileSync('/bin/zsh',['-f','-c','IFS= read -r'+(hidden?'s':'')+' value || exit 1; print -rn -- "$value"'],
      {encoding:'utf8',stdio:['inherit','pipe','ignore']}).trim();
  } finally { if(hidden) console.log(); }
};
let stage='checking the private configuration';
async function provision() {
  if (!process.stdin.isTTY || !isAbsolute(root) || load('supabase').project!==project) throw Error();
  const plan=JSON.parse(await readFile(join(root,'founder-setup.json'),'utf8'));
  if (!accounts.every(a=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(plan.emails?.[a])) ||
      plan.emails.himanshu===plan.emails.anmol || !/^sb_publishable_[\w-]+$/.test(plan.key)) throw Error();
  await mongoose.connect('mongodb://127.0.0.1:27047/fabri_professional_preview',{serverSelectionTimeoutMS:4000});
  const db=mongoose.connection.db;
  const control=db.collection('studio_control');
  const state=await control.findOne({_id:'founders'});
  if (!state || await db.collection('studio_founders').countDocuments({_id:{$in:accounts}})!==2) throw Error();
  if (state.auth) {validateBinding(state.auth);console.log('Both accounts are already linked.');return;}
  console.log('The Fabri · Founder accounts · Mumbai · Local dashboard only');
  console.log('Himanshu Kumar — '+plan.emails.himanshu+'\nAnmol Mishra — '+plan.emails.anmol);
  console.log('Only continue if these are the correct founder addresses. This creates two admin-confirmed logins.');
  console.log('No invitation emails are sent. Each founder sets a personal password on first sign-in.');
  console.log('Supabase dashboard → The Fabri → Settings → API Keys → Secret keys.');
  console.log('Use a temporary sb_secret_ key for this project. Input is hidden. The key is never saved.');
  if (ask('Type CREATE to confirm both addresses, or Return to cancel: ')!=='CREATE') return;
  const secret=ask('Paste the temporary Supabase secret key here and press Return: ',true);
  if (!secret) return;
  if (!/^sb_secret_[\w-]{15,}$/.test(secret)) {console.log('Use a Supabase project secret key starting with sb_secret_.');return;}
  const admin=new AuthAdminApi({url:authUrl,headers:{apikey:secret},fetch:authFetch});
  stage='checking the project secret';
  const {error:denied}=await admin.listUsers({page:1,perPage:1});
  if (denied) throw denied;
  const binding={key:plan.key,project};
  const folder=join(root,'founder-start');
  await mkdir(folder,{mode:0o700,recursive:true});
  if (((await stat(folder)).mode & 0o077)!==0) throw Error();
  for(const name of accounts) {
    stage='creating the '+name+' login';
    const email=plan.emails[name];
    const file=join(folder,name+'.txt');
    let password;
    try {
      const lines=await readFile(file,'utf8');
      password=lines.match(/^Temporary password: (\S+)$/m)?.[1];
      if (!password || !lines.includes('Login: '+email+'\n')) throw Error();
    } catch(err) {
      if(err.code!=='ENOENT')throw err;
      password=randomBytes(27).toString('base64url')+'!a1Z';
      await writeFile(file,'The Fabri · '+name+' · First sign-in only\nLogin: '+email+'\nTemporary password: '+password+'\nChoose a new password on the dashboard. Keep your existing authenticator.\n',{mode:0o600,flag:'wx'});
    }
    // Never adopt an existing account by email alone or reset its password.
    const created=await admin.createUser({email,password,email_confirm:true});
    if(created.error && !['email_exists','user_already_exists'].includes(created.error.code)) throw created.error;
    stage='verifying the '+name+' login';
    const client=makeClient(plan.key);
    const login=await client.signInWithPassword({email,password});
    if (login.error || !login.data.session) throw login.error || Error();
    try {
      const verified=await client.getUser();
      if(verified.error || !verified.data.user) throw Error();
      const who={id:verified.data.user.id,email,firstLogin:true};
      if (!matches(who,verified.data.user) || !matches(who,login.data.user) ||
          (created.data?.user && !matches(who,created.data.user))) throw Error();
      binding[name]=who;
    } finally { await closeSession({client}); }
    console.log(name+' · Verified.');
  }
  stage='linking both accounts';
  validateBinding(binding);
  const result=await control.updateOne({_id:'founders',version:state.version,auth:{$exists:false}},
    {$set:{auth:binding},$inc:{version:1}});
  if(result.modifiedCount!==1)throw Error();
  console.log('Both Supabase logins are active. Remove the temporary secret key in Supabase now.');
  console.log('First sign-in files are in the private founder-start folder. Give each person only their own file.');
  execFileSync('/usr/bin/open',[folder],{stdio:'ignore'});
}
provision().catch(error=>{
  console.log('Setup stopped while '+stage+'.');
  if ([401,403].includes(error?.status))console.log('Check the secret key belongs to The Fabri in the business organisation.');
  else if (error?.status===429)console.log('The service is temporarily rate limited. Wait before retrying.');
  else console.log('Check the local preview, project and network. Retry using the same private folder. Existing accounts will not be reset.');
  process.exitCode=1;
}).finally(()=>mongoose.disconnect());
