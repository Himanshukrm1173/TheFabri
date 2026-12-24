import replies from '../../../backend/src/studio-replies.json';
import { delivery } from '../data/delivery';

export interface AIHistoryItem {
  sender: 'studio' | 'user';
  text: string;
}

export interface LearnedProfile {
  name?: string;
  business?: string;
  industry?: string;
  goal?: string;
  preference?: string;
  facts: string[];
}

export interface InHouseAIResponse {
  reply: string;
  action?: {
    label: string;
    serviceName: string;
  };
  followUps?: string[];
  learned?: LearnedProfile;
}

const MEMORY_KEY = 'fabri_ai_memory_v1';

export function loadLearnedProfile(): LearnedProfile {
  if (typeof window === 'undefined') return { facts: [] };
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (!raw) return { facts: [] };
    const parsed = JSON.parse(raw);
    return {
      name: parsed.name,
      business: parsed.business,
      industry: parsed.industry,
      goal: parsed.goal,
      preference: parsed.preference,
      facts: Array.isArray(parsed.facts) ? parsed.facts.slice(-10) : [],
    };
  } catch {
    return { facts: [] };
  }
}

export function saveLearnedProfile(profile: LearnedProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLearnedProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(MEMORY_KEY);
  } catch {
    // Ignore
  }
}

