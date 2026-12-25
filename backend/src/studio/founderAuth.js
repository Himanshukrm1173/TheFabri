import { AuthClient } from '@supabase/auth-js';
import { randomUUID } from 'node:crypto';

export const project = 'tvcnmschwjlvodzirpbf';
export const authUrl = 'https://' + project + '.supabase.co/auth/v1';
export const accounts = ['himanshu', 'anmol'];
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function validateBinding(binding) {
  if (binding?.project !== project || !/^sb_publishable_[\w-]+$/.test(binding.key) ||
      !accounts.every(name => uuid.test(binding[name]?.id) && typeof binding[name]?.email === 'string'
        && binding[name].email.includes('@') && typeof binding[name].firstLogin==='boolean') ||
      binding.himanshu.id === binding.anmol.id || binding.himanshu.email.toLowerCase()===binding.anmol.email.toLowerCase()) {
    throw Error('Founder configuration unavailable.');
  }
  return binding;
}

export function matches(identity, user) {
  return !!identity && !!user?.email_confirmed_at && !user.is_anonymous && identity.id===user.id &&
    typeof user.email==='string' && identity.email===user.email.trim().toLowerCase();
}

export function authFetch(input, options={}) {
  if (!String(input).startsWith(authUrl + '/')) throw Error('Unexpected authentication endpoint.');
  return fetch(input,{...options,redirect:'error',signal:AbortSignal.timeout(12000)});
}

// One in-memory client for each successful sign-in. Never send provider tokens
// to the dashboard or share client storage across founders.
export function makeClient(key) {
  if (!/^sb_publishable_[\w-]+$/.test(key)) throw Error('Invalid client key.');
  return new AuthClient({
    url:authUrl, headers:{apikey:key}, persistSession:false, autoRefreshToken:false,
    detectSessionInUrl:false, storageKey:'studio-'+randomUUID(), fetch:authFetch,
  });
}

export async function closeSession(session) {
  if (!session) return;
  try { await session.client.signOut({scope:'local'}); } catch { /* Local cookie already invalidated. */ }
}

export async function authenticate(binding, account, password, create=makeClient) {
  validateBinding(binding);
  if (!accounts.includes(account)) return null;
  const identity=binding[account], client=create(binding.key);
  const {data,error}=await client.signInWithPassword({email:identity.email,password});
  if (error && (!error.status || error.status>=500)) throw Error('Authentication service unavailable.');
  if (error || !data?.session) return null;
  const session={client, id:identity.id};
  try {
    if (matches(identity,data.user) && await validSession(session,identity)) return session;
  } catch (err) { await closeSession(session); throw err; }
  await closeSession(session);
  return null;
}

export async function validSession(session,identity) {
  if (!session || session.id!==identity?.id) return false;
  // getUser goes to Auth. The SDK refreshes an expired token in memory.
  session.pending ??= session.client.getUser().finally(()=>{session.pending=null;});
  const {data,error}=await session.pending;
  return !error && matches(identity,data.user);
}
