import { randomUUID } from 'node:crypto';
import express from 'express';
import { mailSettings, sendEnquiryCopy } from '../enquiryMail.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const writeConcern = { w: 'majority', j: true, wtimeout: 4000 };

function parseContact({ requestId, name, phone, email = '', message, deliveryDate = '' }) {
  if (![requestId, name, phone, email, message, deliveryDate].every(v => typeof v === 'string')) return null;
  name = name.trim();
  phone = phone.trim();
  email = email.trim();
  message = message.trim();
  const digits = phone.replace(/\D/g, '');
  if (!uuid.test(requestId) || !name || name.length > 80 || /[\r\n]/.test(name) ||
      !message || message.length > 1500 || !/^\+?[0-9 ()\-.]{7,35}$/.test(phone) ||
      digits.length < 7 || digits.length > 15 || email.length > 254 ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null;
  if (deliveryDate) {
    const date = new Date(deliveryDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== deliveryDate) return null;
  }
  return { _id: requestId.toLowerCase(), name, phone, email, message, deliveryDate };
}

// A bounded per-process backstop against form spam. Use a per-client edge
// limit in production as well, especially when running multiple replicas.
const attempts = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const bucket = attempts.get(ip);
  if (bucket && now < bucket.until) return ++bucket.count > 30;
  if (attempts.size >= 4096) attempts.delete(attempts.keys().next().value);
  attempts.set(ip, { count: 1, until: now + 60000 });
  return false;
}

export function enquiryForm(Model, prefix, parseSelection, priceFields = () => ({})) {
  const router = express.Router();
  router.post('/', express.json({ limit: '16kb' }), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const input = req.body ?? {};
    const contact = parseContact(input);
    const selection = parseSelection(input);
    if (!contact || !selection) {
      return res.status(400).json({ success: false, error: 'Please check the form details.' });
    }
    if (rateLimited(req.ip)) {
      return res.status(429).json({ success: false, error: 'Please try again shortly.' });
    }

    const fields = { ...contact, ...selection };
    const receipt = prefix + '-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
    const mail = mailSettings();
    let saved;
    try {
      const quote = await priceFields(selection);
      if (quote.priceINR && input.displayedPrice !== undefined && input.displayedPrice !== quote.priceINR) {
        return res.status(409).json({success:false, code:'PRICE_CHANGED'});
      }
      const entry = { ...fields, ...quote, createdAt: new Date(), receipt,
        emailCopy: mail ? 'pending' : 'unavailable' };
      saved = await Model.findOneAndUpdate(
        { _id: fields._id },
        { $setOnInsert: entry },
        { upsert: true, returnDocument: 'after', writeConcern },
      );
    } catch {
      return res.status(503).json({ success: false, error: 'Could not save your request. Please try again.' });
    }
    if (Object.entries(fields).some(([key, value]) => saved[key] !== value)) {
      return res.status(409).json({ success: false, error: 'Request ID already used.' });
    }

    // Only the winning insert has this receipt. A retry, even while SMTP is
    // pending, never sends a second copy or changes the original price.
    let emailCopy = saved.emailCopy;
    if (mail && receipt === saved.receipt) {
      emailCopy = await sendEnquiryCopy(mail, saved);
      try {
        await Model.updateOne({ _id: saved._id }, { $set: { emailCopy } }, { writeConcern });
      } catch {
        // The original request is already durable. An uncertain status stays
        // pending in the database for manual review, never automatic resend.
      }
    }
    return res.status(201).json({ success: true, receipt: saved.receipt, emailCopy });
  });

  // Parser errors can include raw JSON. Never echo them or log them.
  router.use((err, req, res, next) => {
    res.status(err.status === 413 ? 413 : 400).json({ success: false, error: 'Invalid request.' });
  });
  router.use((req, res) => res.sendStatus(404));
  return router;
}