export function learnFromMessage(message: string, current: LearnedProfile): LearnedProfile {
  const next: LearnedProfile = {
    ...current,
    facts: [...(current.facts || [])],
  };
  const clean = message.trim();

  // Learn name ("my name is...", "call me...", "I'm ...")
  const nameMatch = clean.match(/\b(?:my name is|call me|i am|i'm|im)\s+([A-Z][a-z]{1,18}|[a-z]{2,15})\b/i);
  if (nameMatch) {
    const candidate = nameMatch[1].trim();
    const blocked = new Set([
      'a', 'an', 'the', 'looking', 'trying', 'building', 'making', 'here', 'asking',
      'testing', 'interested', 'broke', 'rich', 'tired', 'hungry', 'confused', 'happy',
      'ready', 'batman', 'founder', 'developer', 'student', 'designer', 'owner', 'ceo',
      'just', 'not', 'very', 'so', 'really', 'bored', 'stressed', 'excited', 'new', 'good', 'fine',
    ]);
    if (!blocked.has(candidate.toLowerCase())) {
      next.name = candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
    }
  }

  // Learn business / brand ("I run a...", "my brand is...", "launching...")
  const bizMatch = clean.match(
    /\b(?:i run|we run|i own|i have|building|launching|my brand is|our company is|we are a|i'm a|i am a)\s+(?:a\s+|an\s+|called\s+)?([a-zA-Z0-9\s\-&]{3,36}?)(?:[.,!?]|$|\s+and\s+|\s+for\s+|\s+with\s+)/i
  );
  if (bizMatch) {
    next.business = bizMatch[1].trim();
  }

  // Learn goal ("I want...", "I need...", "looking for...")
  const goalMatch = clean.match(/\b(?:i want|we want|i need|we need|looking for)\s+(?:a\s+|an\s+|to\s+)?([^.!?]{4,60})/i);
  if (goalMatch) {
    next.goal = goalMatch[1].trim();
  }

  // Learn preference ("I like...", "I prefer...", "make it...")
  const prefMatch = clean.match(/\b(?:i like|i prefer|we prefer|our style is|make it)\s+([^.!?]{3,50})/i);
  if (prefMatch) {
    next.preference = prefMatch[1].trim();
  }

  // Explicit "remember that..." / "note that..."
  const remMatch = clean.match(/\b(?:remember that|remember|note that|keep in mind)\s+([^.!?]{4,90})/i);
  if (remMatch) {
    const fact = remMatch[1].trim();
    if (!next.facts.includes(fact)) {
      next.facts = [...next.facts.slice(-7), fact];
    }
  }

  return next;
}

interface TopicRule {
  id: string;
  phrases?: string[];
  keywords: string[];
  weight?: number;
  reply: string;
  action?: {
    label: string;
    serviceName: string;
  };
  followUps: string[];
}

const TOPIC_RULES: TopicRule[] = [
  {
    id: 'portfolio',
    keywords: ['portfolio', 'past projects', 'your work', 'your clients', 'how many clients', 'customers do you have', 'client count', 'case studies', 'websites you built'],
    weight: 3.5,
    reply: 'Visit the websites we built for +2 Shri Krishna High School, Chewara and Peblo in the Our Work Speaks section.',
    followUps: ['Website timelines & scope', 'Start a Project'],
  },
  {
    id: 'how_are_you',
    phrases: [
      'how are you', 'how are u', 'how r u', "how's it going", 'hows it going',
      'how are you doing', "what's up", 'whats up', 'wassup', 'kaise ho',
      'kaisa hai', 'kaise hain', 'kya haal', 'all good', 'how do you do',
    ],
    keywords: ['wassup', 'howdy'],
    weight: 2.8,
    reply:
      "Surviving on virtual espresso — thanks for asking!\nHow are *you* doing? Tell me what you're building or ask me anything.",
    followUps: ['What do you know about me?', 'Tell me a studio joke', 'Website timelines & scope', 'How pricing works'],
  },
  {
    id: 'thanks_bye',
    phrases: ['thank you', 'thanks a lot', 'see you', 'take care', 'good night'],
    keywords: ['thanks', 'thank', 'thx', 'ty', 'dhanyawad', 'shukriya', 'bye', 'goodbye', 'cya', 'gn'],
    weight: 2.6,
    reply:
      "Anytime! Whenever you're ready to turn your idea into something real, just hit **Let's Talk** or drop back in here.",
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Website timelines & scope', 'How pricing works'],
  },
  {
    id: 'greeting',
    phrases: [
      'good morning', 'good evening', 'good afternoon', 'hello there', 'hey there',
      'nice to meet you', 'ram ram', 'radhe radhe', 'jai shri ram', 'sat sri akal',
      'ni hao', 'guten tag', 'sab badhiya', 'aur bhai',
    ],
    keywords: [
      'hi', 'hii', 'hiii', 'hello', 'helloo', 'hey', 'heyy', 'heyyy', 'hiya', 'heya',
      'namaste', 'namaskar', 'pranam', 'adaab', 'salaam', 'assalamualaikum',
      'hola', 'bonjour', 'ciao', 'konnichiwa', 'annyeong', 'hallo', 'ola', 'aloha', 'salut', 'marhaba',
      'yo', 'sup', 'gm', 'morning', 'evening', 'greetings', 'welcome',
    ],
    weight: 2.5,
    reply:
      "Hey! Welcome to **The Fabri**.\nTell me about yourself or what you're building — I learn as we chat so I can give you faster, sharper answers.",
    followUps: ['What do you know about me?', 'Give me ideas for my brand', 'Website timelines & scope', 'How pricing works'],
  },
  {
    id: 'who_am_i',
    phrases: ['who am i', 'about me', 'about myself', 'roast me', 'what do you know about me', 'what did i tell you', 'summarize our chat'],
    keywords: [],
    weight: 3.5,
    reply:
      "Psychic reading incoming:\n• You have great taste (you're here, after all).\n• Drop your name, brand, or goal and I'll remember it across our chat!",
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Give me ideas for my brand', 'Website timelines & scope', 'How pricing works'],
  },
  {
    id: 'joke',
    phrases: ['tell me a joke', 'studio joke', 'make me laugh'],
    keywords: ['joke', 'funny', 'laugh', 'entertain', 'bored', 'meme'],
    weight: 3,
    reply:
      "How many designers does it take to change a lightbulb?\nNone — they just dim the room, add a 3D marble statue, and call it **'Quiet Luxury.'**",
    followUps: ['What do you know about me?', 'Give me ideas for my brand', 'Start a Project'],
  },
  {
    id: 'pricing',
    phrases: ['how much', 'what is the price', 'how pricing works'],
    keywords: ['price', 'pricing', 'cost', 'rate', 'rates', 'budget', 'fee', 'fees', 'charge', 'quote', 'estimate', 'package', 'plan'],
    weight: 3.2,
    reply:
      replies.pricing,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['How do payments work?', 'Website timelines & scope', 'Do I own the source code?'],
  },
  {
    id: 'payments',
    phrases: ['payment terms', 'how do payments work', 'how do i pay'],
    keywords: ['payment', 'payments', 'pay', 'installment', 'advance', 'invoice', 'gst', 'upi', 'stripe', 'currency'],
    weight: 3,
    reply:
      "We’ll agree on the scope, payment schedule and costs with you before starting your project.",
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['How does your 4-phase process work?', 'Do you sign an NDA?'],
  },
  {
    id: 'nda',
    phrases: ['sign an nda', 'non disclosure'],
    keywords: ['nda', 'secret', 'stealth', 'confidential', 'privacy'],
    weight: 3,
    reply:
      "You can request a mutual NDA before sharing sensitive project details.",
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Do I own the source code?', 'How do payments work?'],
  },
  {
    id: 'ownership',
    phrases: ['own the source code', 'source code', 'intellectual property'],
    keywords: ['own', 'ownership', 'source', 'github', 'rights', 'license'],
    weight: 3,
    reply:
      "We confirm ownership, source files, usage rights, and any ongoing costs in your quote.",
    followUps: ['Website timelines & scope', 'Start a Project'],
  },
  {
    id: 'seo',
    phrases: ['rank on google', 'google search', 'core web vitals'],
    keywords: ['seo', 'google', 'rank', 'ranking', 'lighthouse', 'analytics'],
    weight: 3,
    reply:
      "Google SEO is built in from day one: clean HTML, JSON-LD schema, sitemaps, social preview cards, and optimised assets.",
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Website timelines & scope', 'How pricing works'],
  },
  {
    id: 'website',
    phrases: ['build a website', 'business website', 'flagship website'],
    keywords: ['website', 'websites', 'web', 'site', 'landing', 'react', 'typescript', '3d', 'webgl', 'interactive', 'flagship', 'saas', 'app'],
    weight: 2.3,
    reply:
      `We build websites and web apps. Typical delivery is ${delivery.simpleWebsite.toLowerCase()} for simple websites and ${delivery.customWebsite} for custom websites. ${replies.complex}`,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Business Automation', 'How does your 4-phase process work?', 'How pricing works'],
  },
  {
    id: 'video',
    phrases: ['ai video', 'ai videos', 'brand film', 'promo video', 'social reel'],
    keywords: ['video', 'videos', 'film', 'commercial', 'reel', 'reels', 'motion', 'promo', 'teaser', 'animation'],
    weight: 2.5,
    reply:
      `${replies.video} Typical delivery is ${delivery.aiVideo.toLowerCase()}.`,
    action: { label: 'Make Inquiry', serviceName: 'AI Videos' },
    followUps: ['Website timelines & scope', 'How pricing works', 'Start a Project'],
  },
  {
    id: 'uiux',
    phrases: ['ui ux', 'ui/ux', 'app design'],
    keywords: ['ui', 'ux', 'design', 'figma', 'prototype', 'dashboard', 'portal', 'wireframe', 'interface'],
    weight: 2.5,
    reply:
      replies.design,
    action: { label: 'Make Inquiry', serviceName: 'UI/UX & App Design' },
    followUps: ['Website timelines & scope', 'Request a Quote'],
  },
  {
    id: 'branding',
    phrases: ['logo design', 'brand identity'],
    keywords: ['logo', 'brand', 'identity', 'monogram', 'typography', 'packaging', 'guidelines', 'rebrand'],
    weight: 2.5,
    reply:
      replies.identity,
    action: { label: 'Make Inquiry', serviceName: 'Logo & Brand Identity' },
    followUps: ['Website timelines & scope', 'Start a Project'],
  },
  {
    id: 'automation',
    phrases: ['business automation', 'appointment reminders', 'google sheets'],
    keywords: ['automation', 'automate', 'booking', 'reminders', 'leads', 'enquiries'],
    weight: 2.6,
    reply:
      replies.automation,
    action: { label: 'Make Inquiry', serviceName: 'Business Automation' },
    followUps: ['Website timelines & scope', 'Request a Quote'],
  },
  {
    id: 'process',
    phrases: ['how do you work', '4 phases', 'scope drift'],
    keywords: ['process', 'workflow', 'milestone', 'milestones', 'phase', 'phases', 'revision', 'revisions'],
    weight: 2.6,
    reply:
      "4 clear steps — **Discover → Design → Develop → Deliver**. You review the work at each milestone.",
    followUps: ['Website timelines & scope', 'How do payments work?'],
  },
  {
    id: 'timeline',
    phrases: ['how long', 'how fast', 'delivery time'],
    keywords: ['timeline', 'timelines', 'turnaround', 'fast', 'days', 'weeks', 'deadline', 'urgent'],
    weight: 2.6,
    reply:
      `Typical delivery\n• AI video: ${delivery.aiVideo}\n• Simple website: ${delivery.simpleWebsite}\n• Custom website: ${delivery.customWebsite}\n${replies.complex}`,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['How does your 4-phase process work?', 'Start a Project'],
  },
  {
    id: 'contact',
    phrases: ['how to start', 'book a call'],
    keywords: ['start', 'hire', 'book', 'contact', 'talk', 'call', 'commission', 'enquiry', 'inquiry', 'whatsapp'],
    weight: 2.4,
    reply:
      replies.contact,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Website timelines & scope', 'AI video turnaround'],
  },
];

export function generateInHouseReply(
  message: string,
  history: AIHistoryItem[] = [],
  existingMemory?: LearnedProfile
): InHouseAIResponse {
  const clean = message.trim();
  const lower = clean.toLowerCase();

  const learned = learnFromMessage(clean, existingMemory || loadLearnedProfile());
  saveLearnedProfile(learned);

  const nameHi = learned.name ? `${learned.name}, ` : '';

  // Explicit memory recall ("what do you know about me?", "who am i?")
  if (/\b(who am i|what do you know about me|what did i tell you|summarize our chat|remember me)\b/i.test(lower)) {
    const items: string[] = [];
    if (learned.name) items.push(`• **Name:** ${learned.name}`);
    if (learned.business) items.push(`• **Business / Role:** ${learned.business}`);
    if (learned.goal) items.push(`• **Goal:** ${learned.goal}`);
    if (learned.preference) items.push(`• **Preference:** ${learned.preference}`);
    for (const f of learned.facts) items.push(`• **Note:** ${f}`);

    if (items.length > 0) {
      return {
        reply: `Here's what I've learned from our chat so far:\n${items.join('\n')}\n\nWant me to use this to recommend your best next step?`,
        learned,
        action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
        followUps: ['Give me ideas for my brand', 'Website timelines & scope', 'How pricing works'],
      };
    }
  }

  // Explicit "remember that ..." confirmation
  if (/\b(remember that|note that|keep in mind)\b/i.test(lower)) {
    return {
      reply: `Got it, ${nameHi || ''}locked into my memory! I'll keep that in mind for everything we discuss next.`,
      learned,
      followUps: ['What do you know about me?', 'How pricing works'],
    };
  }

  // Keep explicit service and timing questions separate from earlier topics.
  const isFollowUp =
    !/\b(pricing|prices?|costs?|quotes?|how much|portfolio|clients|customers|your work|websites?|sites?|videos?|timelines?|turnaround|delivery time|how long|how fast)\b/i.test(lower) &&
    clean.split(/\s+/).length <= 5 &&
    /\b(more|details|explain|why|how|yes|sure|ok|that|this|it|compare|difference)\b/i.test(lower);

  const combinedText =
    isFollowUp && history.length > 0
      ? `${lower} ${history
          .slice(-2)
          .map((h) => h.text.toLowerCase())
          .join(' ')}`
      : lower;

  let bestRule: TopicRule | null = null;
  let bestScore = 0;

  // A combined timing question needs both estimates, even if a service matches more keywords.
  const combinedTimeline =
    /\b(websites?|sites?)\b/.test(lower) && /\b(videos?|films?)\b/.test(lower) &&
    /\b(how long|how fast|timelines?|turnaround|delivery|days?|weeks?|take)\b/.test(lower);

  for (const rule of TOPIC_RULES) {
    let score = 0;
    const weight = rule.weight ?? 1;
    for (const phrase of rule.phrases || []) {
      if (combinedText.includes(phrase)) score += 4.2 * weight;
    }
    for (const kw of rule.keywords) {
      const regex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (regex.test(combinedText)) score += 1.6 * weight;
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (combinedTimeline) {
    bestRule = TOPIC_RULES.find(rule => rule.id === 'timeline') ?? null;
  }

  if (bestRule && (combinedTimeline || bestScore >= 2.2)) {
    const personalizedReply =
      learned.name && !bestRule.reply.startsWith(learned.name)
        ? `${nameHi}${bestRule.reply.charAt(0).toLowerCase()}${bestRule.reply.slice(1)}`
        : bestRule.reply;

    return {
      reply: personalizedReply,
      action: bestRule.action,
      followUps: bestRule.followUps,
      learned,
    };
  }

  return {
    reply: `${nameHi}interesting question on *"${clean.slice(0, 70)}${clean.length > 70 ? '…' : ''}"*. Tell me what you're building or ask about pricing, timelines, SEO, or any general topic!`,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['What do you know about me?', 'Website timelines & scope', 'How pricing works'],
    learned,
  };
}

function trySimpleMath(message: string): string | null {
  const cleaned = message
    .toLowerCase()
    .trim()
    .replace(/^(?:what is|whats|what's|calculate|compute|solve)\s+/i, '')
    .replace(/\^/g, '**')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[?.!\s]+$/g, '');

  if (!/\d/.test(cleaned) || !/[+\-*/%]/.test(cleaned)) return null;
  if (!/^[0-9+\-*/%().\s*]+$/.test(cleaned)) return null;
  try {
    const val = Function(`"use strict"; return (${cleaned});`)();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(6)));
    }
  } catch {
    return null;
  }
  return null;
}

async function lookupWikipedia(query: string): Promise<{ title: string; summary: string } | null> {
  const topic = query
    .trim()
    .replace(/[?!.]+$/g, '')
    .replace(
      /^(?:can you\s+|please\s+)?(?:tell me about|tell me|explain|define|what is the|what is a|what is an|what is|what are|whats|what's|who is the|who is|who was|who were|where is|when was|how does|how do|meaning of)\s+/i,
      ''
    )
    .trim();

  if (!topic || topic.length < 2) return null;

  try {
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&namespace=0&format=json&origin=*&search=${encodeURIComponent(topic)}`
    );
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const title = searchData?.[1]?.[0];
    if (!title) return null;

    const sumRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
    );
    if (!sumRes.ok) return null;
    const sumData = await sumRes.json();
    const extract = String(sumData?.extract || '').trim();
    if (!extract || sumData?.type === 'disambiguation') return null;

    const sentences = extract.split(/(?<=[.!?])\s+/).slice(0, 3).join(' ');
    return { title: sumData.title || title, summary: sentences };
  } catch {
    return null;
  }
}

export async function generateInHouseReplyAsync(
  message: string,
  history: AIHistoryItem[] = [],
  existingMemory?: LearnedProfile
): Promise<InHouseAIResponse> {
  const learned = learnFromMessage(message, existingMemory || loadLearnedProfile());
  saveLearnedProfile(learned);

  const mathAns = trySimpleMath(message);
  if (mathAns !== null) {
    return {
      reply: `That comes out to **${mathAns}**.\n(Got another one?)`,
      learned,
      followUps: ['What do you know about me?', 'What is quantum computing?', 'How pricing works'],
    };
  }

  if (/\b(what time|current time|what day|today's date|todays date|what date|what year)\b/i.test(message)) {
    const now = new Date();
    return {
      reply: `Right now it's **${now.toLocaleString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}**.\nPerfect time to build something great.`,
      learned,
      followUps: ['Website timelines & scope', 'Start a Project'],
    };
  }

  const syncResult = generateInHouseReply(message, history, learned);
  if (!syncResult.reply.includes('interesting question on')) {
    return syncResult;
  }

  const world = await lookupWikipedia(message);
  if (world) {
    return {
      reply: `**${world.title}**\n${world.summary}\n\n*Want to turn an idea around ${world.title} into a website, AI video, or brand? Just say the word.*`,
      learned,
      followUps: ['Give me ideas for my brand', 'Website timelines & scope', 'How pricing works'],
    };
  }

  return syncResult;
}
