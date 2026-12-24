import { Router } from 'express';
import { readFileSync } from 'node:fs';

const replies = JSON.parse(readFileSync(new URL('../studio-replies.json', import.meta.url), 'utf8'));
const delivery = JSON.parse(readFileSync(new URL('../delivery.json', import.meta.url), 'utf8'));

export const chatRouter = Router();

const STUDIO_SYSTEM_PROMPT = `You are The Fabri Assistant, an AI assistant for The Fabri (a studio offering websites and web apps, AI images, AI videos, UI/UX and app design, brand identity and business automation).
Keep replies concise (2-4 sentences), refined, and clear. Typical delivery estimates are ${delivery.aiVideo.toLowerCase()} for AI videos, ${delivery.simpleWebsite} for simple websites and ${delivery.customWebsite} for custom websites. ${replies.complex} ${replies.pricing} ${replies.contact} Discuss WhatsApp automation only if specifically requested. The portfolio only lists +2 Shri Krishna High School, Chewara and Peblo. Do not give client counts or invent results, awards, prices, or guarantees.`;

const TOPIC_RULES = [
  {
    keywords: ['portfolio', 'past projects', 'your work', 'your clients', 'how many clients', 'customers do you have', 'client count', 'case studies', 'websites you built'],
    weight: 3.5,
    reply: 'Visit the websites we built for +2 Shri Krishna High School, Chewara and Peblo in the Our Work Speaks section.',
    followUps: ['Website timelines & scope', 'Start a Project'],
  },
  {
    keywords: ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening'],
    weight: 1,
    reply:
      'Welcome to The Fabri. Ask us about websites, AI images, AI videos, design, business automation or personalised gifts.',
    followUps: ['Which service fits my brand?', 'Website timelines & scope', 'How pricing works', 'Start a Project'],
  },
  {
    keywords: ['how much', 'price', 'pricing', 'cost', 'rate', 'rates', 'budget', 'fee', 'quote', 'estimate', 'package', 'plan'],
    weight: 3,
    reply:
      replies.pricing,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['What deliverables are included?', 'How fast can you deliver?', 'Business Automation'],
  },
  {
    keywords: ['website', 'web', 'site', 'landing', 'react', 'typescript', '3d', 'webgl', 'interactive', 'flagship'],
    weight: 2,
    reply:
      `We build websites and web apps. Typical delivery is ${delivery.simpleWebsite.toLowerCase()} for simple websites and ${delivery.customWebsite} for custom websites. ${replies.complex}`,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Business Automation', 'What tech stack do you use?', 'How does your 4-phase process work?'],
  },
  {
    keywords: ['ai image', 'image generation', 'product photography'],
    weight: 4,
    reply: replies.images,
    action: { label: 'Make Inquiry', serviceName: 'AI Images' },
    followUps: ['AI video turnaround', 'How pricing works'],
  },
  {
    keywords: ['video', 'film', 'commercial', 'reel', 'motion', 'promo', 'teaser', 'animation'],
    weight: 2,
    reply:
      `${replies.video} Typical delivery is ${delivery.aiVideo.toLowerCase()}.`,
    action: { label: 'Make Inquiry', serviceName: 'AI Videos' },
    followUps: ['Can you pair an AI video with a website?', 'Start a Project'],
  },
  {
    keywords: ['ui', 'ux', 'design', 'figma', 'prototype', 'dashboard', 'portal', 'wireframe', 'interface'],
    weight: 2,
    reply:
      replies.design,
    action: { label: 'Make Inquiry', serviceName: 'UI/UX & App Design' },
    followUps: ['Do you also build the frontend code?', 'Request a Quote'],
  },
  {
    keywords: ['logo', 'brand', 'identity', 'monogram', 'typography', 'packaging', 'guidelines', 'rebrand'],
    weight: 2,
    reply:
      replies.identity,
    action: { label: 'Make Inquiry', serviceName: 'Logo & Brand Identity' },
    followUps: ['Can you build our website after branding?', 'Start a Project'],
  },
  {
    keywords: ['automation', 'automate', 'booking', 'reminders', 'leads', 'enquiries'],
    weight: 2,
    reply:
      replies.automation,
    action: { label: 'Make Inquiry', serviceName: 'Business Automation' },
    followUps: ['Website timelines & scope', 'Request a Quote'],
  },
  {
    keywords: ['process', 'workflow', 'milestone', 'phase', 'phases', 'revision', 'scope drift'],
    weight: 2,
    reply:
      'Every project runs through 4 disciplined phases: Discover, Design, Develop, and Deliver. You review and approve the work at each milestone.',
    followUps: ['Website timelines & scope', 'Start a Project'],
  },
  {
    id: 'timeline',
    keywords: ['timeline', 'turnaround', 'delivery time', 'how long', 'fast', 'days', 'weeks', 'deadline', 'urgent'],
    weight: 2,
    reply:
      `Typical delivery\n• AI video: ${delivery.aiVideo}\n• Simple website: ${delivery.simpleWebsite}\n• Custom website: ${delivery.customWebsite}\n${replies.complex}`,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['How does your 4-phase process work?', 'Start a Project'],
  },
  {
    keywords: ['start', 'hire', 'book', 'contact', 'talk', 'call', 'commission', 'enquiry', 'inquiry'],
    weight: 2,
    reply:
      replies.contact,
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Website timelines & scope', 'AI video turnaround'],
  },
];

