import { Router } from 'express';

export const chatRouter = Router();

// POST /api/chat - Smart Studio AI Assistant
chatRouter.post('/', (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Message content is required.' });
  }

  const query = message.toLowerCase();
  let reply = 'The Fabri is an independent creative technology studio helping brands stand out through design and code.';
  let action = null;

  if (query.includes('website') || query.includes('cost') || query.includes('price')) {
    reply = 'Our Scoped Business Website is ₹20,000 ($250) delivered in 2-3 weeks with bespoke React/TypeScript code, mobile perfection, and SEO setup. Our complete Launch + Enquiries bundle (Website + AI Chatbot) is ₹23,000 ($290).';
    action = { label: 'Book Website Project', serviceName: 'Website Development' };
  } else if (query.includes('video') || query.includes('film') || query.includes('ai')) {
    reply = 'Our Scoped 60-second AI Video promo is ₹6,000 ($75) with 5-7 days turnaround, featuring cinematic diffusion scenes, licensed audio, and 9:16 vertical reels for social channels.';
    action = { label: 'Commission AI Video', serviceName: 'AI Video Production' };
  } else if (query.includes('timeline') || query.includes('turnaround') || query.includes('how long')) {
    reply = 'Standard projects take 2 to 3 weeks. AI Video promos take 5-7 days. We follow a strict 4-phase methodology (Discover, Design, Develop, Deliver) with zero scope drift.';
  } else if (query.includes('start') || query.includes('contact') || query.includes('hire') || query.includes('talk')) {
    reply = 'You can submit your project parameters directly in our inquiry form or send a message to our creative director on WhatsApp for immediate scope discussion.';
    action = { label: 'Start Your Project', serviceName: 'General Inquiry' };
  }

  res.json({
    success: true,
    reply,
    action,
    timestamp: new Date().toISOString(),
  });
});
