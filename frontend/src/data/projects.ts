import { useEffect, useState } from 'react';
import seed from '../../../backend/src/portfolio.json';

export interface Project {
  id: string;
  name: string;
  category: 'websites' | 'images' | 'videos';
  categoryLabel: string;
  description: string;
  thumbnail: string;
  featured: boolean;
  liveUrl?: string;
  phone?: string;
  scroll?: string;
  vision?: string;
  approach?: string;
  video?: string;
  alt?: string;
}

// Both sections share the same request, including under React StrictMode.
// An empty published catalogue is valid. Only fall back to the bundled
// selection on a static host with no API. A database error must never
// silently republish items that the studio has withdrawn.
const CACHE_KEY = 'fabri-portfolio-cache-v1';

function readCachedPortfolio(): Project[] {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Project[]) : [];
  } catch {
    return [];
  }
}

let cachedMemory: Project[] | null = null;
let request: Promise<Project[]> | undefined;
function loadPortfolio(force = false) {
  if (!force && cachedMemory) return Promise.resolve(cachedMemory);
  if (!force && !request) {
    request = fetch('/api/portfolio', { signal: AbortSignal.timeout(15000), cache: 'no-cache' })
      .then(async response => {
        if (response.status === 404 || (response.ok && response.headers.get('content-type')?.includes('text/html'))) {
          cachedMemory = seed as Project[];
          return cachedMemory;
        }
        if (!response.ok) throw new Error('Portfolio unavailable');
        const payload = await response.json();
        if (!payload.success || !Array.isArray(payload.data)) throw new Error('Invalid portfolio');
        cachedMemory = payload.data as Project[];
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload.data)); } catch {}
        return cachedMemory;
      })
      .finally(() => { request = undefined; });
  } else if (force) {
    cachedMemory = null;
    request = undefined;
    return loadPortfolio(false);
  }
  return request!;
}

if (typeof window !== 'undefined' && (location.pathname === '/' || location.pathname === '/index.html')) {
  void loadPortfolio().catch(() => {});
}

export function usePortfolio() {
  const [initial] = useState<Project[]>(() => cachedMemory ?? readCachedPortfolio());
  const [projects, setProjects] = useState<Project[]>(initial);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(initial.length ? 'ready' : 'loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let mounted = true;
    loadPortfolio(attempt > 0).then(items => {
      if (!mounted) return;
      setProjects(items);
      setStatus('ready');
    }).catch(() => {
      if (mounted && initial.length === 0) setStatus('failed');
    });
    return () => { mounted = false; };
  }, [attempt, initial.length]);
  return {
    projects,
    loading: status === 'loading',
    failed: status === 'failed',
    retry: () => { setStatus('loading'); setAttempt(n => n + 1); },
  };
}
