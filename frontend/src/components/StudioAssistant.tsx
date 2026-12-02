import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { answerStudioQuestion, type StudioBrief } from './studioAssistantCopy';

export type { StudioBrief } from './studioAssistantCopy';

interface StudioAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectService: (service: string) => void;
  onOpen?: () => void;
  onReviewBrief?: (brief: StudioBrief, service: string) => void;
  whatsappUrl?: string;
}

interface Message { id: number; sender: 'bot' | 'user'; text: string; }
const quickPrompts = ['Starter Website', 'AI video pricing', 'Compare packages', 'Can you build a chatbot?'];
const briefFields = [
  { key: 'project', label: 'Project', question: 'What would you like The Fabri to build?' },
  { key: 'timeline', label: 'Timeline', question: 'When would you like it ready? “Not sure yet” is fine.' },
  { key: 'budget', label: 'Budget (optional)', question: 'Do you have a budget in mind? You can skip this.' },
  { key: 'contact', label: 'Email or WhatsApp', question: 'Where can the studio reply? Add an email or a WhatsApp number with country code.' },
] as const;
const blankBrief: StudioBrief = { project: '', timeline: '', budget: '', contact: '' };
const isContact = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) || /^\+\d{8,15}$/.test(text.replace(/[\s()-]/g, ''));

function TypingDots({ reduced }: { reduced: boolean }) {
  return <div role="status" className="fabri-chat-typing w-fit rounded-full bg-black/5 px-4 py-3 dark:bg-white/10">
    <span className="sr-only">The Fabri Assistant is typing</span>
    <span className="flex items-center gap-1.5" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <motion.span key={index} className="fabri-chat-dot h-1.5 w-1.5 rounded-full bg-burgundy dark:bg-fabri-accent"
          animate={reduced ? undefined : { y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 0.75, delay: index * 0.13, repeat: Infinity }} />
      ))}
    </span>
  </div>;
}

