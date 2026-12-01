import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bot, User, ArrowRight } from 'lucide-react';

interface StudioAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectService: (service: string) => void;
}

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  action?: {
    label: string;
    serviceName: string;
  };
}

export const StudioAssistant: React.FC<StudioAssistantProps> = ({
  isOpen,
  onClose,
  onSelectService,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'bot',
      text: "Hello! I am The Fabri Studio Concierge. Ask me anything about our digital flagships, cinematic motion, scoped pricing packages, or project timelines.",
    }
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'How much does a scoped website cost?',
    'What is your motion film turnaround?',
    'What is the Launch + Enquiries bundle?',
    'How do we start a commission?',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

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
    setTyping(true);

    // Call /api/chat or local knowledge fallback
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend }),
      });

      if (response.ok) {
        const data = await response.json();
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: data.reply,
            action: data.action,
          }
        ]);
        setTyping(false);
        return;
      }
    } catch (err) {
      // Local fallback knowledge
    }

    // Local deterministic intelligence
    setTimeout(() => {
      let reply = "The Fabri is an independent creative studio building websites, cinematic motion films, and brand systems.";
      let action: { label: string; serviceName: string } | undefined;

      const lower = textToSend.toLowerCase();
      if (lower.includes('website') || lower.includes('cost') || lower.includes('price')) {
        reply = "Our Scoped Business Website is ₹20,000 ($250) delivered in 2-3 weeks with bespoke React/TypeScript code, mobile perfection, and SEO setup. Our complete Launch + Enquiries bundle (Website + Concierge System) is ₹23,000 ($290).";
        action = { label: 'Book Website Project', serviceName: 'Website Development' };
      } else if (lower.includes('video') || lower.includes('film') || lower.includes('motion')) {
        reply = "Our Scoped 60-second Brand Film is ₹6,000 ($75) with 5-7 days turnaround, featuring cinematic motion direction, licensed audio bed, and 9:16 vertical reels for social channels.";
        action = { label: 'Commission Brand Film', serviceName: 'Cinematic Video Production' };
      } else if (lower.includes('start') || lower.includes('contact') || lower.includes('hire')) {
        reply = "Starting is simple! You can fill out our Project Brief form below or message our team directly on WhatsApp for an immediate discussion.";
        action = { label: 'Open Project Inquiry', serviceName: 'General Inquiry' };
      } else {
        reply = "We craft digital experiences that make brands impossible to ignore. Every project is handled directly by senior creative technologists with transparent pricing and zero scope drift.";
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'bot',
          text: reply,
          action,
        }
      ]);
      setTyping(false);
    }, 600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] shadow-2xl flex flex-col justify-between animate-slide-left bg-[#FCFCFA] dark:bg-[#121214] text-[#111111] dark:text-[#F4F3EF] border-l border-black/10 dark:border-white/10">
      
      {/* Header */}
      <div className="p-5 border-b border-black/10 dark:border-white/10 bg-[#FCFCFA] dark:bg-[#121214] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-ink-900 dark:bg-white text-[#C6FF4D] dark:text-black flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-ink-900 dark:text-white">
              The Fabri Assistant
            </h3>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Online • Studio Knowledge
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-ink-500 dark:text-white/70 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-ink-900 text-white dark:bg-white dark:text-black font-medium rounded-br-none'
                  : 'bg-black/[0.04] text-ink-900 dark:bg-white/[0.08] dark:text-white rounded-bl-none border border-black/5 dark:border-white/10 font-normal'
              }`}
            >
              {msg.text}
            </div>

            {msg.action && (
              <button
                onClick={() => {
                  onSelectService(msg.action!.serviceName);
                  onClose();
                }}
                className="mt-2 text-xs font-mono font-bold text-burgundy dark:text-[#C6FF4D] hover:underline flex items-center gap-1 bg-burgundy/5 dark:bg-[#C6FF4D]/10 px-3 py-1.5 rounded-full border border-burgundy/10 dark:border-[#C6FF4D]/20"
              >
                <span>{msg.action.label}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}

        {typing && (
          <div className="flex items-center gap-1.5 text-xs font-mono text-ink-400 dark:text-neutral-400 p-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ink-400 dark:bg-white animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-ink-400 dark:bg-white animate-bounce delay-100" />
            <span className="w-1.5 h-1.5 rounded-full bg-ink-400 dark:bg-white animate-bounce delay-200" />
            <span>Assistant thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-5 py-2.5 border-t border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] flex gap-2 overflow-x-auto hide-scrollbar">
        {quickPrompts.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            className="text-[11px] whitespace-nowrap px-3.5 py-1.5 rounded-full bg-white dark:bg-white/10 border border-black/10 dark:border-white/15 text-ink-700 dark:text-white/90 hover:text-ink-900 hover:bg-neutral-100 dark:hover:bg-white/20 transition font-medium shadow-xs"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <div className="p-4 border-t border-black/10 dark:border-white/10 bg-[#FCFCFA] dark:bg-[#121214]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask about pricing, timeline, or services..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-full bg-black/[0.03] dark:bg-white/[0.08] border border-black/10 dark:border-white/15 focus:border-ink-900 dark:focus:border-white focus:bg-white dark:focus:bg-black focus:outline-none text-xs sm:text-sm text-ink-900 dark:text-white placeholder:text-ink-400 dark:placeholder:text-white/40 transition"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="w-9 h-9 rounded-full bg-ink-900 hover:bg-black text-white dark:bg-white dark:hover:bg-neutral-100 dark:text-black flex items-center justify-center transition disabled:opacity-30"
          >
            <Send className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </form>
      </div>

    </div>
  );
};
