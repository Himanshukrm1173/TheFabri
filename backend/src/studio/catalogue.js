import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cloudEnabled, uploadPrivate, removeCloud } from './cloud.js';
import { managed, store } from './postgres.js';
export { cloudEnabled };
import mongoose from 'mongoose';

export const seed = JSON.parse(readFileSync(new URL('../portfolio.json', import.meta.url), 'utf8'));
const fields = ['thumbnail', 'phone', 'scroll', 'video'];
const bundled = new Set(seed.flatMap(item => fields.map(key => item[key])).filter(Boolean));
export const days30 = 30 * 86400000;
export const db = name => mongoose.connection.db.collection('studio_' + name);
export const mediaRoot = () => join(process.env.STUDIO_LOCAL_DIR, 'media');
export class StudioError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
export function check(ok, message = 'Check your input.', status = 400) {
  if (!ok) throw new StudioError(message, status);
}

export async function initialiseCatalogue() {
  if (managed()) return store().healthy();
  // A retained, empty tombstone prevents deleted bundled entries reappearing on restart.
  for (const [sort, project] of seed.entries()) {
    await db('portfolio').updateOne({ _id: project.id }, { $setOnInsert: {
      sort, project, state: 'published', revision: 1,
    } }, { upsert: true });
  }
  await db('media').createIndex({ url: 1 }, { unique: true });
}

export async function activity(actor, action, item = '') {
  if (managed()) return store().log(actor,action,item);
  await db('activity').insertOne({ actor, action, item, at: new Date() });
}

export async function upload(bytes, type) {
  check(Buffer.isBuffer(bytes) && bytes.length > 12, 'Choose an image or MP4.');
  const valid = {
    'image/jpeg': bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
    'image/webp': bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
    'image/png': bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    'video/mp4': bytes.toString('ascii', 4, 8) === 'ftyp',
  };
  check(Object.hasOwn(valid, type) && valid[type], 'Use a JPEG, PNG, WebP image or an MP4 video.');
  const resource = type === 'video/mp4' ? 'video' : 'image';
  check(bytes.length <= (resource === 'image' ? 10 : 32) * 1024 * 1024, 'This file is too large.', 413);
  const id = randomUUID();
  const record = { _id: id, resource, type, createdAt: new Date() };
  record.url = '/api/portfolio/media/' + id;
  if (cloudEnabled()) {
    try { Object.assign(record, await uploadPrivate(bytes,resource,id)); }
    catch { throw new StudioError('Cloudinary upload unavailable. Check the Free plan, credits and connection.',503); }
  } else {
    await mkdir(mediaRoot(), { recursive: true, mode: 0o700 });
    await writeFile(join(mediaRoot(), id), bytes, { flag: 'wx', mode: 0o600 });
  }
  if (managed()) await store().addMedia(record);
  else await db('media').insertOne(record);
  return record.url;
}

export function mediaQuery(url) {
  return { $or: fields.map(field => ({ ['project.' + field]: url })) };
}

