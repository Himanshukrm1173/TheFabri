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
let request: Promise<Project[]> | undefined;
function loadPortfolio() {
  if (!request) {
    request = fetch('/api/portfolio', { signal: AbortSignal.timeout(6000), cache: 'no-store' })
      .then(async response => {
        if (response.status === 404 || (response.ok && response.headers.get('content-type')?.includes('text/html'))) {
          return seed as Project[];
        }
        if (!response.ok) throw new Error('Portfolio unavailable');
        const payload = await response.json();
        if (!payload.success || !Array.isArray(payload.data)) throw new Error('Invalid portfolio');
        return payload.data as Project[];
      })
      .finally(() => { request = undefined; });
  }
  return request;
}

export function usePortfolio() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    if (status !== 'loading') return;
    let mounted = true;
    loadPortfolio().then(items => {
      if (!mounted) return;
      setProjects(items);
      setStatus('ready');
    }).catch(() => { if (mounted) setStatus('failed'); });
    return () => { mounted = false; };
  }, [status]);
  return { projects, loading: status === 'loading', failed: status === 'failed', retry: () => setStatus('loading') };
}
