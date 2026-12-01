import { Router } from 'express';

export const portfolioRouter = Router();

const sampleProjects = [
  {
    id: 'courtyard-form',
    name: 'Courtyard Form',
    category: 'websites',
    categoryLabel: 'Website Development',
    tagline: 'Minimalist Architecture Portfolio',
    description: 'An editorial digital portfolio for an architectural practice, celebrating negative space and structure.',
    thumbnail: '/assets/work.webp',
    year: '2026',
    featured: true,
  },
  {
    id: 'first-pour',
    name: 'First Pour Coffee',
    category: 'video',
    categoryLabel: 'AI Video Production',
    tagline: 'Sensory Micro-Film for Artisanal Roasters',
    description: 'A cinematic AI-assisted brand campaign capturing the morning espresso ritual.',
    thumbnail: '/assets/portfolio/first-pour/thumbnail.webp',
    year: '2026',
    featured: true,
  },
  {
    id: 'the-interval',
    name: 'The Interval',
    category: 'branding',
    categoryLabel: 'Brand Identity',
    tagline: 'Kinetic Identity for Spatial Sound Studio',
    description: 'A responsive visual identity system built around acoustic vibrations.',
    thumbnail: '/assets/portfolio/the-interval/thumbnail.webp',
    year: '2026',
    featured: true,
  },
  {
    id: 'good-to-go',
    name: 'Good to Go',
    category: 'uiux',
    categoryLabel: 'UI/UX Design',
    tagline: 'Modern Nutrition Product Experience',
    description: 'A vibrant e-commerce interface and interactive ingredient explorer.',
    thumbnail: '/assets/portfolio/good-to-go/thumbnail.webp',
    year: '2026',
    featured: false,
  },
];

// GET /api/portfolio
portfolioRouter.get('/', (req, res) => {
  const { category } = req.query;
  if (category && category !== 'all') {
    const filtered = sampleProjects.filter((p) => p.category === category);
    return res.json({ success: true, count: filtered.length, data: filtered });
  }
  res.json({ success: true, count: sampleProjects.length, data: sampleProjects });
});
