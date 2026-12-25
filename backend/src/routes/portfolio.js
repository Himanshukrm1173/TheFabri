import { Router } from 'express';
import { managed, store } from '../studio/postgres.js';
import { serveCloud } from '../studio/cloud.js';
import mongoose from 'mongoose';
import { db, mediaQuery, mediaRoot, seed } from '../studio/catalogue.js';

export const portfolioRouter = Router();

// Built-in projects are available in a standalone preview. Once managed,
// never use an empty or unavailable database as an excuse to republish a draft.
portfolioRouter.get('/', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { category } = req.query;
    let data = seed;
    if (managed()) data = await store().published();
    else if (mongoose.connection.readyState === 1) {
      const catalogue = db('portfolio');
      if (await catalogue.findOne({}, { projection: { _id: 1 } })) {
        data = (await catalogue.find({ state: 'published' }).sort({ sort: 1 }).toArray()).map(row => row.project);
      }
    } else if (process.env.STUDIO_ADMIN === 'local') throw new Error();
    if (category && category !== 'all') data = data.filter(item => item.category === category);
    res.json({ success: true, count: data.length, data });
  } catch {
    res.status(503).json({ success: false, data: [] });
  }
});

portfolioRouter.get('/media/:id', async (req, res) => {
  const id = req.params.id;
  if (!/^[a-f0-9-]{36}$/.test(id)) return res.sendStatus(404);
  try {
    const file = managed() ? await store().media(id) : await db('media').findOne({ _id: id });
    if (!file || !(managed() ? await store().used(file.url,true) :
      await db('portfolio').findOne({ state: 'published', ...mediaQuery(file.url) }))) return res.sendStatus(404);
    if (file.cloudId) return await serveCloud(req,res,file);
    if (!process.env.STUDIO_LOCAL_DIR) return res.sendStatus(404);
    res.set({ 'Content-Type': file.type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.sendFile(id, { root: mediaRoot(), cacheControl: false }, error => {
      if (error && !res.headersSent) res.sendStatus(404);
    });
  } catch { res.sendStatus(404); }
});
