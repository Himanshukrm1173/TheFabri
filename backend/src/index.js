import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { adminEnquiryRouter, inquiryRouter } from './routes/inquiries.js';
import { portfolioRouter } from './routes/portfolio.js';
import { chatRouter } from './routes/chat.js';

dotenv.config();
process.umask(0o077);

const app = express();
const PORT = Number(process.env.PORT || 5050);
const HOST = process.env.HOST || '127.0.0.1';

app.use('/api/inquiries', express.json({ limit: '32kb' }), inquiryRouter, (_req, res) => res.sendStatus(404));
app.use('/admin/enquiries', adminEnquiryRouter);
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use('/api/portfolio', portfolioRouter);
app.use('/api/chat', chatRouter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'healthy',
    service: 'THE FABRI REST API',
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (_req, res) => {
  res.send('THE FABRI Digital Creative Agency API is running.');
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status <= 499 ? error.status : 500;
  return res.status(status).set('Cache-Control', 'no-store').json({ success: false });
});

app.listen(PORT, HOST, () => {
  console.log(`✓ THE FABRI backend server listening on ${HOST}:${PORT}`);
});
