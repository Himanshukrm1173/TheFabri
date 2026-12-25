import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { giftOrderRouter } from './routes/giftOrders.js';
import { inquiryRouter } from './routes/inquiries.js';
import { portfolioRouter } from './routes/portfolio.js';
import { chatRouter } from './routes/chat.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5050;

// Keep private routes out of the public website's SPA fallback.
app.use('/studio-admin', (_req, res) => res.sendStatus(404));

// Both private forms use same-origin JSON posts and bounded body parsers.
app.use('/api/inquiries', inquiryRouter);
app.use('/api/gift-orders', giftOrderRouter);

// Middlewares
app.use(express.json({ limit: '48kb' }));
app.use((err, req, res, next) => {
  res.status(err.status === 413 ? 413 : 400).json({ error: 'Check the request format.' });
});

// Routes
app.use('/api/portfolio', portfolioRouter);
app.use('/api/chat', chatRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'THE FABRI REST API (MERN)',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'unavailable',
  });
});

const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
if (existsSync(dist + 'index.html')) {
  app.use('/api', (req, res) => res.sendStatus(404));
  app.use(express.static(dist));
  app.get('*', (req, res, next) => {
    if (!req.accepts('html') || req.path.includes('.')) return next();
    res.sendFile('index.html', { root: dist });
  });
} else {
  app.get('/', (req, res) => res.send('THE FABRI Digital Creative Agency API is running.'));
}

// MongoDB Connection (optional graceful fallback)
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/the_fabri';
mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 2000 })
  .then(() => console.log('✓ Connected to MongoDB for The Fabri'))
  .catch(() => {
    console.log('Database unavailable. Enquiry storage and notification copies are disabled.');
  });

export const server = app.listen(PORT, process.env.BIND_HOST, () => {
  console.log(`✓ THE FABRI backend server listening on http://localhost:${server.address().port}`);
});
