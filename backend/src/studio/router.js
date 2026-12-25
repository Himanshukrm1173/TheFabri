import { mountWork, expireWork } from './work.js'
import { initLocalChat } from './localAssistant.js'
import { founderAssistant } from './assistant.js';
import { managed, store } from '../studio/postgres.js';
import { serveCloud } from './cloud.js';
import mongoose from 'mongoose';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { activity, check, cloudEnabled, db, editPortfolio, expireBin, initialiseCatalogue, mediaRoot, serial, StudioError, upload } from './catalogue.js';
import { authMode, control, govern, identify, initialiseAccess, login, reauthenticate, signOut } from './access.js';

const privateFiles = fileURLToPath(new URL('../../private/', import.meta.url));
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function mountStudio(app) {
  const router = express.Router();
  app.use('/studio-admin', router);
  if (process.env.STUDIO_ADMIN !== 'local' || process.env.BIND_HOST !== '127.0.0.1') {
    router.use((_req, res) => res.sendStatus(404));
    return;
  }
  let ready = false;
  router.use((req, res, next) => {
    res.set({
      'Cache-Control': 'no-store, private',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: https://res.cloudinary.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    });
    const host = '127.0.0.1:' + req.socket.localPort;
    if (req.socket.remoteAddress !== '127.0.0.1' || req.headers.host !== host ||
        Object.keys(req.headers).some(h => h === 'forwarded' || h.startsWith('x-forwarded-'))) return res.sendStatus(404);
    if (req.method === 'POST' && req.headers.origin !== 'http://' + host) return res.sendStatus(403);
    if (req.get('sec-fetch-site') === 'cross-site') return res.sendStatus(403);
    next();
  });
  router.get('/', (req, res) => res.sendFile('studio.html', { root: privateFiles }));
  router.get('/studio.js', (req, res) => res.sendFile('studio.js', { root: privateFiles }));
  router.get('/work.js', (req,res)=>res.sendFile('work.js',{root:privateFiles}));
  router.get('/studio.css', (req, res) => res.sendFile('studio.css', { root: privateFiles }));
  router.use((req, res, next) => ready ? next() : res.status(503).json({ error: 'The private database is unavailable.' }));
  router.use(express.json({ limit: '24kb' }));
  router.get('/auth-mode',asyncRoute(async (_req,res)=>res.json({mode:await authMode()})));
  router.post('/login', asyncRoute(async (req, res) => {
    check(req.is('application/json') && req.body);
    res.json(await login(req,res));
  }));
  router.post('/logout', (req, res) => { signOut(req, res); res.json({ ok: true }); });
  router.use(asyncRoute(async (req, res, next) => {
    req.account = await identify(req);
    next();
  }));
  founderAssistant(router, asyncRoute);
  mountWork(router,asyncRoute);
  // Admins can preview private drafts and bin items without opening public access.
  router.get('/media/:id', asyncRoute(async (req, res) => {
    const { id } = req.params;
    if (!/^[a-f0-9-]{36}$/.test(id)) return res.sendStatus(404);
    const stored = managed() ? await store().media(id) : await db('media').findOne({ _id: id, resource: 'image' });
    if (!stored || stored.resource !== 'image') return res.sendStatus(404);
    if (stored.cloudId) return await serveCloud(req,res,stored);
    res.type(stored.type);
    res.sendFile(id, { root: mediaRoot(), cacheControl: false }, err => {
      if (err && !res.headersSent) res.sendStatus(404);
    });
  }));
  router.get('/session', (req, res) => res.json({ ok: true }));
  router.get('/latest',asyncRoute(async (_req,res)=>{
    const latest=async channel=>managed()?(await store().inbox(channel,undefined,0))[0]?.receipt:
      (await mongoose.connection.db.collection(channel==='FG'?'gift_orders':'studio_inquiries').findOne({},{sort:{createdAt:-1},projection:{receipt:1}}))?.receipt;
    res.json({FS:await latest('FS'),FG:await latest('FG')});
  }));
  router.get('/quotation', (req, res) => res.sendFile('quotation.html', { root: privateFiles }));
  router.get('/overview', asyncRoute(async (req, res) => {
    const projects = managed() ? await store().projects() : await db('portfolio').find({ state: { $ne: 'purged' } }).sort({ sort: 1 }).toArray();
    const log = managed() ? await store().logs() : await db('activity').find().sort({ _id: -1 }).limit(100).toArray();
    res.json({ account: req.account, managed: managed(), cloud: cloudEnabled(), founders: await control(), projects, log });
  }));
  router.get('/inbox', asyncRoute(async (req, res) => {
    const page = Number(req.query.page ?? 0);
    check(Number.isSafeInteger(page) && page >= 0 && page < 100000);
    const receipt = req.query.receipt;
    const channel = req.query.channel || 'FS';
    check(['FS','FG'].includes(channel), 'Choose the studio or Gifts.');
    check(!receipt || typeof receipt === 'string' && /^(FS|FG)-[A-F0-9]{16}$/.test(receipt) && receipt.startsWith(channel), 'Enter a matching reference.');
    const local = req.query.archive === '1' || !managed();
    const items = !local ? await store().inbox(channel,receipt,page) :
      await (channel === 'FS' ? db('inquiries') : mongoose.connection.db.collection('gift_orders')).find(receipt ? { receipt } : {}, { projection: {
      _id: 0, name: 1, phone: 1, email: 1, message: 1, receipt: 1, createdAt: 1, deliveryDate: 1, termsVersion:1,photoPreference:1,kind:1,method:1, service: 1, emailCopy: 1, occasion: 1, packageId: 1, priceINR: 1, startingPrice: 1,
    } }).sort({ createdAt: -1 }).skip(page * 25).limit(26).toArray();
    res.json({ items: items.slice(0, 25), more: items.length > 25 });
  }));
  router.post('/upload', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'], limit: '32mb' }),
    asyncRoute(async (req, res) => {
      const url = await upload(req.body, req.get('content-type'));
      await activity(req.account, 'Uploaded media');
      res.json({ url });
    }));
  router.post('/portfolio', asyncRoute(async (req, res) => {
    check(req.is('application/json') && req.body);
    if (req.body.action === 'purge') {
      check(req.body.confirm === 'DELETE', 'Type DELETE to confirm.');
      await reauthenticate(req.account, req.body);
    }
    res.json(await serial(() => editPortfolio(req.account, req.body)));
  }));
  router.post('/founders', asyncRoute(async (req, res) => {
    check(req.is('application/json') && req.body);
    await govern(req.account, req.body);
    res.json({ ok: true });
  }));
  router.use((_req, res) => res.sendStatus(404));
  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof StudioError) return res.status(error.status).json({ error: error.message });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Check the file or input size.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid input.' });
    res.status(503).json({ error: 'Could not confirm the change. Refresh before retrying.' });
  });

  return async () => {
    await initialiseAccess();
    await initialiseCatalogue();
    if (!managed() && process.env.STUDIO_ASSISTANT_ENABLED==='true') await initLocalChat();
    const expire=()=>serial(expireWork).catch(()=>console.warn('Working file cleanup pending.'));
    await expire();
    setInterval(expire,60000).unref();
    const clean = () => serial(expireBin).catch(() => console.warn('Studio bin cleanup is pending. Check local storage and media configuration.'));
    await clean();
    setInterval(clean, 60 * 60 * 1000).unref();
    ready = true;
  };
}
