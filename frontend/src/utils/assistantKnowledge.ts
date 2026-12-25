import { useEffect, useRef, useState } from 'react';
import type { Knowledge } from '../../../backend/src/studioGuide.js';
import type { Message } from './inHouseAI';

// Only public business facts are fetched. No conversation is sent here.
let pending: Promise<Knowledge | undefined> | undefined;
function publishedAnswers() {
  if (!pending) pending = fetch('/api/chat/knowledge', {
    credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
  }).then(async response => {
    if (!response.ok) return;
    const result = await response.json();
    if (result.enabled && result.entries?.greeting?.answers?.[0]) return result.entries as Knowledge;
  }).catch(() => undefined).finally(() => { pending = undefined; });
  return pending;
}

export function useKnowledge(active = true) {
  const [entries,setEntries] = useState<Knowledge>();
  useEffect(() => {
    if (!active) return;
    let current = true;
    const refresh = () => {
      publishedAnswers().then(data => { if (current && data) setEntries(data); });
    };
    refresh();
    window.addEventListener('focus',refresh);
    return () => { current = false; window.removeEventListener('focus',refresh); };
  },[active]);
  return entries;
}

const key = 'fabri.review.erase.v1';
const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)),
  byte => byte.toString(16).padStart(2,'0')).join('');
function previousToken() {
  try { return sessionStorage.getItem(key) || ''; } catch { return ''; }
}
async function postReview(path: string, body: object) {
  try {
    const response = await fetch('/api/chat/review' + path, {
      method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(10000), keepalive: true,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    return response.status === 204;
  } catch { return false; }
}

// A tab keeps an erase capability, never a readable server identifier or a
// persistent consent setting. Consent is checked at both send and reply time.
export function useChatReview() {
  const [token,setToken] = useState(previousToken);
  const [sharing,setSharing] = useState(false);
  const [clearing,setClearing] = useState(false);
  const [notice,setNotice] = useState('');
  const active = useRef('');
  const toggle = (value: boolean) => {
    const next = value ? token || randomHex(32) : '';
    active.current = next;
    setSharing(value);
    setNotice('');
    if (next) {
      setToken(next);
      try { sessionStorage.setItem(key,next); } catch { /* Retain in memory until the page closes. */ }
    }
  };
  const share = async (permission: string, question: string, reply: Message) => {
    if (!permission || permission !== active.current) return;
    const ok = await postReview('',{
      consent: 1, id: randomHex(16), token: permission, question, answer: reply.text,
      service: reply.service, lang: reply.lang, needsReview: reply.needsReview,
    });
    if (!ok && active.current === permission) {
      toggle(false);
      setNotice('Sharing paused. We couldn’t confirm the last message was saved.');
    }
  };
  const forget = async () => {
    toggle(false);
    if (!token || clearing) return;
    setClearing(true);
    const ok = await postReview('/forget',{token});
    setClearing(false);
    if (!ok) {
      setNotice('Couldn’t delete the shared copy. Please retry while this tab is open.');
      return;
    }
    setToken('');
    try { sessionStorage.removeItem(key); } catch { /* Already cleared remotely. */ }
    setNotice('Shared copy deleted.');
  };
  return { active, sharing, clearing, notice, toggle, share, forget, canErase: !!token };
}
