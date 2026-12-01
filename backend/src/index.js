import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { inquiryRouter } from './routes/inquiries.js';
import { portfolioRouter } from './routes/portfolio.js';
import { chatRouter } from './routes/chat.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5050;

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json());

// Routes
app.use('/api/inquiries', inquiryRouter);
app.use('/api/portfolio', portfolioRouter);
app.use('/api/chat', chatRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'THE FABRI REST API (MERN)',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'in-memory-fallback',
  });
});

// Root ping
app.get('/', (req, res) => {
  res.send('THE FABRI Digital Creative Agency API is running.');
});

// MongoDB Connection (optional graceful fallback)
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/the_fabri';
mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 2000 })
  .then(() => console.log('✓ Connected to MongoDB for The Fabri'))
  .catch((err) => {
    console.log('ℹ Running with resilient in-memory store (MongoDB optional at ' + MONGO_URI + ')');
  });

app.listen(PORT, () => {
  console.log(`✓ THE FABRI backend server listening on http://localhost:${PORT}`);
});
