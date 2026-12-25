import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync, rmSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

const security = '/usr/bin/security';
function config(name) {
  const root = process.env.STUDIO_LOCAL_DIR;
  if (!root || !isAbsolute(root) || !['supabase','cloudinary'].includes(name) || process.platform !== 'darwin') throw Error('Local setup unavailable.');
  return { id: createHash('sha256').update(root).digest('hex'), service: 'The-Fabri-' + name, marker: join(root, name + '.enabled') };
}

export function active(name) {
  return process.env.STUDIO_ADMIN === 'local' && process.env.BIND_HOST === '127.0.0.1' &&
    process.platform === 'darwin' && !!process.env.STUDIO_LOCAL_DIR && existsSync(config(name).marker);
}

function read({ id, service }) {
  const text = execFileSync(security, ['find-generic-password', '-s', service, '-a', id, '-w'],
    { timeout: 8000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(Buffer.from(text.trim(), 'base64url').toString('utf8'));
}

export function load(name) {
  if (!active(name)) throw Error('Connection disabled.');
  return read(config(name));
}

export function save(name, settings) {
  const entry = config(name);
  const data = Buffer.from(JSON.stringify(settings)).toString('base64url');
  const result = spawnSync(security, ['-i'], {
    input: 'add-generic-password -U -s ' + entry.service + ' -a ' + entry.id + ' -w ' + data + '\n',
    stdio: ['pipe','ignore','ignore'], timeout: 20000,
  });
  if (result.status !== 0 || JSON.stringify(read(entry)) !== JSON.stringify(settings)) throw Error('Keychain could not verify settings.');
  writeFileSync(entry.marker, 'verified\n', {mode:0o600});
}

export function disable(name) {
  const {id,service,marker}=config(name);
  rmSync(marker,{force:true});
  const r=spawnSync(security,['delete-generic-password','-s',service,'-a',id],{stdio:'ignore'});
  if (![0,44].includes(r.status)) throw Error('Check Keychain.');
}
