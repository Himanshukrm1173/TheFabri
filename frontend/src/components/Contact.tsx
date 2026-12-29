import { analyticsVisitor } from '../utils/analytics'
import { requestUuid } from '../utils/requestUuid'
import {track} from '../utils/events'
import { History } from '../help/History'
import {summary as makeSummary} from '../help/summary'
import { PhoneField } from '../help/PhoneField'
import { pathFor } from '../help/content'
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, MessageCircle, PhoneCall } from 'lucide-react';
import { whatsappLink } from '../data/contact';
import './Contact.css';

type EnquiryProps = {
  kind: 'studio';
  saved: { current: Record<string,string> };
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
  delivery: string;
};

export function EnquiryForm(props: EnquiryProps) {
  const saved = props.kind === 'studio' ? props.saved.current : {};
  const [service, setService] = useState(() => {
    if (props.kind === 'gift') return '';
    if (saved.service && !props.initialDraft && saved.origin === props.initialService) return saved.service;
    return props.services.find(name => name === props.initialService) ?? props.services[0];
  });
  const requestId = useRef('');
  const active = useRef(false);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [error, setError] = useState('');
  const [savingUnavailable, setSavingUnavailable] = useState(false);
  const review=useRef<HTMLDialogElement>(null)
  const [reviewText,setReviewText]=useState('')
  const [draft, setDraft] = useState('');
  const automation = service === 'Business Automation';
  const gift = props.kind === 'gift';
  const isWebsite = gift && ['greeting', 'interactive', 'proposal-site', 'custom-site'].includes(props.packageId);
  const [tone,setTone] = useState('')
  const [requested,setRequested] = useState('')
  const [giftDate, setGiftDate] = useState('')
  const [withoutAI, setWithoutAI] = useState(false)
  const ShortcutIcon = gift ? MessageCircle : PhoneCall
  // Only include the package and explicit choices. Leave contact fields and notes private.
  const shortcut = gift ? whatsappLink([
    'Hi! I’d like to discuss this gift.',
    'Occasion: ' + props.occasionLabel,
    'Category: ' + (isWebsite ? 'Website' : props.packageId === 'image' ? 'Image' : 'Video'),
    'Package: ' + props.packageLabel,
    'Price: ' + props.amount,
    'Delivery: ' + props.delivery,
    tone && 'Style: ' + tone,
    giftDate && 'Preferred date: ' + giftDate,
    withoutAI && 'Please offer an option without AI.',
  ].filter(Boolean).join('\n')) : '/support/#callback'
  const subject = gift
    ? `Hi The Fabri Gifts! I’d like a personalised gift.\nOccasion: ${props.occasionLabel}\nGift: ${props.packageLabel} (${props.amount})${tone?'\nStyle: '+tone:''}`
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
    const message = read('message') && (tone ? 'Style: '+tone+'\n' : '') + read('message');
    const deliveryDate = read('deliveryDate');
    const phoneDigits = phone.replace(/\D/g, '').length;
    const validPhone = /^\+?[\d ().-]+$/.test(phone) && phoneDigits >= 7 && phoneDigits <= 15;
    if (!name || !validPhone || !message) {
      const field = !name ? 'name' : !validPhone ? 'localPhone' : 'message';
      const control = form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;
      control.setCustomValidity(!name ? 'Please enter your full name.'
        : !validPhone ? 'Check your WhatsApp number and the selected country.' : 'Please describe what you need.');
      control.reportValidity();
      return;
    }

    active.current = true;
    setPending(true);
    setError('');
    if (!requestId.current) {
      requestId.current = requestUuid();
      setDraft(makeSummary([read('message')],subject,deliveryDate));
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
        body: JSON.stringify({ requestId: requestId.current, analyticsVisitor: analyticsVisitor(), name, phone, email, message, deliveryDate, acceptedTerms: fields.has("terms"), noAI:fields.has("noAI"), ...selection }),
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
      if (props.kind === 'studio') props.saved.current = {};
      track('enquiry_saved')
      setRequested(deliveryDate);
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
          {!gift && <p>We’ve received your enquiry and will get back to you as soon as possible. You can also continue the conversation on WhatsApp.</p>}
          <p>Your reference is <strong>{receipt}</strong>.</p>
          <History gift={gift} receipt={receipt} date={requested}/>
          {gift && <p>No payment has been taken. We’ll confirm the details with you before work begins.</p>}
          {gift && <p>You can also review and send your draft on WhatsApp.</p>}
        </div>
      ) : (
        <form onSubmit={submit} onChange={event => {
          if (props.kind === 'studio') {
            const values = new FormData(event.currentTarget);
            const fields: Record<string,string> = {origin: props.initialService ?? ''};
            values.forEach((value,key) => { if (typeof value === 'string') fields[key] = value; });
            // The hidden international number updates after the input event.
            // Keep the selected country and the exact (possibly partial) draft.
            const {phoneCountry = 'IN', localPhone = ''} = props.saved.current;
            props.saved.current = {...fields, phoneCountry, localPhone};
          }
          edit();
        }}>
          <a
            className="fc-callback"
            href={shortcut}
            data-gift-package={gift ? props.packageId : undefined}
            onClick={gift ? undefined : () => track('callback_open')}
            target="_blank"
            rel="noopener"
          >
            <span className="fc-call-icon"><ShortcutIcon size={18} aria-hidden="true" /></span>
            <span>
              <strong>{gift ? 'Chat on WhatsApp' : 'Request a callback'}</strong>
              <span className="fc-call-note">{gift ? 'Your gift selection is prefilled.' : 'Leave your number here.'}</span>
              <span className="sr-only">Opens in a new tab</span>
            </span>
            <ArrowUpRight size={20} aria-hidden="true" />
          </a>
          {!gift && props.initialDraft && <p>We’ve filled in your project details for you. Review and edit them before sending.</p>}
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
                <input defaultValue={saved.name} name="name" autoComplete="name" required maxLength={80}
                  onInput={event => event.currentTarget.setCustomValidity('')} />
              </label>
              <PhoneField label="WhatsApp number" onEdit={edit} draft={saved}
                onDraft={(phoneCountry, localPhone) => {
                  if (props.kind === 'studio') Object.assign(props.saved.current, {phoneCountry, localPhone});
                }}/>
              <label>Email <span>(optional)</span>
                <input defaultValue={saved.email} name="email" type="email" autoComplete="email" maxLength={254}
                  pattern=".+@.+\..+" title="Please enter a full email address, such as name@example.com." />
              </label>
              <label>Preferred delivery date <span>(optional)</span>
                <input defaultValue={saved.deliveryDate} name="deliveryDate" type="date" onChange={gift ? e => setGiftDate(e.currentTarget.value) : undefined} max="9999-12-31" />
              </label>
            </div>
            {gift && <div className="gift-mood">
              <strong>Choose a style (optional)</strong>
              <div>{['Romantic','Playful','Minimal','Cinematic'].map(style=>
                <button key={style} type="button" aria-pressed={tone===style} onClick={()=>{setTone(tone===style?'':style);if (tone!==style) track('gift_style',style.toLowerCase());edit()}}>{style}</button>)}</div>
              {tone && <p key={tone} data-tone={tone}>{props.occasionLabel} · {tone}</p>}
            </div>}
            <label>{automation ? 'What would you like to automate?' : gift ? 'Gift details' : 'Project details'}
              <textarea name="message" defaultValue={gift ? '' : (props.initialDraft || (saved.origin === props.initialService ? saved.message : ''))?.slice(0, 1500)} required rows={3} maxLength={gift?1460:1500}
                onInput={event => event.currentTarget.setCustomValidity('')}
                placeholder={automation ? 'Describe your current process and what you’d like us to simplify.'
                  : gift ? 'Who is it for? Share a memory or a message to include.' : 'Tell us what you’d like to create.'} />
            </label>
          </fieldset>
          {!gift && <p>Need it sooner? Tell us your deadline. We’ll check availability and confirm the cost and delivery date before accepting urgent work.</p>}
          {gift && (
            <p>Pay the agreed advance once we confirm the details. You’ll receive a {isWebsite ? 'temporary website link' : 'watermarked preview'}.
              Approve it and pay the balance before final delivery, or decline it for a full refund of your advance.</p>
          )}
          <label style={{display:'flex',alignItems:'start',gap:8,fontSize:13}}>
            <input type="checkbox" required name="terms" style={{appearance:'auto',minHeight:16,width:16,height:16,flexShrink:0,padding:0}}/>
            <span>I agree to the <a className="underline underline-offset-2" href={pathFor('terms',gift)} target="_blank" rel="noopener">Terms &amp; Conditions</a> and have read the <a className="underline underline-offset-2" href={pathFor('privacy',gift)} target="_blank" rel="noopener">Privacy Policy</a>.</span>
          </label>
          <details className="my-2 text-xs">
            <summary className="cursor-pointer">Personal photos and AI (optional)</summary>
            <p>We’ll ask separately before sending photos to an AI tool or showing your work publicly.</p>
            <label className="flex gap-2"><input type="checkbox" name="noAI" onChange={gift ? e => setWithoutAI(e.currentTarget.checked) : undefined} defaultChecked={!!saved.noAI} style={{minHeight:16,width:16,height:16,padding:0}}/> Please offer an option without AI.</label>
          </details>
          <p id="enquiry-disclosure" role="status">
            {savingUnavailable
              ? error ? 'Please review the draft and press Send in WhatsApp to reach us.'
                : 'Online saving is temporarily unavailable. We’ll still try to save your enquiry. You can also open the WhatsApp draft below.'
              : 'Submitting shares your details with The Fabri to respond to this enquiry. WhatsApp is optional.'}
          </p>
          {error && <p role="alert">{savingUnavailable
            ? 'We couldn’t confirm your enquiry. Your details are still here.'
            : error}</p>}
          <button className="go-submit" type="submit" disabled={pending} aria-describedby="enquiry-disclosure">
            {pending ? 'Sending…' : error ? (gift ? 'Try again' : 'Try Again') : 'Send Inquiry'} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
      )}
      <dialog ref={review} onKeyDown={e=>e.stopPropagation()} onCancel={e=>e.stopPropagation()} className="fc-review" aria-label="Review WhatsApp message">
        <label>Review your WhatsApp message<textarea rows={6} maxLength={750} value={reviewText} onChange={e=>setReviewText(e.target.value)}/></label>
        <p>Only share what the team needs. Leave out passwords and payment details.</p>
        <div className="flex justify-between"><button type="button" onClick={()=>review.current?.close()}>Cancel</button>{reviewText.trim()&&<a className="underline" href={whatsappLink(reviewText.trim())} target="_blank" rel="noopener noreferrer">Open WhatsApp ↗</a>}</div>
      </dialog>
      <button type="button" className={draft && !gift ? 'fc-whatsapp fc-draft' : 'fc-whatsapp'} onClick={e=>{
        const form=e.currentTarget.closest('.fabri-contact')?.querySelector('form')
        const data=form?new FormData(form):undefined
        setReviewText(draft||makeSummary([String(data?.get('message')||'')],subject,String(data?.get('deliveryDate')||'')))
        review.current?.showModal()
      }}>
        <MessageCircle aria-hidden="true" size={18} />
        <span>{draft ? (gift ? 'Open WhatsApp draft' : error ? 'Send via WhatsApp' : 'Continue on WhatsApp') : 'WhatsApp'}</span>
      </button>
    </div>
  );
}
