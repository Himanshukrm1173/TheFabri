import { Router } from 'express';
import { Inquiry } from '../models/Inquiry.js';

export const inquiryRouter = Router();

// In-memory fallback if MongoDB is not running locally
const inMemoryInquiries = [];

// POST /api/inquiries - Submit a new project brief
inquiryRouter.post('/', async (req, res) => {
  try {
    const { name, email, company, service, budget, description } = req.body;

    if (!name || !email || !description) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and project description are required fields.',
      });
    }

    const inquiryData = {
      name,
      email,
      company: company || 'Independent',
      service: service || 'Website Development',
      budget: budget || '₹20k - ₹50k',
      description,
      status: 'new',
      createdAt: new Date(),
    };

    // Try MongoDB if connected, else fallback to memory
    try {
      const saved = await Inquiry.create(inquiryData);
      return res.status(201).json({
        success: true,
        message: 'Your project brief has been received by The Fabri studio directors.',
        data: saved,
      });
    } catch (dbErr) {
      inMemoryInquiries.push({ id: `inq_${Date.now()}`, ...inquiryData });
      return res.status(201).json({
        success: true,
        message: 'Your project brief has been received (saved to studio memory).',
        data: inquiryData,
      });
    }
  } catch (error) {
    console.error('Error in /api/inquiries:', error);
    res.status(500).json({
      success: false,
      error: 'An internal error occurred while processing your brief.',
    });
  }
});

// GET /api/inquiries - Retrieve submitted briefs (Studio admin)
inquiryRouter.get('/', async (req, res) => {
  try {
    try {
      const all = await Inquiry.find().sort({ createdAt: -1 });
      return res.json({ success: true, count: all.length, data: all });
    } catch (err) {
      return res.json({
        success: true,
        count: inMemoryInquiries.length,
        data: inMemoryInquiries,
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch inquiries' });
  }
});
