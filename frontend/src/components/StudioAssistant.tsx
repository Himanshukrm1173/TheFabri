import {track} from '../utils/events'
import { useStudioMotion } from '../utils/motion'
import {summary as makeSummary} from '../help/summary'
import { helpLinkFor } from '../help/chatLinks'
import { useKnowledge, useChatReview } from '../utils/assistantKnowledge';
import { whatsappLink } from '../data/contact';
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { ArrowUp, X, ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { FabriLogo } from './FabriLogo';
import {
  answerQuestion, briefFromChat, greeting, loadConversation, prompts, saveConversation, type Message,
} from '../utils/inHouseAI';

function ReplyLink({ question }: { question?: Message }) {
  if (question?.sender !== 'user') return null
  const link = helpLinkFor(question.text, location.pathname.startsWith('/gifts'))
  if (!link) return null
  return <a className="block mt-2 underline underline-offset-2" href={link.href} target="_blank" rel="noopener">{link.label} ↗</a>
}

interface StudioAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectService: (service: string, draft?: string) => void;
}

export const StudioAssistant: React.FC<StudioAssistantProps> = ({
  isOpen, onClose, onSelectService,
}) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [saved] = useState(loadConversation);
  const entries = useKnowledge(isOpen);
  const review = useChatReview();
  const [remember, setRemember] = useState(!!saved);
  const [unavailable, setUnavailable] = useState(false);
  const [messages, setMessages] = useState<Message[]>(saved ?? [greeting]);
  const handoff = useRef<HTMLDialogElement>(null);
  const [summary,setSummary] = useState('');
  function reviewWhatsApp() {
    const rows = messages.slice(-12).reverse();
    const service = rows.find(m=>m.sender==='studio' && m.service)?.service;
    const lines = rows.filter(m=>m.sender==='user'&&!m.prompt).map(m=>m.text)
    setSummary(makeSummary(lines,'Hi! I came from the assistant.'+(service?' I’m interested in '+service+'.':'')))
    handoff.current?.showModal();
  }
  const [input, setInput] = useState('');
  const [responding, setResponding] = useState(false);
  const [writing, setWriting] = useState<Message | null>(null);
  const [partial, setPartial] = useState('');
  const reduced = useStudioMotion();
  const feed = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const follow = useRef(true);
  const request = useRef<AbortController | null>(null);
  const busy = responding || !!writing;
  const lang = [...messages].reverse().find(row => row.sender === 'studio')?.lang ?? 0;
  const quickPrompts = prompts[lang];

  useEffect(() => {
    if (!saveConversation(remember ? messages : null)) {
      if (remember) setRemember(false);
      setUnavailable(true);
    }
  }, [messages, remember]);
  useEffect(() => () => request.current?.abort(), []);

  const handleReset = () => {
    void review.forget();
    request.current?.abort();
    request.current = null;
    saveConversation(null);
    setRemember(false);
    setMessages([greeting]);
    setInput('');
    setWriting(null);
    setPartial('');
    setResponding(false);
    composer.current?.focus();
  };

  useLayoutEffect(() => {
    if (isOpen && follow.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [messages, responding, isOpen, partial]);

  useEffect(() => {
    if (!writing) return;
    const chunks = writing.text.match(/\S+\s*/gu) ?? [];
    let length = 0;
    const finish = () => {
      setMessages(prev => [...prev, writing]);
      setWriting(null);
      setPartial('');
    };
    if (!isOpen || reduced) {
      finish();
      return;
    }
    // Paint one growing bubble. The final reply alone enters the accessible log.
    const timer = window.setInterval(() => {
      length += Math.max(2, Math.ceil(chunks.length / 28));
      if (length >= chunks.length) {
        window.clearInterval(timer);
        finish();
      } else setPartial(chunks.slice(0, length).join(''));
    }, 50);
    return () => window.clearInterval(timer);
  }, [writing, reduced, isOpen]);

  const handleSend = async (prompt?: string) => {
    const text = (prompt ?? input).trim();
    if (!text || busy || request.current) return;
    follow.current = true;
    const controller = new AbortController();
    request.current = controller;
    const permission = review.active.current;
    const id = Date.now().toString();
    setMessages(prev => [...prev, { id, sender: 'user', text, prompt: !!prompt }]);
    if (!prompt) setInput('');
    setResponding(true);
    composer.current?.focus({ preventScroll: true });
    track('chat_question')
    const [answer] = await Promise.all([
      answerQuestion(text, messages, id + '-reply', controller.signal, entries),
      reduced ? null : new Promise(resolve => window.setTimeout(resolve, 320)),
    ]);
    if (controller.signal.aborted) return;
    void review.share(permission, text, answer);
    request.current = null;
    setResponding(false);
    if (reduced) setMessages(prev => [...prev, answer]);
    else setWriting(answer);
  };

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    follow.current = true;
    composer.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (handoff.current?.open) return;
      if (event.key === 'Escape') closeRef.current();
      if (event.key !== 'Tab' || !panel.current) return;
      const controls = panel.current.querySelectorAll<HTMLElement>('button:enabled, a[href], input:enabled');
      const first = controls[0], last = controls[controls.length - 1];
      if (!panel.current.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const launcher = Array.from(document.querySelectorAll<HTMLElement>('[aria-label="Open The Fabri Assistant"]'))
        .find(button => button.getClientRects().length);
      const trigger = previous instanceof HTMLElement && previous !== document.body && previous.isConnected ? previous : launcher;
      trigger?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={panel}
          role="dialog"
          aria-modal="true"
          data-studio-chat=""
          aria-label="The Fabri Assistant"
          initial={reduced ? false : { opacity: 0, y: 36, scale: 0.88, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.9, filter: 'blur(8px)' }}
          transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.85 }}
          style={{ transformOrigin: 'bottom right' }}
          className="fixed bottom-5 right-4 sm:right-5 z-[65] w-[calc(100vw-2rem)] sm:w-[410px] h-[620px] max-h-[calc(100dvh-2.5rem)] rounded-3xl bg-[#faf9f6]/95 dark:bg-[#111114]/95 backdrop-blur-2xl shadow-[0_32px_90px_rgba(0,0,0,0.38)] border border-black/10 dark:border-white/15 flex flex-col overflow-hidden text-[#111111] dark:text-[#F4F3EF]"
        >
          {/* Top Kinetic Accent Line */}
          <motion.div
            aria-hidden="true"
            animate={reduced ? undefined : { x: ['-40%', '120%'] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="h-[2px] w-1/2 bg-gradient-to-r from-transparent via-[#7B1427] dark:via-[#D4AF6A] to-transparent opacity-80 shrink-0"
          />

          {/* Editorial Glass Header */}
          <div className="px-3 sm:px-5 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <motion.div
                whileHover={{ rotate: 12, scale: 1.06 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                className="relative hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-[#111111] dark:bg-[#F4F3EF] text-[#F4F3EF] dark:text-[#111111] items-center justify-center shadow-sm"
              >
                <motion.span
                  aria-hidden="true"
                  animate={reduced ? undefined : { rotate: 360 }}
                  transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                  className="absolute -inset-1 rounded-full border border-dashed border-[#7B1427]/35 dark:border-[#D4AF6A]/45"
                />
                <FabriLogo className="w-4 h-4 relative" />
              </motion.div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-semibold text-xs sm:text-sm tracking-tight text-[#111111] dark:text-white">
                    The Fabri Assistant
                  </h3>
                  {/* Live Studio Desk Equalizer */}
                  <div className="hidden sm:flex items-center gap-[2px] h-3" aria-hidden="true">
                    {[0.4, 0.9, 0.6, 1].map((h, i) => (
                      <motion.span
                        key={i}
                        animate={reduced ? undefined : { scaleY: responding ? [0.3, 1, 0.35, h] : [h * 0.6, h, h * 0.5, h * 0.6] }}
                        transition={{
                          duration: responding ? 0.6 : 1.8,
                          repeat: Infinity,
                          delay: i * 0.14,
                          ease: 'easeInOut',
                        }}
                        className="w-[2px] h-3 rounded-full bg-[#7B1427] dark:bg-[#D4AF6A] origin-center"
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-ink-500 dark:text-white/55 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Project questions
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button onClick={reviewWhatsApp} title="Review WhatsApp message" aria-label="WhatsApp"
                className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition inline-flex items-center gap-1"
              >
                <span>WhatsApp</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
              <button
                onClick={onClose}
                aria-label="Close The Fabri Assistant"
                className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-ink-600 dark:text-white/70 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <dialog ref={handoff} className="m-auto p-6 rounded-2xl w-[min(90vw,390px)] bg-[#20161b] text-white backdrop:bg-black/70" aria-label="Review WhatsApp message">
            <label>Review your WhatsApp message<textarea className="w-full p-3 my-4 rounded-lg bg-black/40" rows={6} value={summary} onChange={e=>setSummary(e.target.value)} maxLength={750}/></label>
            <div className="flex justify-between"><button onClick={()=>handoff.current?.close()}>Cancel</button>{summary.trim()&&<a className="underline" href={whatsappLink(summary.trim())} target="_blank" rel="noopener noreferrer">Open WhatsApp ↗</a>}</div>
          </dialog>
          <div className="flex justify-between items-center px-4 border-b border-black/10 dark:border-white/10 text-xs">
            <label className="flex gap-2 py-2.5 items-center cursor-pointer">
              <input type="checkbox" checked={remember} disabled={unavailable} className="accent-[#b61b2b] h-4 w-4"
                onChange={event => setRemember(event.target.checked)} />
              Remember Me
            </label>
            <button type="button" className="inline-flex items-center gap-1 py-2.5" onClick={handleReset}>
              <RotateCcw size={13} /> Clear History
            </button>
          </div>
          {(entries || review.canErase || review.notice) && (
            <div className="px-4 py-2 text-xs border-b border-black/10 dark:border-white/10">
              {entries && <label className="flex gap-2 items-start cursor-pointer">
                <input type="checkbox" checked={review.sharing} disabled={review.clearing}
                  className="accent-[#b61b2b] h-4 w-4 shrink-0" onChange={e => review.toggle(e.target.checked)} />
                <span>Share new messages and replies with the founders for 90 days to improve answers. Leave out private details.</span>
              </label>}
              {review.canErase && <button type="button" disabled={review.clearing} className="underline mt-1"
                onClick={() => void review.forget()}>{review.clearing ? 'Deleting…' : 'Delete shared copy from this tab'}</button>}
              <span role="status" className="block">{review.notice}</span>
            </div>
          )}
          {(remember || unavailable) && (
            <p className="text-xs px-4 pt-2" role="status">
              {unavailable ? 'Browser storage is unavailable. Remember Me is off.' : 'This browser remembers your last 40 messages. Turn off to forget them.'}
            </p>
          )}

          <div ref={feed} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions"
            onScroll={event => {
              const el = event.currentTarget;
              follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 44;
            }}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 space-y-4 hide-scrollbar">
            <div className="contents">
            {(writing ? [...messages, writing] : messages).map((msg, index) => (
              <motion.div
                key={msg.id + (msg === writing ? "-typing" : "")}
                lang={msg.lang === 1 ? "hi" : msg.lang === 2 ? "hi-Latn" : "en"}
                aria-hidden={msg === writing || undefined}
                initial={reduced || msg.sender === "studio" ? false : { opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[10px] font-mono uppercase tracking-widest opacity-45 mb-1 px-1">
                  {msg.sender === 'user' ? 'You' : 'The Fabri Assistant'}
                </span>

                <div
                  className={`max-w-[92%] whitespace-pre-line [overflow-wrap:anywhere] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#111111] text-white dark:bg-[#F4F3EF] dark:text-[#111111] font-medium rounded-br-sm shadow-sm'
                      : 'bg-white/75 dark:bg-white/[0.08] text-[#111111] dark:text-[#F4F3EF] rounded-bl-sm border border-black/[0.07] dark:border-white/10 shadow-sm'
                  }`}
                >
                  {msg === writing ? partial : msg.whatsapp ? (
                    <>
                      <p className="mb-2">{msg.text}</p>
                      <button onClick={reviewWhatsApp} className="inline-flex items-center gap-1 font-semibold underline underline-offset-2">
                        <span>WhatsApp</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </>

                  ) : (
                    msg.id === greeting.id ? entries?.greeting.answers[0] ?? msg.text : msg.text
                  )}
                  {msg.sender === 'studio' && msg !== writing && <ReplyLink question={messages[index - 1]} />}
                </div>

                {msg !== writing && msg.action && (
                  <motion.button
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={reduced ? { duration: 0 } : { delay: 0.25, duration: 0.3 }}
                    whileHover={{ scale: 1.04, x: 2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      if (msg.action!.serviceName === 'The Fabri Gifts') {
                        window.location.assign('/gifts/#packages');
                        return;
                      }
                      onSelectService(msg.action!.serviceName, briefFromChat(messages.slice(0, index), msg.action!.serviceName));
                      onClose();
                    }}
                    className="mt-2 min-h-11 text-xs font-mono font-semibold text-[#7B1427] dark:text-[#D4AF6A] hover:underline inline-flex items-center gap-1.5 bg-[#7B1427]/8 dark:bg-[#D4AF6A]/10 px-3.5 py-1.5 rounded-full border border-[#7B1427]/15 dark:border-[#D4AF6A]/25 transition"
                  >
                    <span>{msg.action.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </motion.button>
                )}
              </motion.div>
            ))}

            </div>
            {responding && (
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 text-[11px] font-mono text-ink-500 dark:text-white/60 px-2 py-1.5"
              >
                <div className="flex items-center gap-1 bg-white/60 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/10 rounded-full px-3 py-2">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: dot * 0.14 }}
                      className="w-1.5 h-1.5 rounded-full bg-[#7B1427] dark:bg-[#D4AF6A]"
                    />
                  ))}
                </div>
              </motion.div>
            )}

          </div>

          {/* Quick Topics */}
          <div className="shrink-0 px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.08] flex gap-1.5 overflow-x-auto hide-scrollbar">
            {quickPrompts.map((q, idx) => (
              <motion.button
                key={idx}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? { duration: 0 } : { delay: 0.1 + idx * 0.05, duration: 0.25 }}
                whileHover={{ scale: 1.04, y: -1 }}
                whileTap={{ scale: 0.96 }}
                disabled={busy}
                onClick={() => handleSend(q)}
                className="min-h-10 text-xs font-mono whitespace-nowrap px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10 text-ink-700 dark:text-white/85 hover:bg-black/[0.08] dark:hover:bg-white/15 transition"
              >
                {q}
              </motion.button>
            ))}
          </div>

          {/* Sleek Pill Input Bar */}
          <div className="p-3.5 border-t border-black/[0.08] dark:border-white/10">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 bg-white/80 dark:bg-white/[0.06] border border-black/10 dark:border-white/15 rounded-full pl-4 pr-1.5 py-1.5 focus-within:border-[#7B1427] dark:focus-within:border-[#D4AF6A] focus-within:shadow-[0_0_0_3px_rgba(123,20,39,0.08)] dark:focus-within:shadow-[0_0_0_3px_rgba(212,175,106,0.12)] transition-all"
            >
              <input
                type="text"
                ref={composer}
                aria-label="Ask The Fabri Assistant"
                maxLength={1500}
                placeholder={["Ask about your project…", "प्रोजेक्ट के बारे में पूछें…", "Project ke baare mein poochhiye…"][lang]}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="min-w-0 flex-1 bg-transparent focus:outline-none text-base sm:text-sm text-[#111111] dark:text-white placeholder:text-ink-400 dark:placeholder:text-white/40"
              />
              <motion.button
                type="submit"
                disabled={!input.trim() || busy}
                aria-label="Send message"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                className="w-8 h-8 rounded-full bg-[#7B1427] hover:bg-[#5C0D1B] dark:bg-[#D92638] dark:hover:bg-[#b81e2e] text-white flex items-center justify-center transition disabled:opacity-30"
              >
                <ArrowUp className="w-4 h-4" />
              </motion.button>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </MotionConfig>
  );
};