function generateInHouseReply(message, history = []) {
  const clean = String(message || '').trim();
  const lower = clean.toLowerCase();
  // Keep explicit service and timing questions separate from earlier topics.
  const isFollowUp =
    !/\b(pricing|prices?|costs?|quotes?|how much|portfolio|clients|customers|your work|websites?|sites?|videos?|timelines?|turnaround|delivery time|how long|how fast)\b/i.test(lower) &&
    clean.split(/\s+/).length <= 5 &&
    /\b(more|details|explain|why|how|yes|sure|ok|that|this|it|compare|difference)\b/i.test(lower);

  const combinedText =
    isFollowUp && Array.isArray(history) && history.length > 0
      ? `${lower} ${history
          .slice(-2)
          .map((h) => String(h.text || '').toLowerCase())
          .join(' ')}`
      : lower;

  let bestRule = null;
  let bestScore = 0;

  // A combined timing question needs both estimates, even if a service matches more keywords.
  const combinedTimeline =
    /\b(websites?|sites?)\b/.test(lower) && /\b(videos?|films?)\b/.test(lower) &&
    /\b(how long|how fast|timelines?|turnaround|delivery|days?|weeks?|take)\b/.test(lower);

  for (const rule of TOPIC_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (combinedText.includes(kw)) {
        score += (kw.includes(' ') ? 2.5 : 1.2) * (rule.weight || 1);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (combinedTimeline) {
    bestRule = TOPIC_RULES.find(rule => rule.id === 'timeline') ?? null;
  }

  if (bestRule && (combinedTimeline || bestScore > 0)) {
    return {
      reply: bestRule.reply,
      action: bestRule.action || null,
      followUps: bestRule.followUps,
    };
  }

  return {
    reply:
      'At The Fabri, we tailor our engineering, 3D motion, and brand architecture around your exact goals. Share a quick line about what you are building or your target launch date, and I can map out the ideal scope and turnaround.',
    action: { label: 'Make Inquiry', serviceName: 'Websites & Web Apps' },
    followUps: ['Website timelines & scope', 'AI video turnaround', 'How pricing works'],
  };
}

// POST /api/chat - Forward to In-House Python AI Server (port 8000), fallback to local engine
chatRouter.post('/', async (req, res) => {
  const { message, history = [] } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message content is required.' });
  }

  const pythonAiUrl = process.env.PYTHON_AI_URL || 'http://127.0.0.1:8050/api/chat';
  try {
    const pyRes = await fetch(pythonAiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });
    if (pyRes.ok) {
      const pyData = await pyRes.json();
      return res.json(pyData);
    }
  } catch {
    // Fall through to local fallback if Python server is offline
  }

  const inhouseUrl = process.env.INHOUSE_AI_URL;
  if (inhouseUrl) {
    try {
      const llmRes = await fetch(inhouseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.INHOUSE_AI_MODEL || 'llama3.1',
          stream: false,
          messages: [
            { role: 'system', content: STUDIO_SYSTEM_PROMPT },
            ...history.slice(-6).map((h) => ({
              role: h.sender === 'user' ? 'user' : 'assistant',
              content: h.text,
            })),
            { role: 'user', content: message },
          ],
        }),
      });
      if (llmRes.ok) {
        const llmData = await llmRes.json();
        const llmText = llmData?.message?.content || llmData?.reply;
        if (llmText) {
          const fallbackMeta = generateInHouseReply(message, history);
          return res.json({
            success: true,
            reply: llmText,
            action: fallbackMeta.action,
            followUps: fallbackMeta.followUps,
            source: 'inhouse-llm',
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch {
      // Fall through to deterministic in-house studio engine
    }
  }

  const result = generateInHouseReply(message, history);
  res.json({
    success: true,
    ...result,
    source: 'inhouse-studio-engine',
    timestamp: new Date().toISOString(),
  });
});
