import { managed, store } from './studio/postgres.js';
import { bundledMedia } from './studio/cloud.js';
import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { giftOrderRouter } from './routes/giftOrders.js';
import { analyticsRouter, countServedPages } from './routes/analytics.js';
import { inquiryRouter } from './routes/inquiries.js';
import { portfolioRouter } from './routes/portfolio.js';
import { mountStudio } from './studio/router.js';
import { chatRouter } from './routes/chat.js';
import { missingPage } from './missingPage.js';
import { redirectPublicPage } from './publicSite.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5050;

// The local dashboard has separate authentication, origin checks and body limits.
const startStudio = mountStudio(app);

// Both private forms use same-origin JSON posts and bounded body parsers.
app.use('/api/inquiries', inquiryRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/gift-orders', giftOrderRouter);

// Middlewares
app.use(express.json({ limit: '48kb' }));
// Never log a malformed chat request or echo its contents in an error page.
app.use((err, req, res, next) => {
  res.status(err.status === 413 ? 413 : 400).json({ error: 'Check the request format.' });
});

// Routes
app.use('/api/portfolio', portfolioRouter);
app.use('/api/chat', chatRouter);

// Health check
app.get('/api/health', async (req, res) => {
  let ready = mongoose.connection.readyState === 1;
  if (managed()) {
    try { ready = await store().healthy(); } catch { ready = false; }
  }
  res.json({
    status: 'healthy',
    service: 'THE FABRI REST API (MERN)',
    timestamp: new Date().toISOString(),
    database: ready ? 'connected' : 'unavailable',
  });
});

const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
if (existsSync(dist + 'index.html')) {
  app.use('/api', (req, res) => res.sendStatus(404));
  app.get('/studio/:name', bundledMedia);
  app.use(redirectPublicPage);
  app.use(countServedPages());
  // Only content-hashed bundles can be cached across releases. Leave HTML,
  // private responses and range requests to the normal handlers.
  app.get(/^\/assets\/(?:[\w.-]+-[\w-]{8,}\.(?:js|css)|card-tap\.wav)$/, (req, res, next) => {
    const file = req.path.slice(1);
    if (!existsSync(dist + file)) return next();
    if (!file.endsWith('.wav')) res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.vary('Accept-Encoding');
    if (req.headers.range || !req.headers['accept-encoding']) return next();
    const encoding = req.acceptsEncodings('br', 'gzip', 'identity');
    if (!encoding) return res.sendStatus(406);
    if (encoding === 'identity') return next();
    const compressed = file + (encoding === 'br' ? '.br' : '.gz');
    if (!existsSync(dist + compressed)) return next();
    res.type(file.endsWith('.wav') ? 'audio/wav' : file.endsWith('.css') ? 'text/css' : 'application/javascript');
    res.set('Content-Encoding', encoding);
    res.sendFile(compressed, { root: dist, acceptRanges: false });
  });
  app.use(express.static(dist));
  app.use((req, res) => {
    res.status(404).set({ 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' });
    const document = ['GET', 'HEAD'].includes(req.method) && req.accepts('html') &&
      !/^\/(?:assets|studio|private)(?:\/|$)/i.test(req.path) &&
      !/\.(?!html?\/?$)[^/]+$/i.test(req.path);
    if (!document) return res.type('text').send('Not Found');
    res.type('html').send(missingPage(req.path.startsWith('/gifts/')));
  });
} else {
  app.get('/', (req, res) => res.send('THE FABRI Digital Creative Agency API is running.'));
}

// MongoDB Connection (optional graceful fallback)
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/the_fabri';
if (!managed() || startStudio) mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 2000 })
  .then(async () => {
    console.log('✓ Connected to MongoDB for The Fabri');
    try { await startStudio?.(); }
    catch { console.warn('Studio admin is locked. Check STUDIO_LOCAL_DIR and the private database.'); }
  })
  .catch(() => {
    console.log('Local database unavailable. Check studio access and the configured enquiry store.');
  });

export const server = app.listen(PORT, process.env.BIND_HOST, () => {
  console.log(`✓ THE FABRI backend server listening on http://localhost:${server.address().port}`);
});
