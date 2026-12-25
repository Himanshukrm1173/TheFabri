import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Secret, TOTP } from 'otpauth';
import { activity, check, db } from './catalogue.js';
import { authenticate, closeSession, validSession, validateBinding } from './founderAuth.js';

export const founders = ['himanshu', 'anmol'];
const scryptAsync = promisify(scrypt);
const sessions = new Map();
const failures = new Map();
const sessionTime = 2 * 60 * 60 * 1000;
const maxAge = 48 * 60 * 60 * 1000;
const hash = (password, salt) => scryptAsync(password, salt, 64, { N: 32768, maxmem: 67108864 });
export const cookieName = process.env.FABRI_REVIEW==='1' ? 'fabri_review' : 'fabri_studio';
export const cookieSettings = { path: '/studio-admin', sameSite: 'strict', httpOnly: true };

export async function initialiseAccess() {
  const root = process.env.STUDIO_LOCAL_DIR;
  check(root && isAbsolute(root), 'Provide an absolute private directory.');
  await mkdir(root, { mode: 0o700, recursive: true });
  const real = await realpath(root);
  const repo = await realpath(fileURLToPath(new URL('../../../', import.meta.url)));
  check(real !== repo && !real.startsWith(repo + sep), 'Use a private folder outside the repository.');
  for (const account of founders) {
    if (await db('founders').findOne({ _id: account })) continue;
    const salt = randomBytes(16).toString('hex');
    const password = randomBytes(24).toString('base64url');
    const secret = new Secret({ size: 20 }).base32;
    const digest = (await hash(password, salt)).toString('hex');
    // Never overwrite a previous owner's credential file or write it to the source tree.
    await writeFile(join(real, account + '-access.txt'), [
      'The Fabri · Private local access',
      'Account: ' + account,
      'Password: ' + password,
      'Authenticator setup key: ' + secret,
      'Use a time-based code, 6 digits, SHA1, 30 seconds. This key is NOT the code.',
      'Store your password and authenticator separately, then remove this file. Keep both private.',
    ].join('\n') + '\n', { flag: 'wx', mode: 0o600 });
    await db('founders').insertOne({ _id: account, salt, digest, secret, lastCounter: -1 });
  }
  await db('control').updateOne({ _id: 'founders' }, { $setOnInsert: {
    owner: 'himanshu', suspended: null, proposal: null, version: 1,
  } }, { upsert: true });
}

const rawControl = () => db('control').findOne({ _id: 'founders' });
export const control = () => db('control').findOne({ _id:'founders' }, { projection:{auth:0} });
function bindingFor(state) {
  check(state, 'Founder access unavailable.', 503);
  return Object.hasOwn(state,'auth') ? validateBinding(state.auth) : null;
}
export async function authMode() {
  return bindingFor(await rawControl()) ? 'supabase' : 'local';
}
const tokenOf = req => req.headers.cookie?.match(new RegExp('(?:^|;\\s*)'+cookieName+'=([a-f0-9]{64})(?:;|$)'))?.[1];

function forget(token) {
  const session=sessions.get(token);
  sessions.delete(token);
  if(session?.remote) void closeSession(session.remote);
}
export function signOut(req, res) {
  forget(tokenOf(req));
  res.clearCookie(cookieName, cookieSettings);
}

export async function identify(req) {
  const token=tokenOf(req), entry=sessions.get(token);
  if(!entry || entry.until<=Date.now()) {
    forget(token);
    check(false,'Sign in to continue.',401);
  }
  const state=await rawControl(), binding=bindingFor(state);
  const identity=binding?.[entry.account];
  if(state.suspended===entry.account || !!binding!==!!entry.remote ||
      (binding && (identity.firstLogin || !await validSession(entry.remote,identity)))) {
    forget(token);
    check(false,'Sign in to continue.',401);
  }
  check(sessions.get(token)===entry,'Sign in to continue.',401);
  return entry.account;
}

