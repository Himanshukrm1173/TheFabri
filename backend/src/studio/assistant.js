import { createHash, randomUUID } from 'node:crypto';
import { Router } from 'express';
import { defaults, normalise } from '../studioGuide.js';
import { managed, store } from './postgres.js';
import { check } from './catalogue.js';

import { localAssistant } from './localAssistant.js';
const repository = () => managed() ? store() : localAssistant;
export const enabled = () => process.env.STUDIO_ASSISTANT_ENABLED === 'true' && (managed() ||
  (process.env.STUDIO_ADMIN==='local' && process.env.BIND_HOST==='127.0.0.1'));
const faqKey = /^faq\.[a-f0-9-]{36}$/;
const clean = (value, max = 700) => {
  check(typeof value === 'string' && value.trim() && value.length <= max && !value.includes('\0'), 'Check the text and length.');
  return value.trim();
};
const isGift = key => key.startsWith('gift.');
export function validateEntry(key, data) {
  const faq = faqKey.test(key);
  check((Object.hasOwn(defaults,key) || faq) && Array.isArray(data?.answers), 'Unknown answer.');
  const expected = key === 'greeting' ? 1 : 3;
  check(data.answers.length === expected, 'Check the languages.');
  const entry = { answers: data.answers.map(v => clean(v, isGift(key) ? 230 : 700)) };
  if (key === 'policy.delivery') {
    check(entry.answers.every(text => text.split('{time}').length === 2), 'Include {time} once in each language.');
  }
  if (faq) {
    check(Array.isArray(data.questions) && data.questions.length > 0 && data.questions.length <= 10, 'Add 1–10 question variants.');
    entry.questions = data.questions.map(q => clean(q, 180));
    check(entry.questions.every(normalise), 'Please enter a question.');
    entry.enabled = data.enabled === true;
  }
  if (isGift(key)) {
    const {price, time, details} = data;
    check(Number.isInteger(price) && price >= 9 && price <= 99999 && price % 10 === 9, 'Use a whole rupee amount ending in 9.');
    check(/^(Within [1-9]\d? hours|[1-9]\d?–[1-9]\d? days)$/.test(time), 'Use “Within 6 hours” or “3–5 days”.');
    const [start,end] = time.match(/\d+/g).map(Number);
    check(!end || end > start,'Check the delivery range.');
    check(Array.isArray(details) && details.length > 0 && details.length <= 6, 'Add 1–6 inclusions.');
    Object.assign(entry,{price, time, name:clean(data.name,60), details:details.map(v=>clean(v,150))});
  }
  return entry;
}
export function publicEntries(rows) {
  const entries = {...defaults};
  for (const {key,entry} of rows) {
    if (faqKey.test(key) && !entry.enabled) continue;
    entries[key] = validateEntry(key,entry);
  }
  return entries;
}
export async function knowledge() {
  if (!enabled()) return defaults;
  return publicEntries(await repository().answers());
}

export function redact(value) {
  return value.normalize('NFKC')
    .replace(/\b(?:otp|password|passcode|pin|api[ _-]?key)\b\s*(?:is\s+|[:=]\s*)?\S+/gi,'[private]')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[link]')
    .replace(/[^\s@]+@[^\s@]+/g,'[email]')
    .replace(/\+?(?:\p{Nd}[\s().-]*){6,}\p{Nd}/gu,'[number]');
}
const hash = token => createHash('sha256').update(token).digest('hex');
const tokenPattern = /^[a-f0-9]{64}$/;
export function reviewTurn(input) {
  check(input?.consent === 1 && tokenPattern.test(input.token) && typeof input.token === 'string', 'Sharing permission required.');
  check(/^[a-f0-9]{32}$/.test(input.id) && typeof input.id === 'string', 'Invalid message.');
  const service = typeof input.service === 'string' &&
    (Object.hasOwn(defaults,'service.' + input.service) || input.service === 'The Fabri Gifts') ? input.service : 'General';
  return {id:input.id, question:redact(clean(input.question,1500)), answer:redact(clean(input.answer,3000)),
    service, lang:['English','Hindi','Hinglish'][Number.isInteger(input.lang) ? input.lang : 0] || 'English',
    needsReview: input.needsReview === true, at:new Date().toISOString()};
}
export function reviewRouter(available = enabled, db = repository) {
  const router = Router();
  const limits = new Map();
  router.use((req,res,next)=>{
    res.set('Cache-Control','no-store');
    if (!available()) return res.sendStatus(503);
    if (!req.is('application/json') || ['cross-site','same-site'].includes(req.get('sec-fetch-site'))) return res.sendStatus(403);
    const key = req.ip + (req.path === '/forget' ? ':clear' : ':share');
    const now=Date.now();
    if (limits.size > 2000) limits.delete(limits.keys().next().value);
    let limit=limits.get(key);
    if (!limit || now > limit.until) limits.set(key,limit={count:0,until:now+60000});
    if (++limit.count > 90) return res.sendStatus(429);
    if (typeof req.body?.token !== 'string' || !tokenPattern.test(req.body.token)) return res.sendStatus(400);
    next();
  });
  router.post('/', async (req,res) => {
    let turn;
    try { turn = reviewTurn(req.body); } catch { return res.sendStatus(400); }
    try {
      const saved=await db().appendTurn(hash(req.body.token),turn);
      res.sendStatus(saved ? 204 : 409);
    } catch { res.sendStatus(503); }
  });
  router.post('/forget', async (req,res) => {
    try {
      await db().forgetChat(hash(req.body.token));
      res.sendStatus(204);
    } catch { res.sendStatus(503); }
  });
  return router;
}

// Mount only after the existing founder sign-in and local origin checks.
export function founderAssistant(router, wrap, available = enabled, db = repository) {
  const requireStore = () => {
    check(available(), 'Supabase assistant storage is not enabled yet.',503);
    return db();
  };
  router.get('/knowledge',wrap(async (_req,res)=>{
    if (!available()) return res.json({disabled:true});
    res.json({rows:await requireStore().answers()});
  }));
  router.post('/knowledge',wrap(async (req,res)=>{
    const repository = requireStore();
    const {key,revision,entry} = req.body ?? {};
    check(typeof key === 'string' && Number.isSafeInteger(revision) && revision>=0);
    const name = key === 'new' && revision === 0 ? 'faq.' + randomUUID() : key;
    check(revision > 0 || key === 'new');
    const value = validateEntry(name,entry);
    const result = await repository.publishAnswer(name,revision,value,req.account);
    check(result,'This answer has changed. Refresh and review the latest version.',409);
    res.json({ok:true});
  }));
  router.get('/conversations',wrap(async (req,res)=>{
    if (!available()) return res.json({disabled:true});
    const page=Number(req.query.page || 0);
    check(Number.isSafeInteger(page) && page>=0 && page<10000);
    const items=await requireStore().conversations(page,req.query.review==='1');
    res.json({items:items.slice(0,20),more:items.length>20});
  }));
  router.get('/conversations/:id',wrap(async (req,res)=>{
    check(/^[a-f0-9-]{36}$/.test(req.params.id));
    const item=await requireStore().conversation(req.params.id);
    check(item,'This conversation has expired or was cleared.',404);
    res.json(item);
  }));
}
