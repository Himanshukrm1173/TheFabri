import { readFileSync } from 'node:fs';
import { Router } from 'express';

export const portfolioRouter = Router();

const projects = JSON.parse(readFileSync(new URL('../portfolio.json', import.meta.url), 'utf8'));

// GET /api/portfolio
portfolioRouter.get('/', (req, res) => {
  const { category } = req.query;
  if (category && category !== 'all') {
    const filtered = projects.filter((p) => p.category === category);
    return res.json({ success: true, count: filtered.length, data: filtered });
  }
  res.json({ success: true, count: projects.length, data: projects });
});