export const StudioAssistant: React.FC<StudioAssistantProps> = ({
  isOpen, onClose, onSelectService, onOpen, onReviewBrief, whatsappUrl,
}) => {
  const dialogId = useId();
  const headingId = useId();
  const inputId = useId();
  const reduced = useReducedMotion() ?? false;
  const [messages, setMessages] = useState<Message[]>([{ id: 0, sender: 'bot', text: 'Hi, I’m The Fabri Assistant. Ask about websites, AI videos, chatbots, or launch packages.' }]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [reveal, setReveal] = useState<{ id: number; text: string } | null>(null);
  const [announcement, setAnnouncement] = useState<{ id: number; text: string } | null>(null);
  const [brief, setBrief] = useState<StudioBrief>(blankBrief);
  const [step, setStep] = useState<number | null>(null);
  const [review, setReview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [service, setService] = useState('General Enquiry');
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const followsLatest = useRef(true);
  const lastScrollTop = useRef<number | null>(null);
  const replying = typing || reveal !== null;

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!isOpen) return;
    lastFocus.current = document.activeElement as HTMLElement;
    closeButton.current?.focus();
    return () => {
      if (lastFocus.current?.isConnected) lastFocus.current.focus({ preventScroll: true });
    };
  }, [isOpen]);
  useLayoutEffect(() => {
    const pane = feed.current;
    if (!isOpen || !pane) {
      followsLatest.current = true;
      lastScrollTop.current = null;
      return;
    }
    if (!followsLatest.current) return;
    const distanceToBottom = pane.scrollHeight - pane.clientHeight - pane.scrollTop;
    // A reveal can render before the browser dispatches the reader's scroll event.
    if (lastScrollTop.current !== null && pane.scrollTop < lastScrollTop.current - 2 && distanceToBottom > 40) {
      followsLatest.current = false;
      return;
    }
    pane.scrollTop = pane.scrollHeight;
    lastScrollTop.current = pane.scrollTop;
  }, [messages, typing, reveal, review, editing, isOpen]);

  function post(sender: Message['sender'], text: string) {
    const id = ++sequence.current;
    setMessages((previous) => [...previous.slice(-49), { id, sender, text }]);
    return id;
  }
  function reply(text: string) {
    busy.current = true;
    const finish = (id: number) => {
      setReveal(null);
      setAnnouncement({ id, text });
      busy.current = false;
      timer.current = undefined;
    };
    if (reduced) {
      finish(post('bot', text));
      return;
    }

    setTyping(true);
    timer.current = window.setTimeout(() => {
      const id = post('bot', text);
      const characters = Array.from(text);
      const duration = Math.min(1600, Math.max(300, characters.length * 5));
      const started = performance.now();
      setReveal({ id, text: characters.slice(0, 5).join('') });
      setTyping(false);

      const tick = () => {
        const progress = (performance.now() - started) / duration;
        if (progress >= 1) {
          finish(id);
          return;
        }
        const end = Math.max(5, Math.ceil(characters.length * progress));
        setReveal({ id, text: characters.slice(0, end).join('') });
        timer.current = window.setTimeout(tick, 40);
      };
      timer.current = window.setTimeout(tick, 40);
    }, 550);
  }
  function startBrief() {
    if (busy.current) return;
    setInput('');
    setError('');
    setBrief(blankBrief);
    setReview(false);
    setEditing(false);
    setStep(0);
    post('user', 'Yes, let’s start a brief.');
    reply('This is a local preview. Use sample details only. ' + briefFields[0].question);
    composer.current?.focus({ preventScroll: true });
  }
  function addBriefAnswer(value: string) {
    if (step === null || busy.current) return;
    const field = briefFields[step];
    const answer = value.trim();
    if (!answer && field.key !== 'budget') {
      setError('Please add ' + field.label.toLowerCase() + '.');
      return;
    }
    if (field.key === 'contact' && !isContact(answer)) {
      setError('Enter an email or a number with country code, such as +91…');
      return;
    }
    setError('');
    setInput('');
    setBrief((previous) => ({ ...previous, [field.key]: answer }));
    post('user', field.key === 'contact' ? 'Contact added to the review.' : answer || 'Skip budget');
    if (step + 1 === briefFields.length) {
      setStep(null);
      setReview(true);
      reply('Here’s your project brief. Review or edit it before continuing. Nothing has been sent.');
    } else {
      setStep(step + 1);
      reply(briefFields[step + 1].question);
      composer.current?.focus({ preventScroll: true });
    }
  }
  function send(value = input) {
    const text = value.trim();
    if (busy.current || !text) return;
    if (step !== null) { addBriefAnswer(text); return; }
    if (/^(yes|sure|start a brief|start project|हाँ|हां)[.!]?$/.test(text.toLowerCase())) { startBrief(); return; }
    post('user', text);
    setInput('');
    setError('');
    const answer = answerStudioQuestion(text);
    if (answer.service) setService(answer.service);
    reply(answer.text + (review ? '' : '\n\nWant to tell us about your project?'));
    composer.current?.focus({ preventScroll: true });
  }
  function continueBrief() {
    if (!onReviewBrief) { onClose(); onSelectService(service); return; }
    onClose();
    onReviewBrief(brief, service);
  }
  function talkToPerson() {
    if (whatsappUrl && /^https:\/\/wa\.me\/\d+(?:\?|$)/.test(whatsappUrl)) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } else {
      onClose();
      onSelectService('General Enquiry');
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      {onOpen && (
        <button type="button" aria-label="Try The Fabri Assistant" aria-expanded={isOpen} aria-controls={dialogId} onClick={onOpen} hidden={isOpen} style={isOpen ? { display: 'none' } : undefined}
          className="fabri-chat-launcher fixed bottom-5 right-5 z-[60] inline-flex h-12 items-center gap-2 rounded-full bg-[#7B1427] px-4 font-semibold text-white shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 dark:bg-[#F4F3EF] dark:text-[#0D0D0D]">
          <MessageCircle size={19} aria-hidden="true" /><span className="text-sm">Chat with us</span>
        </button>
      )}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.aside id={dialogId} aria-labelledby={headingId} role="dialog" aria-modal="false" key="studio-chat"
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 25, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: 18, scale: 0.97 }}
            transition={{ duration: reduced ? 0.12 : 0.34, ease: [0.22, 1, 0.36, 1] }}
            onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}
            className="fabri-chat-panel fixed inset-x-3 bottom-3 z-[65] flex min-h-0 origin-bottom-right flex-col overflow-hidden rounded-3xl border border-black/10 bg-[#F4F3EF] text-[#0D0D0D] shadow-2xl dark:border-white/15 dark:bg-[#141315] dark:text-[#F4F3EF] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[420px]"
            style={{ height: 'min(42rem, calc(100dvh - 1.5rem))' }}>
            <header className="fabri-chat-bar flex items-center justify-between gap-3 border-b border-black/10 p-4 dark:border-white/15">
              <div className="flex min-w-0 items-center gap-3">
                <motion.div aria-hidden="true" initial={reduced ? false : { rotate: -20, scale: 0.85 }} animate={{ rotate: 0, scale: 1 }}
                  transition={{ delay: 0.06 }} className="fabri-chat-badge grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#7B1427] text-white dark:bg-[#F4F3EF] dark:text-[#7B1427]">
                  <Sparkles size={18} />
                </motion.div>
                <div>
                  <h2 id={headingId} className="font-semibold">The Fabri Assistant</h2>
                  <p className="text-xs opacity-75">Local demo · No messages are sent</p>
                </div>
              </div>
              <button ref={closeButton} type="button" aria-label="Close chatbot" onClick={onClose} className="fabri-chat-close grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X size={20} aria-hidden="true" /></button>
            </header>
            <div className="sr-only" aria-live="polite" aria-atomic="true">
              {announcement && <span key={announcement.id}>Assistant: {announcement.text}</span>}
            </div>
            <div ref={feed} onScroll={event => {
              const pane = event.currentTarget;
              followsLatest.current = pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 40;
              lastScrollTop.current = pane.scrollTop;
            }} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 [overflow-anchor:none]">
              <div role="log" aria-label="Chat messages" aria-live="off" className="space-y-3">
                {messages.map((message) => (
                  <p key={message.id} data-chat-sender={message.sender} className={'w-fit max-w-[92%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ' + (message.sender === 'user' ? 'ml-auto bg-[#7B1427] text-white dark:bg-[#F4F3EF] dark:text-[#0D0D0D]' : 'bg-black/5 dark:bg-white/10')}>
                    {reveal?.id === message.id ? <span data-chat-revealing aria-hidden="true">{reveal.text}</span> : (
                      <><span className="sr-only">{message.sender === 'user' ? 'You: ' : 'Assistant: '}</span>{message.text}</>
                    )}
                  </p>
                ))}
              </div>
              {typing && <TypingDots reduced={reduced} />}
              {!replying && step === null && !review && (
                <button type="button" onClick={startBrief} className="fabri-chat-outline fabri-chat-link inline-flex min-h-10 items-center gap-2 rounded-full border border-current px-3 py-1.5 text-sm font-semibold text-[#7B1427] dark:text-fabri-accent">
                  Want to tell us about your project? <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
              {!replying && review && (
                <section aria-label="Review your brief" className="fabri-chat-review space-y-3 rounded-2xl border border-black/15 p-3 dark:border-white/20">
                  <h3 className="font-semibold">Review your brief</h3>
                  {editing ? (
                    <form onSubmit={(event) => {
                      event.preventDefault();
                      if (!brief.project.trim() || !brief.timeline.trim() || !isContact(brief.contact.trim())) {
                        setError('Please check the project, timeline, and email or WhatsApp number.');
                        return;
                      }
                      setError(''); setEditing(false);
                    }} className="space-y-2">
                      {briefFields.map(({ key, label }) => <label key={key} className="block text-sm">{label}
                        <input value={brief[key]} maxLength={key === 'project' ? 500 : 160} required={key !== 'budget'}
                          onChange={(event) => setBrief({ ...brief, [key]: event.target.value })}
                          className="mt-1 block w-full rounded-lg border border-black/20 bg-transparent p-2 dark:border-white/25" />
                      </label>)}
                      <button type="submit" className="fabri-chat-outline rounded-full border border-current px-3 py-1.5 text-sm">Save edits</button>
                    </form>
                  ) : (
                    <>
                      <dl className="space-y-2 text-sm">{briefFields.map(({ key, label }) => <div key={key}>
                        <dt className="font-medium">{label}</dt><dd className="break-words opacity-80">{brief[key] || 'Not provided'}</dd>
                      </div>)}</dl>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => { setEditing(true); setError(''); }} className="fabri-chat-outline rounded-full border border-current px-3 py-1.5 text-sm">Edit brief</button>
                        <button type="button" onClick={continueBrief} className="fabri-chat-primary rounded-full bg-[#7B1427] px-3 py-1.5 text-sm text-white">{onReviewBrief ? 'Continue with this brief' : 'Open Contact section'}</button>
                      </div>
                      <p className="text-xs opacity-75">{onReviewBrief ? 'You will have a chance to check it again. No automatic send.' : 'Your draft stays in this chat. Nothing is sent or transferred.'}</p>
                    </>
                  )}
                </section>
              )}
            </div>
            <div className="fabri-chat-bar space-y-2 border-t border-black/10 p-3 dark:border-white/15">
              {step === null && !review && (
                <div className="flex flex-wrap gap-2" aria-label="Suggested questions">{quickPrompts.map((item) => (
                  <button type="button" disabled={replying} key={item} onClick={() => send(item)}
                    className="fabri-chat-outline rounded-full border border-black/15 px-2.5 py-1.5 text-xs disabled:opacity-50 dark:border-white/20">{item}</button>
                ))}</div>
              )}
              {!review && <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); send(); }}>
                <label className="sr-only" htmlFor={inputId}>{step === null ? 'Ask The Fabri Assistant' : briefFields[step].label}</label>
                <input ref={composer} id={inputId} value={input} onChange={(event) => setInput(event.target.value)} maxLength={500}
                  placeholder={step === null ? 'Ask about services or pricing…' : 'Type your answer…'}
                  className="min-w-0 flex-1 rounded-full border border-black/20 bg-transparent px-4 py-2 text-sm dark:border-white/25" />
                <button type="submit" disabled={replying || !input.trim()} aria-label="Send message" className="fabri-chat-primary grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#7B1427] text-white disabled:opacity-45 dark:bg-[#F4F3EF] dark:text-[#0D0D0D]">
                  <Send size={17} aria-hidden="true" />
                </button>
              </form>}
              {step !== null && !replying && (
                <div className="flex gap-3 text-xs">
                  {briefFields[step].key === 'budget' && <button type="button" className="fabri-chat-link underline" onClick={() => addBriefAnswer('')}>Skip budget</button>}
                  <button type="button" className="fabri-chat-link underline" onClick={() => { setStep(null); setInput(''); setError(''); setBrief(blankBrief); post('bot', 'Draft cancelled. Nothing was sent.'); }}>Cancel brief</button>
                </div>
              )}
              {error && <p role="alert" className="text-sm text-[#7B1427] dark:text-fabri-accent">{error}</p>}
              <button type="button" onClick={talkToPerson} className="fabri-chat-link min-h-8 text-xs underline underline-offset-4">Talk to a person</button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
