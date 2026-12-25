import { createHash, randomInt } from 'node:crypto';
import { execFile, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { writeFile, rm } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';

const run = promisify(execFile);
const security = '/usr/bin/security';
const service = 'The-Fabri-Local-Gmail';
const validPassword = value => /^[a-zA-Z0-9]{16}$/.test(value);

export function localAccount(env) {
  const to = env.STUDIO_ENQUIRY_TO?.trim().toLowerCase();
  const root = env.STUDIO_LOCAL_DIR;
  if (!root || !isAbsolute(root) || !/^[a-z0-9.+_-]+@gmail\.com$/.test(to)) return null;
  // Keep the private mailbox out of process arguments and filenames.
  const id = createHash('sha256').update(root + '\n' + to).digest('hex');
  return { to, id, marker: join(root, 'gmail-' + id + '.enabled') };
}

export function gmailTransport(to, pass) {
  return {
    host: 'smtp.gmail.com', port: 465, secure: true, requireTLS: true,
    tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    auth: { user: to, pass }, disableFileAccess: true, disableUrlAccess: true,
    connectionTimeout: 4000, greetingTimeout: 4000, socketTimeout: 6000,
  };
}

async function readKey(id) {
  const { stdout } = await run(security, ['find-generic-password', '-s', service, '-a', id, '-w'],
    { timeout: 3500, maxBuffer: 1024 });
  const value = stdout.trim();
  if (!validPassword(value)) throw new Error('Gmail key unavailable.');
  return value;
}

export function localGmailSettings(env) {
  // A separate local preview may reuse the verified enquiry identity only.
  // Its admin accounts, private files and database remain in STUDIO_LOCAL_DIR.
  const account = localAccount({ ...env, STUDIO_LOCAL_DIR: env.STUDIO_GMAIL_ACCESS_DIR || env.STUDIO_LOCAL_DIR });
  if (process.platform !== 'darwin' || env.BIND_HOST !== '127.0.0.1' || env.STUDIO_ADMIN !== 'local' ||
      !account || !existsSync(account.marker)) return null;
  // Resolve the secret only after the enquiry is saved and only for a new receipt.
  return { to: account.to, from: account.to, getTransport: async () =>
    gmailTransport(account.to, await readKey(account.id)) };
}

export async function verifyInbox(to, password, askForCode) {
  if (!validPassword(password)) throw new Error('Invalid app password format.');
  const code = String(randomInt(100000, 1000000));
  const mailer = nodemailer.createTransport(gmailTransport(to, password));
  try {
    const result = await mailer.sendMail({
      from: to, to, subject: 'The Fabri · Confirm local enquiry notifications',
      text: 'Your The Fabri setup code is ' + code + '.\n\nEnter it only in the local setup window on your Mac within 10 minutes. No customer details were used.',
    });
    if (result.accepted?.length !== 1 || result.accepted[0].toLowerCase() !== to) return false;
  } finally { mailer.close(); }
  const deadline = Date.now() + 600000;
  for (let attempt = 0; attempt < 3; attempt++) {
    const value = await askForCode(attempt);
    if (!value || Date.now() > deadline) return false;
    if (value === code) return true;
  }
  return false;
}

export async function saveVerifiedKey(account, password) {
  if (!validPassword(password) || !/^[a-f0-9]{64}$/.test(account.id)) throw new Error('Invalid input.');
  // security's interactive mode reads a command from a private pipe. Neither
  // the password nor the mailbox appears in argv, shell history or logs.
  const result = spawnSync(security, ['-i'], {
    input: 'add-generic-password -U -s ' + service + ' -a ' + account.id + ' -w ' + password + '\n',
    stdio: ['pipe', 'ignore', 'ignore'], timeout: 20000,
  });
  if (result.status !== 0 || await readKey(account.id) !== password) throw new Error('Keychain unavailable.');
  await writeFile(account.marker, 'verified\n', { mode: 0o600 });
}

export async function disconnect(account) {
  await rm(account.marker, { force: true });
  try {
    await run(security, ['delete-generic-password', '-s', service, '-a', account.id], { timeout: 10000 });
  } catch (error) {
    if (error.code !== 44) throw error;
  }
}