// Only remove media this server created and that is not referenced by another item.
async function removeUnused(record) {
  if (managed() ? await store().used(record.url) : await db('portfolio').findOne(mediaQuery(record.url), { projection: { _id: 1 } })) return;
  if (record.cloudId) {
    const result = await removeCloud(record);
    check(['ok', 'not found'].includes(result.result), 'Media removal must be retried.', 503);
  } else {
    await unlink(join(mediaRoot(), record._id)).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
  if (managed()) return store().deleteMedia(record._id);
  await db('media').deleteOne({ _id: record._id });
}

async function sanitise(input, id) {
  const text = (field, max, required = false) => {
    const value = input?.[field];
    check((value == null && !required) || (typeof value === 'string' && value.length <= max && (!required || value.trim())),
      'Please check ' + field + ' (up to ' + max + ' characters).');
    return value?.trim();
  };
  const category = text('category', 10, true);
  check(['websites', 'images', 'videos'].includes(category), 'Choose a category.');
  const project = {
    id, category, name: text('name', 100, true), categoryLabel: text('categoryLabel', 70, true),
    description: text('description', 600, true), featured: category === 'websites' && input.featured === true,
  };
  if (category === 'websites') {
    const address = text('liveUrl', 1024, true);
    check(URL.canParse(address), 'Provide the HTTPS address of the finished website.');
    const url = new URL(address);
    check(url.protocol === 'https:' && !url.username && !url.password, 'Use an HTTPS website address without credentials.');
    project.liveUrl = url.href;
    for (const key of ['vision', 'approach']) project[key] = text(key, 600, true);
  }
  project.alt = text('alt', 250) || project.name;
  for (const field of fields) {
    if ((field === 'video' && category !== 'videos') || (['phone', 'scroll'].includes(field) && category !== 'websites')) continue;
    const url = text(field, 1024, field === 'thumbnail' || field === 'video');
    if (!url) continue;
    const resource = field === 'video' ? 'video' : 'image';
    const builtIn = bundled.has(url) && (resource === 'video') === url.endsWith('.mp4');
    check(builtIn || (managed() ? await store().validMedia(url,resource) : await db('media').findOne({ url, resource })), 'Upload the ' + field + ' first.');
    project[field] = url;
  }
  return project;
}

export async function editPortfolio(actor, { action, project, id, revision, publish }) {
  const creating = !id && action === 'save';
  if (creating) id = randomUUID();
  check(typeof id === 'string' && /^[\w-]{1,100}$/.test(id), 'Unknown project.');
  const previous = creating ? null : managed() ? await store().project(id) : await db('portfolio').findOne({ _id: id });
  if (!creating) {
    check(previous?.project && previous.revision === revision, 'This project has changed. Refresh before editing.', 409);
  }
  const changes = { revision: creating ? 1 : revision + 1, updatedAt: new Date() };
  if (action === 'save') {
    check(previous?.state !== 'bin', 'Restore this item before editing.', 409);
    changes.project = await sanitise(project, id);
    changes.state = publish === true ? 'published' : 'draft';
    if (creating) changes.sort = Date.now();
  } else if (action === 'trash') {
    check(previous.state !== 'bin', 'This item is already in the bin.');
    changes.state = 'bin';
    changes.expiresAt = new Date(Date.now() + days30);
  } else if (action === 'restore' || action === 'purge') {
    check(previous.state === 'bin', 'Move the item to the bin first.');
    if (action === 'restore') check(previous.expiresAt > new Date(), 'The recovery period has ended.', 409);
    changes.state = action === 'restore' ? 'draft' : 'purged';
    changes.expiresAt = null;
    if (action === 'purge') changes.project = null;
  } else check(false, 'Unknown action.');
  if (managed()) {
    check(await store().writeProject(id,previous,changes),'This item changed. Refresh and try again.',409);
  } else if (creating) await db('portfolio').insertOne({ _id: id, ...changes });
  else {
    const result = await db('portfolio').updateOne({ _id: id, revision }, { $set: changes });
    check(result.matchedCount === 1, 'This item changed. Refresh and try again.', 409);
  }
  await activity(actor, action === 'save' ? 'Saved ' + changes.state : action, id);
  if (action === 'purge') {
    const urls = fields.map(field => previous.project[field]).filter(Boolean);
    if (managed()) {
      for (const record of await store().markMedia(urls)) await removeUnused(record);
    } else {
      await db('media').updateMany({ url: { $in: urls } }, { $set: { removeIfUnused: true } });
      for (const record of await db('media').find({ url: { $in: urls } }).toArray()) await removeUnused(record);
    }
  }
  return { id, revision: changes.revision };
}

// This is a single-process local dashboard. Serialise media mutation with cleanup.
let mutations = Promise.resolve();
export function serial(task) {
  const result = mutations.then(task);
  mutations = result.catch(() => {});
  return result;
}

export async function expireBin() {
  const expired = managed() ? await store().expired() : await db('portfolio').find({ state: 'bin', expiresAt: { $lte: new Date() } }).toArray();
  for (const row of expired) {
    await editPortfolio('system', { id: row._id, revision: row.revision, action: 'purge' });
  }
  const files = managed() ? await store().staleMedia() : db('media').find({ $or: [{ removeIfUnused: true }, { createdAt: { $lt: new Date(Date.now() - days30) } }] });
  for await (const file of files) await removeUnused(file);
}
