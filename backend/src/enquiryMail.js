import nodemailer from 'nodemailer';
import { localGmailSettings } from './localGmail.js';

const mailbox = /^[^\s@<>,;:]+@[^\s@<>,;:]+\.[^\s@<>,;:]+$/;

// Resolve the destination exclusively on the server. No form field can change
// the envelope, subject or SMTP host. No transport is opened without opt-in.
export function mailSettings(env = process.env) {
  if (env.ENQUIRY_MAIL_ENABLED !== 'true') return null;
  if (env.STUDIO_GMAIL_KEYCHAIN === 'true') return localGmailSettings(env);
  const to = env.STUDIO_ENQUIRY_TO?.trim();
  const from = env.SMTP_FROM?.trim();
  const port = Number(env.SMTP_PORT);
  if (!to || !from || !mailbox.test(to) || !mailbox.test(from) ||
      !env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || ![465, 587].includes(port)) {
    return null;
  }
  return {
    to, from,
    transport: {
      host: env.SMTP_HOST, port, secure: port === 465, requireTLS: true,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      disableFileAccess: true, disableUrlAccess: true,
      connectionTimeout: 4000, greetingTimeout: 4000, socketTimeout: 6000,
    },
  };
}

export async function sendEnquiryCopy(settings, request) {
  const gift = request.receipt.startsWith('FG-');
  const subject = (gift ? 'The Fabri Gifts' : 'The Fabri Studio') + (request.kind ? ' · '+ request.kind + ' · '+request.method : ' · Enquiry') + ' · ' + request.receipt;
  const text = [
    subject,
    '',
    'Name: ' + request.name,
    'Phone: ' + request.phone,
    ...(request.kind ? ['Contact preference: ' + request.method] : []),
    'Email: ' + (request.email || 'Not supplied'),
    'Preferred delivery date: ' + (request.deliveryDate || 'Not specified'),
    ...(request.packageId ? [
      'Occasion: ' + request.occasion,
      'Package: ' + request.packageId,
      'Price: ' + (request.startingPrice ? 'From ' : '') + '₹' + request.priceINR,
    ] : ['Service: ' + request.service]),
    '',
    ...(request.photoPreference==='No AI' ? ['Customer requests an option without AI.', ''] : []),
    'Customer message:',
    request.message,
  ].join('\n');

  try {
    const mailer = nodemailer.createTransport(settings.getTransport ? await settings.getTransport() : settings.transport);
    const info = await mailer.sendMail({ from: settings.from, to: settings.to, subject, text });
    // SMTP acceptance is not evidence that the message reached an inbox.
    return info.accepted?.length === 1 ? 'accepted' : 'failed';
  } catch {
    // SMTP errors may include credentials, contact details or message content.
    return 'failed';
  }
}
