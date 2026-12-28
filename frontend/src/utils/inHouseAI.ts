import {
  guide, prompts, welcome,
  type ConversationTurn, type Guidance, type Knowledge,
} from '../../../backend/src/studioGuide.js';

import { helpLinkFor } from '../help/chatLinks';
import { whatsappLink } from '../data/contact';
import { servicesData } from '../data/services';

export { prompts };
export type Message = ConversationTurn & {
  id: string;
  lang?: Guidance['lang'];
  action?: { label: string; serviceName: string };
  whatsapp?: string;
  prompt?: boolean;
  needsReview?: boolean;
  service?: string;
};

const key = 'fabri.assistant.v2';
export const greeting: Message = { id: '1', sender: 'studio', text: welcome };
const inquiry = (serviceName?: string) => serviceName === 'The Fabri Gifts'
  ? { label: 'Explore The Fabri Gifts', serviceName }
  : { label: 'Make Inquiry', serviceName: servicesData.find(s => s.title === serviceName)?.title || servicesData[0].title };

export function loadConversation(): Message[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > 40) return null;
    const rows: Message[] = [greeting];
    for (const m of parsed) {
      if (!m || typeof m.id !== 'string' || !['user', 'studio'].includes(m.sender) ||
          typeof m.text !== 'string' || m.text.length > 1500 ||
          (m.lang != null && ![0, 1, 2].includes(m.lang))) return null;
      // Rebuild links from trusted studio configuration, never browser storage.
      rows.push({
        id: m.id, sender: m.sender, text: m.text, lang: m.lang, prompt: !!m.prompt,
        whatsapp: m.whatsapp ? whatsappLink() : undefined,
        action: m.action ? inquiry(m.action.serviceName) : undefined,
      });
    }
    return rows;
  } catch { return null; }
}

export function saveConversation(messages: Message[] | null) {
  try {
    localStorage.removeItem('fabri_ai_memory_v1');
    if (messages) localStorage.setItem(key, JSON.stringify(messages.slice(1).slice(-40)));
    else localStorage.removeItem(key);
    return true;
  } catch { return false; }
}

export async function answerQuestion(text: string, history: Message[], id: string, signal: AbortSignal, knowledge?: Knowledge): Promise<Message> {
  const context = history.filter(m => m.sender === 'user').slice(-12)
    .map(({ text, sender }) => ({ text, sender }));
  const gift = location.pathname.startsWith('/gifts');
  const result = guide(text, context, knowledge, gift);
  const link = helpLinkFor(text, gift);
  if (link && result.lang === 0 && (result.needsReview || link.direct)) {
    return { id, sender: 'studio', text: link.intro, lang: result.lang };
  }
  // The customer gets verified facts even when the Mac is offline. Only a
  // creative brief needs the local planner, and never the visitor's profile.
  if (result.creative) {
    const timeout = new AbortController();
    const stop = () => timeout.abort();
    signal.addEventListener('abort', stop, { once: true });
    const timer = setTimeout(stop, 9800);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', signal: timeout.signal, redirect: 'error', credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: context.slice(-3),brand: location.pathname.startsWith('/gifts')?'gifts':'studio' }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.source === 'local-gemma' && data.lang === result.lang &&
            typeof data.reply === 'string' && data.reply.length <= 1500) result.reply = data.reply;
      }
    } catch { /* Keep the browser's own answer on timeout or disconnection. */ }
    finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
    }
  }
  return {
    id, sender: 'studio', text: result.reply, lang: result.lang,
    service: result.service, needsReview: result.needsReview,
    whatsapp: result.whatsapp ? whatsappLink() : undefined,
    action: result.inquiry || result.gift ? inquiry(result.service) : undefined,
  };
}

// Use the customer's own words and omit canned prompts or other projects.
// The form must remain editable and never submits from chat.
export function briefFromChat(messages: Message[], service: string) {
  const lines: string[] = [];
  for (let i = messages.length - 1; i >= 0 && lines.length < 5; i--) {
    const row = messages[i];
    if (row.sender !== 'user' || row.prompt) continue;
    const answer = messages[i + 1];
    if (answer && !answer.action) continue;
    if (answer?.action && answer.action.serviceName !== service) break;
    if (/^(start a project|make (an )?(enquiry|inquiry)|send (an )?(enquiry|inquiry)|fill (the )?form|yes|ok|contact|whatsapp|draft)[.!? ]*$/i.test(row.text)) continue;
    if (!lines.includes(row.text)) lines.unshift(row.text);
  }
  return lines.join('\n').slice(-1500).trim();
}