async function verify(account, password, secondFactor, nextPassword) {
  const error = 'Check your password and, if requested, enter a fresh authenticator code.';
  check(founders.includes(account) && typeof password === 'string' && password.length <= 128, error, 403);
  const now = Date.now();
  const recent = (failures.get(account) || []).filter(time => time > now - 60000);
  check(recent.length < 6, 'Wait a minute before trying again.', 429);
  failures.set(account, [...recent, now]);
  const state=await rawControl(), binding=bindingFor(state);
  check(state.suspended!==account,error,403);
  const user = await db('founders').findOne({ _id:account });
  check(user,error,403);
  let remote;
  if (binding) {
    check(password.length>0,error,403);
    remote=await authenticate(binding,account,password);
    check(remote,error,403);
    if (binding[account].firstLogin) {
      try {
        check(secondFactor===undefined,error,403);
        if (!nextPassword) return {changeRequired:true};
        check(typeof nextPassword==='string' && nextPassword.trim().length>=12 &&
          nextPassword.length<=128 && nextPassword!==password,
          'Choose a different password of 12 to 128 characters.');
        const changed=await remote.client.updateUser({password:nextPassword});
        check(!changed.error && changed.data.user?.id===binding[account].id,
          'Could not change the password. Choose a strong, unique password and retry.');
        const updated=await db('control').updateOne({
          _id:'founders', ['auth.'+account+'.id']:binding[account].id,
          ['auth.'+account+'.firstLogin']:true,
        },{$set:{['auth.'+account+'.firstLogin']:false}});
        check(updated.modifiedCount===1,'Sign in again with your new password.',409);
        return {changed:true};
      } finally {await closeSession(remote);}
    }
  } else {
    check(timingSafeEqual(await hash(password,user.salt),Buffer.from(user.digest,'hex')),error,403);
  }
  if(secondFactor!==undefined) await closeSession(remote);
  if (secondFactor !== undefined) {
    check(typeof secondFactor === 'string' && /^\d{6}$/.test(secondFactor), error, 403);
    const otp = new TOTP({ secret: user.secret, issuer: 'The Fabri', label: account });
    const delta = otp.validate({ token: secondFactor, timestamp: now, window: 1, afterCounter: user.lastCounter });
    check(delta !== null, error, 403);
    const counter = otp.counter({ timestamp: now }) + delta;
    const consumed = await db('founders').updateOne({ _id: account, lastCounter: { $lt: counter } }, { $set: { lastCounter: counter } });
    check(consumed.modifiedCount === 1, error, 403);
  }
  failures.delete(account);
  return {remote};
}

export async function login(req, res) {
  const {account,password,nextPassword}=req.body;
  const verified=await verify(account,password,undefined,nextPassword);
  if (verified.changeRequired || verified.changed) return verified;
  check((await control()).suspended !== account, 'Access is suspended.', 403);
  for (const [key, entry] of sessions) {
    if (entry.until <= Date.now() || entry.account === account) forget(key);
  }
  const token = randomBytes(32).toString('hex');
  try { await activity(account,'Signed in'); }
  catch(error) { await closeSession(verified.remote); throw error; }
  sessions.set(token, {account, remote:verified.remote, until:Date.now()+sessionTime});
  res.cookie(cookieName, token, { ...cookieSettings, maxAge: sessionTime });
  return {ok:true};
}

export function reauthenticate(account, body) {
  // Never let a missing code select the password-only login path.
  return verify(account, body.password, body.code || '');
}

export async function govern(account, body) {
  const state = await control();
  const { action, target } = body;
  const pending = state.proposal && new Date(state.proposal.at).getTime() + maxAge > Date.now() ? state.proposal : null;
  let update, detail;
  if (action === 'approve' || action === 'cancel') {
    check(pending && body.id === pending.id, 'Refresh to see the latest request.', 409);
    update = { proposal: null };
    detail = pending.action + ' ' + pending.target;
    if (action === 'approve') {
      check(pending.by !== account, 'The other founder must approve.', 403);
      await reauthenticate(account, body);
      if (pending.action === 'owner') update.owner = pending.target;
      else update.suspended = pending.target;
    }
  } else {
    check(!pending && founders.includes(target), 'Check the founder and pending changes.', 409);
    if (action === 'reinstate') {
      check(state.suspended === target && account === state.owner, 'Only the active owner can reinstate access.', 403);
      update = { suspended: null, proposal: null };
    } else {
      check(['owner', 'suspend'].includes(action) && !state.suspended && target !== state.owner,
        'Transfer ownership before removing the owner’s access.', 409);
      update = { proposal: { id: randomUUID(), action, target, by: account, at: new Date() } };
    }
    await reauthenticate(account, body);
    detail = target;
  }
  const result = await db('control').updateOne({ _id: state._id, version: state.version },
    { $set: update, $inc: { version: 1 } });
  check(result.modifiedCount === 1, 'A founder just changed this request. Refresh.', 409);
  if (update.suspended) {
    for (const [token, entry] of sessions) if (entry.account === update.suspended) forget(token);
  }
  await activity(account, action, detail);
}
