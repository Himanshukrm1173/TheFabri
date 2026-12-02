import React, { useEffect, useState } from 'react';
import { listLocalPortfolio, portfolioLocalEnabled, subscribeLocalPortfolio, type LocalPortfolioEntry } from '../data/localPortfolio';

type PublishedWork = LocalPortfolioEntry & { playback?: string; poster?: string };

export function LocalPortfolioGallery() {
  const [entries, setEntries] = useState<PublishedWork[]>([]);
  useEffect(() => {
    if (!portfolioLocalEnabled()) return;
    let active = true;
    let revision = 0;
    let objectUrls: string[] = [];
    const load = async () => {
      const id = ++revision;
      let published: LocalPortfolioEntry[];
      try { published = await listLocalPortfolio({ publishedOnly: true }); }
      catch { return; }
      if (!active || id !== revision) return;
      objectUrls.forEach(URL.revokeObjectURL);
      objectUrls = [];
      setEntries(published.map(entry => {
        const playback = entry.kind === 'video' && entry.media ? URL.createObjectURL(entry.media) : undefined;
        if (playback) objectUrls.push(playback);
        const poster = entry.thumbnail ? URL.createObjectURL(entry.thumbnail) : undefined;
        if (poster) objectUrls.push(poster);
        return { ...entry, playback, poster };
      }));
    };
    const unsubscribe = subscribeLocalPortfolio(() => { void load(); });
    void load();
    return () => { active = false; unsubscribe(); objectUrls.forEach(URL.revokeObjectURL); };
  }, []);

  if (!entries.length) return null;
  return <div className="mt-12" aria-label="Added work">
    <h3 className="mb-5 text-2xl font-medium">More work</h3>
    <div className="grid gap-6 md:grid-cols-2">
      {entries.map(entry => <article className="apple-glass space-y-4 rounded-3xl p-6" key={entry.id}>
        <p className="font-mono text-xs uppercase tracking-wider text-fabri-accent">{entry.credit === 'client-work' ? 'Client Work' : 'Studio Concept'} / {entry.kind === 'video' ? 'AI Video' : entry.kind === 'website' ? 'Website' : 'Website Redesign'}</p>
        {entry.poster && !entry.playback && <img src={entry.poster} alt="" loading="lazy" className="w-full rounded-xl" />}
        <h4 className="text-2xl font-medium">{entry.title}</h4>
        <p>{entry.summary}</p>
        {entry.playback
          ? <video controls playsInline preload="metadata" className="w-full rounded-xl" src={entry.playback} poster={entry.poster} aria-label={entry.title} />
          : entry.url && <a href={entry.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-current px-4">{entry.kind === 'video' ? 'Watch Video' : 'Visit Live Website'}</a>}
      </article>)}
    </div>
  </div>;
}
