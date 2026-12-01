import mongoose from 'mongoose';

const inquirySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  company: {
    type: String,
    trim: true,
    default: 'Independent / Stealth',
  },
  service: {
    type: String,
    required: true,
    default: 'Website Development',
  },
  budget: {
    type: String,
    default: 'Not specified',
  },
  description: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['new', 'in_review', 'contacted', 'scheduled', 'closed'],
    default: 'new',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Inquiry = mongoose.model('Inquiry', inquirySchema);
