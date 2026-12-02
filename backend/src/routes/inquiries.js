import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';

export const inquiryRouter = Router();
export const adminEnquiryRouter = Router();

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phone = /^\+[1-9]\d{7,14}$/;
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
let database;

function store() {
  if (database) return database;
  const directory = process.env.FABRI_ENQUIRY_DIR || join(homedir(), '.fabri-v2-enquiries');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, 'enquiries.sqlite'));
  try {
    db.exec('PRAGMA synchronous = FULL; PRAGMA busy_timeout = 5000;');
    db.exec('CREATE TABLE IF NOT EXISTS enquiries (receipt TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL, brief TEXT NOT NULL, notification TEXT)');
    database = db;
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { requestId } = body;
  if (typeof requestId !== 'string' || !requestIdPattern.test(requestId)) return null;
  const brief = {};
  const fields = [
    ['name', 120, true],
    ['replyContact', 254, true],
    ['company', 160, false],
    ['service', 100, false],
    ['description', 3000, true],
    ['timeline', 500, true],
    ['budget', 500, false],
  ];
  for (const [field, maximum, required] of fields) {
    const value = body[field] ?? '';
    if (typeof value !== 'string' || value.length > maximum) return null;
    brief[field] = value.trim();
    if (required && !brief[field]) return null;
  }
  if (!email.test(brief.replyContact) && !phone.test(brief.replyContact.replace(/[\s()-]/g, ''))) return null;
  return { requestId: requestId.toLowerCase(), brief };
}

inquiryRouter.post('/', (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!req.is('application/json')) return res.status(415).json({ success: false });
  const input = validate(req.body);
  if (!input) return res.status(400).json({ success: false, error: 'Check the project, timeline, and reply contact.' });

  try {
    const db = store();
    const receipt = 'FAB-' + randomUUID().toUpperCase();
    const savedAt = new Date().toISOString();
    const brief = JSON.stringify(input.brief);
    const notification = process.env.FABRI_ENQUIRY_MAIL_MODE === 'capture'
      ? JSON.stringify({
        transport: 'local-capture',
        to: 'studio-inbox@example.test',
        subject: 'Fabri enquiry ' + receipt,
        body: 'A project brief was saved. Open the authenticated inbox to review receipt ' + receipt + '.',
      })
      : null;
    // An acknowledged INSERT is durable; a retry with the same request id returns the saved receipt.
    const result = db.prepare('INSERT INTO enquiries VALUES (?, ?, ?, ?, ?) ON CONFLICT(request_id) DO NOTHING')
      .run(receipt, input.requestId, savedAt, brief, notification);
    if (result.changes === 1) return res.status(201).json({ success: true, receipt });
    const existing = db.prepare('SELECT receipt, brief FROM enquiries WHERE request_id = ?').get(input.requestId);
    if (existing?.brief === brief) return res.status(200).json({ success: true, receipt: existing.receipt });
    return res.status(409).json({ success: false, error: 'Review your changes before sending again.' });
  } catch {
    return res.status(503).json({ success: false, error: 'Enquiry storage is unavailable.' });
  }
});

const digest = value => createHash('sha256').update(value).digest();
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

adminEnquiryRouter.get('/', (req, res) => {
  res.set({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  });
  if (!loopback.has(req.socket.remoteAddress) || !process.env.FABRI_ADMIN_PASSWORD_FILE) return res.sendStatus(404);
  let password;
  try {
    password = readFileSync(process.env.FABRI_ADMIN_PASSWORD_FILE, 'utf8').trim();
  } catch {
    return res.sendStatus(404);
  }
  if (password.length < 24) return res.sendStatus(404);
  const expected = 'Basic ' + Buffer.from('studio:' + password).toString('base64');
  if (!timingSafeEqual(digest(req.get('authorization') || ''), digest(expected))) {
    res.set('WWW-Authenticate', 'Basic realm="The Fabri local inbox"');
    return res.sendStatus(401);
  }

  try {
    const rows = store().prepare('SELECT receipt, created_at, brief, notification FROM enquiries ORDER BY created_at DESC, receipt DESC LIMIT 100').all();
    const labels = { name: 'Name', replyContact: 'Reply contact', company: 'Company', service: 'Service', description: 'Project', timeline: 'Timeline', budget: 'Budget' };
    const entries = rows.map(row => {
      const brief = JSON.parse(row.brief);
      const capture = row.notification ? JSON.parse(row.notification) : null;
      const fields = Object.entries(labels)
        .map(([field, label]) => '<dt>' + label + '</dt><dd>' + escape(brief[field] || 'Not provided') + '</dd>').join('');
      const mail = capture
        ? '<p><strong>Local email capture only</strong> · ' + escape(capture.to) + '</p><p>' + escape(capture.subject) + '<br>' + escape(capture.body) + '</p>'
        : '<p>Email notifications disabled.</p>';
      return '<article><h2>' + escape(row.receipt) + '</h2><time>' + escape(row.created_at) + '</time><dl>' + fields + '</dl>' + mail + '</article>';
    }).join('');
    return res.type('html').send('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>The Fabri · Private inbox</title><style>body{max-width:55rem;margin:2rem auto;padding:0 1rem;font:1rem/1.5 system-ui;color:#19151a;background:#f4f3ef}article{background:white;border:1px solid #ded8dc;padding:1rem;margin:1rem 0;border-radius:.7rem}h2{font-size:1rem;overflow-wrap:anywhere}dt{font-weight:bold}dd{margin:0 0 .6rem;white-space:pre-wrap;overflow-wrap:anywhere}</style><main><h1>Private enquiry inbox</h1><p>Latest 100 enquiries · Local access only</p>' + (entries || '<p>No enquiries saved.</p>') + '</main></html>');
  } catch {
    return res.sendStatus(503);
  }
});
