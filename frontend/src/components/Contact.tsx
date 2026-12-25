import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { whatsappLink } from '../data/contact';
import './Contact.css';

type EnquiryProps = {
  kind: 'studio';
  initialService?: string;
  initialDraft?: string;
  services: string[];
} | {
  kind: 'gift';
  occasion: string;
  occasionLabel: string;
  packageId: string;
  packageLabel: string;
  amount: string;
};

function requestUuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // randomUUID isn't available on HTTP previews opened over a local network.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (b, i) =>
    ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0')
  ).join('');
}

export function EnquiryForm(props: EnquiryProps) {
  const [service, setService] = useState(() => {
    if (props.kind === 'gift') return '';
    return props.services.find(name => name === props.initialService) ?? props.services[0];
  });
  const requestId = useRef('');
  const active = useRef(false);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [error, setError] = useState('');
  const [savingUnavailable, setSavingUnavailable] = useState(false);
  const [draft, setDraft] = useState('');
  const automation = service === 'Business Automation';
  const gift = props.kind === 'gift';
  const isWebsite = gift && ['greeting', 'interactive', 'proposal-site', 'custom-site'].includes(props.packageId);
  const subject = gift
    ? `Hi The Fabri Gifts! I’d like a personalised gift.\nOccasion: ${props.occasionLabel}\nGift: ${props.packageLabel} (${props.amount})`
    : `Hi The Fabri! I’d like to discuss ${service}.`;

  useEffect(() => {
    if (receipt) confirmation.current?.focus();
  }, [receipt]);

  useEffect(() => {
    if (gift) return;
    // The health check is advisory. A recovering server can still accept a submission.
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    fetch('/api/health', { cache: 'no-store', signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        if (!controller.signal.aborted) setSavingUnavailable(data.database === 'unavailable');
      })
      .catch(() => { /* The submission itself determines whether a receipt exists. */ })
      .finally(() => window.clearTimeout(timer));
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [gift]);

  function edit() {
    if (!error) return;
    // The server can safely recognise a retry of the same unedited enquiry.
    requestId.current = '';
    setError('');
    setDraft('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current || receipt) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const read = (key: string) => String(fields.get(key) ?? '').trim();
    const name = read('name');
    const phone = read('phone');
    const email = read('email');
    const message = read('message');
    const deliveryDate = read('deliveryDate');
    const phoneDigits = phone.replace(/\D/g, '').length;
    const validPhone = /^\+?[\d ().-]+$/.test(phone) && phoneDigits >= 7 && phoneDigits <= 15;
    if (!name || !validPhone || !message) {
      const field = !name ? 'name' : !validPhone ? 'phone' : 'message';
      const control = form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;
      control.setCustomValidity(!name ? 'Please enter your full name.'
        : !validPhone ? 'Enter a WhatsApp number with 7 to 15 digits.' : 'Please describe what you need.');
      control.reportValidity();
      return;
    }

    active.current = true;
    setPending(true);
    setError('');
    if (!requestId.current) {
      requestId.current = requestUuid();
      const text = [
        subject, `Name: ${name}`, `WhatsApp: ${phone}`,
        email && `Email: ${email}`, deliveryDate && `Preferred delivery date: ${deliveryDate}`,
        `\n${message}`,
      ].filter(Boolean).join('\n');
      setDraft(text);
      // Open during the click gesture. With noopener a null return is ambiguous,
      // so keep a manual link visible even if a browser blocks the new tab.
      try {
        window.open(whatsappLink(text), '_blank', 'noopener,noreferrer');
      } catch {
        // The same draft remains available below the form.
      }
    }

    const selection = gift ? { occasion: props.occasion, packageId: props.packageId, displayedPrice: Number(props.amount.replace(/\D/g, '')) } : { service };
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(gift ? '/api/gift-orders' : '/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        keepalive: true,
        body: JSON.stringify({ requestId: requestId.current, name, phone, email, message, deliveryDate, ...selection }),
      });
      if (response.status === 503 && !gift) setSavingUnavailable(true);
      if (gift && response.status === 409 && (await response.json()).code === 'PRICE_CHANGED') {
        setError('This price has changed. Your details are still here. Please confirm the current price with us before ordering.')
        return
      }
      if (response.status !== 201) throw new Error();
      const result = await response.json();
      const receiptPattern = gift ? /^FG-[A-F0-9]{16}$/ : /^FS-[A-F0-9]{16}$/;
      if (result?.success !== true || typeof result.receipt !== 'string' || !receiptPattern.test(result.receipt)) {
        throw new Error();
      }
      setReceipt(result.receipt);
    } catch {
      setError(gift
        ? 'We couldn’t confirm receipt. Your details are still here. Try again or send the draft on WhatsApp.'
        : 'We couldn’t confirm your enquiry. Don’t worry, your details are still here. Please try again or send your message directly on WhatsApp.');
    } finally {
      window.clearTimeout(timeout);
      active.current = false;
      setPending(false);
    }
  }

  return (
    <div className="fabri-contact">
      {receipt ? (
        <div className="fc-success">
          <CheckCircle2 aria-hidden="true" size={32} />
          <h3 ref={confirmation} tabIndex={-1}>{gift ? 'Enquiry received' : 'Thanks for getting in touch!'}</h3>
          {!gift && <p>We’ve received your enquiry and will get back to you within 24 hours, including weekends. You can also continue the conversation on WhatsApp.</p>}
          <p>Your reference is <strong>{receipt}</strong>.</p>
          {gift && <p>No payment has been taken. We’ll confirm the details with you before work begins.</p>}
          {gift && <p>You can also review and send your draft on WhatsApp.</p>}
        </div>
      ) : (
        <form onSubmit={submit} onChange={edit}>
          {!gift && props.initialDraft && <p>We’ve filled in your project details from the chat. Review and edit them before sending.</p>}
          <fieldset disabled={pending}>
            {!gift && (
              <label>Service
                <select name="service" required value={service} onChange={event => setService(event.currentTarget.value)}>
                  {props.services.map(title => <option key={title}>{title}</option>)}
                </select>
              </label>
            )}
            <div className="fc-pair">
              <label>Full name
                <input name="name" autoComplete="name" required maxLength={80}
                  onInput={event => event.currentTarget.setCustomValidity('')} />
              </label>
              <label>WhatsApp number
                <input name="phone" type="tel" autoComplete="tel" required maxLength={35}
                  onInput={event => event.currentTarget.setCustomValidity('')} />
              </label>
              <label>Email <span>(optional)</span>
                <input name="email" type="email" autoComplete="email" maxLength={254}
                  pattern=".+@.+\..+" title="Please enter a full email address, such as name@example.com." />
              </label>
              <label>Preferred delivery date <span>(optional)</span>
                <input name="deliveryDate" type="date" max="9999-12-31" />
              </label>
            </div>
            <label>{automation ? 'What would you like to automate?' : gift ? 'Gift details' : 'Project details'}
              <textarea name="message" defaultValue={gift ? '' : props.initialDraft?.slice(0, 1500)} required rows={3} maxLength={1500}
                onInput={event => event.currentTarget.setCustomValidity('')}
                placeholder={automation ? 'Describe your current process and what you’d like us to simplify.'
                  : gift ? 'Who is it for? Share a memory or a message to include.' : 'Tell us what you’d like to create.'} />
            </label>
          </fieldset>
          {!gift && <p>Need it sooner? Tell us your deadline. We’ll check availability and confirm the cost and delivery date before accepting urgent work.</p>}
          {gift && (
            <p>Pay 50% in advance once we confirm the details. You’ll receive a {isWebsite ? 'temporary website link' : 'watermarked preview'}.
              Approve it and pay the balance before final delivery, or decline it for a full refund of your advance.</p>
          )}
          <p id="enquiry-disclosure" role="status">
            {savingUnavailable
              ? error ? 'Please review the draft and press Send in WhatsApp to reach us.'
                : 'Online saving is temporarily unavailable. We’ll still try to save your enquiry. Please send the draft when WhatsApp opens.'
              : 'Submitting shares your details with The Fabri and opens a WhatsApp draft for you to review and send.'}
          </p>
          {error && <p role="alert">{savingUnavailable
            ? 'We couldn’t confirm your enquiry. Your details are still here.'
            : error}</p>}
          <button className="go-submit" type="submit" disabled={pending} aria-describedby="enquiry-disclosure">
            {pending ? 'Sending…' : error ? (gift ? 'Try again' : 'Try Again') : 'Send Inquiry'} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
      )}
      <a className={draft && !gift ? 'fc-whatsapp fc-draft' : 'fc-whatsapp'} href={whatsappLink(draft || subject)} target="_blank" rel="noopener noreferrer">
        <MessageCircle aria-hidden="true" size={18} />
        <span>{draft ? (gift ? 'Open WhatsApp draft' : error ? 'Send via WhatsApp' : 'Continue on WhatsApp') : 'WhatsApp'}</span>
      </a>
    </div>
  );
}
