import replies from '../../../backend/src/studio-replies.json';
import { asksForWhatsApp, studioAvailability, whatsappDisplay, whatsappLink } from '../data/contact';
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowUp, X, ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { giftOrImageReply } from './gifts/assistant';
import { FabriLogo } from './FabriLogo';
import {
  generateInHouseReplyAsync,
  loadLearnedProfile,
  saveLearnedProfile,
  clearLearnedProfile,
  learnFromMessage,
} from '../utils/inHouseAI';

function studioContactReply(question: string) {
  if (/\b(?:automation|automate|automated|automating|booking systems?|appointment reminders?|google sheets)\b/i.test(question)) {
    return {
      text: /\bwhats\s?app\b/i.test(question) ? replies.whatsappAutomation : replies.automation,
      action: { label: 'Make Inquiry', serviceName: 'Business Automation' },
    };
  }
  if (asksForWhatsApp(question) || /\b(?:your e-?mail|e-?mail address|response time|reply|respond|working hours|open on weekends)\b/i.test(question)) {
    return { text: studioAvailability, whatsapp: whatsappLink() };
  }
}

interface StudioAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectService: (service: string) => void;
}

interface Message {
  id: string;
  sender: 'studio' | 'user';
  text: string;
  whatsapp?: string;
  action?: {
    label: string;
    serviceName: string;
  };
}

const StreamingText: React.FC<{ text: string; animateWords?: boolean }> = ({
  text,
  animateWords = true,
}) => {
  const reducedMotion = useReducedMotion();
  const lines = text.split('\n');
  let runningIdx = 0;

  const renderSegment = (segment: string, keyPrefix: string) => {
    const parts = segment.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, pIdx) => {
      const isBold = part.startsWith('**') && part.endsWith('**');
      const cleanPart = isBold ? part.slice(2, -2) : part;
      const words = cleanPart.split(/(\s+)/);
      return (
        <span key={`${keyPrefix}-${pIdx}`} className={isBold ? 'font-semibold' : undefined}>
          {words.map((word, wIdx) => {
            // Preserve real spaces for copying, reading aloud and text selection.
            if (reducedMotion || !animateWords || !word.trim()) return word;
            const idx = runningIdx++;
            return (
              <motion.span
                key={wIdx}
                initial={{ opacity: 0, y: 4, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx * 0.02, 0.75),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="inline-block"
              >
                {word}
              </motion.span>
            );
          })}
        </span>
      );
    });
  };

  return (
    <div className="space-y-1.5">
      {lines.map((line, lIdx) =>
        line.trim() === '' ? (
          <div key={lIdx} className="h-1" />
        ) : (
          <div key={lIdx}>{renderSegment(line, `line-${lIdx}`)}</div>
        )
      )}
    </div>
  );
};

export const StudioAssistant: React.FC<StudioAssistantProps> = ({
  isOpen,
  onClose,
  onSelectService,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'studio',
      text: 'Welcome to The Fabri Assistant. Ask about websites, AI images, AI videos, design, business automation or personalised gifts.',
    },
  ]);
  const [input, setInput] = useState('');
  const [responding, setResponding] = useState(false);
  const [quickPrompts, setQuickPrompts] = useState<string[]>([
    'Website timelines & scope',
    'AI video turnaround',
    'AI images for brands',
    'The Fabri Gifts',
    'Business Automation',
    'How pricing works',
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleReset = () => {
    clearLearnedProfile();
    setMessages([
      {
        id: '1',
        sender: 'studio',
        text: 'Welcome to The Fabri Assistant. Ask about websites, AI images, AI videos, design, business automation or personalised gifts.',
      },
    ]);
    setQuickPrompts([
      'Website timelines & scope',
      'AI video turnaround',
      'AI images for brands',
      'The Fabri Gifts',
      'Business Automation',
      'How pricing works',
    ]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, responding]);

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || input;
    if (!textToSend.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInput('');
    const answer = giftOrImageReply(textToSend) ?? studioContactReply(textToSend);
    if (answer) {
      setMessages(prev => [...prev, { id: String(Date.now() + 1), sender: 'studio', ...answer }]);
      return;
    }
    setResponding(true);

    const historyPayload = messages.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));
    const updatedMemory = learnFromMessage(textToSend, loadLearnedProfile());
    saveLearnedProfile(updatedMemory);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          memory: updatedMemory,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.learned) {
          saveLearnedProfile(data.learned);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'studio',
            text: data.reply,
            action: data.action || undefined,
          },
        ]);
        if (Array.isArray(data.followUps) && data.followUps.length > 0) {
          setQuickPrompts(data.followUps);
        }
        setResponding(false);
        return;
      }
    } catch {
      // Fallback to in-house Studio Engine
    }

    const aiResult = await generateInHouseReplyAsync(textToSend, historyPayload, updatedMemory);
    setMessages((prev) => [
      ...prev,
      {
        id: (Date.now() + 1).toString(),
        sender: 'studio',
        text: aiResult.reply,
        action: aiResult.action,
      },
    ]);
    if (aiResult.followUps && aiResult.followUps.length > 0) {
      setQuickPrompts(aiResult.followUps);
    }
    setResponding(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="The Fabri Assistant"
          initial={{ opacity: 0, y: 36, scale: 0.88, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: 24, scale: 0.9, filter: 'blur(8px)' }}
          transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.85 }}
          style={{ transformOrigin: 'bottom right' }}
          className="fixed bottom-5 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[410px] h-[575px] max-h-[calc(100dvh-2.5rem)] rounded-3xl apple-glass shadow-[0_32px_90px_rgba(0,0,0,0.38)] border border-black/10 dark:border-white/15 flex flex-col overflow-hidden text-[#111111] dark:text-[#F4F3EF]"
        >
          {/* Top Kinetic Accent Line */}
          <motion.div
            aria-hidden="true"
            animate={{ x: ['-40%', '120%'] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="h-[2px] w-1/2 bg-gradient-to-r from-transparent via-[#7B1427] dark:via-[#D4AF6A] to-transparent opacity-80 shrink-0"
          />

          {/* Editorial Glass Header */}
          <div className="px-3 sm:px-5 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <motion.div
                whileHover={{ rotate: 12, scale: 1.06 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                className="relative hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-[#111111] dark:bg-[#F4F3EF] text-[#F4F3EF] dark:text-[#111111] items-center justify-center shadow-sm"
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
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
                        animate={{ scaleY: responding ? [0.3, 1, 0.35, h] : [h * 0.6, h, h * 0.5, h * 0.6] }}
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
              <button
                onClick={handleReset}
                aria-label="Reset conversation"
                title="New conversation"
                className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-ink-600 dark:text-white/70 flex items-center justify-center transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <a
                href={whatsappLink()}
                title={`WhatsApp ${whatsappDisplay}`}
                aria-label={`WhatsApp ${whatsappDisplay}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition inline-flex items-center gap-1"
              >
                <span>WhatsApp</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <button
                onClick={onClose}
                aria-label="Close The Fabri Assistant"
                className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-ink-600 dark:text-white/70 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Message Feed */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 hide-scrollbar">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[10px] font-mono uppercase tracking-widest opacity-45 mb-1 px-1">
                  {msg.sender === 'user' ? 'You' : 'The Fabri Assistant'}
                </span>

                <div
                  className={`max-w-[86%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#111111] text-white dark:bg-[#F4F3EF] dark:text-[#111111] font-medium rounded-br-sm shadow-sm'
                      : 'bg-white/75 dark:bg-white/[0.08] text-[#111111] dark:text-[#F4F3EF] rounded-bl-sm border border-black/[0.07] dark:border-white/10 shadow-sm'
                  }`}
                >
                  {msg.whatsapp ? (
                    <>
                      <p className="mb-2">{msg.text}</p>
                      <a href={msg.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex flex-col gap-1">
                        <span>Message us on WhatsApp</span>
                        <span className="whitespace-nowrap font-semibold underline underline-offset-2">{whatsappDisplay}</span>
                      </a>
                    </>
                  ) : msg.sender === 'studio' ? (
                    <StreamingText text={msg.text} animateWords={msg.id !== '1'} />
                  ) : (
                    msg.text
                  )}
                </div>

                {msg.action && (
                  <motion.button
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.3 }}
                    whileHover={{ scale: 1.04, x: 2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      if (msg.action!.serviceName === 'The Fabri Gifts') {
                        window.location.assign('/gifts');
                        return;
                      }
                      onSelectService(msg.action!.serviceName);
                      onClose();
                    }}
                    className="mt-2 text-[11px] font-mono font-semibold text-[#7B1427] dark:text-[#D4AF6A] hover:underline inline-flex items-center gap-1.5 bg-[#7B1427]/8 dark:bg-[#D4AF6A]/10 px-3.5 py-1.5 rounded-full border border-[#7B1427]/15 dark:border-[#D4AF6A]/25 transition"
                  >
                    <span>{msg.action.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </motion.button>
                )}
              </motion.div>
            ))}

            {responding && (
              <motion.div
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
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Topics */}
          <div className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.08] flex gap-1.5 overflow-x-auto hide-scrollbar">
            {quickPrompts.map((q, idx) => (
              <motion.button
                key={idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.05, duration: 0.25 }}
                whileHover={{ scale: 1.04, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => handleSend(q)}
                className="text-[11px] font-mono whitespace-nowrap px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10 text-ink-700 dark:text-white/85 hover:bg-black/[0.08] dark:hover:bg-white/15 transition"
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
                placeholder="Ask about scope, timelines, or AI videos..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 bg-transparent focus:outline-none text-xs sm:text-sm text-[#111111] dark:text-white placeholder:text-ink-400 dark:placeholder:text-white/40"
              />
              <motion.button
                type="submit"
                disabled={!input.trim()}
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
  );
};
