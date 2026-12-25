import { useStudioMotion } from '../utils/motion'
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Monitor, Smartphone, Layers, ScrollText, X } from 'lucide-react';
import type { Project } from '../data/projects';

interface ProjectViewerProps {
  projects: Project[];
  selected: Project;
  close: () => void;
  discuss: (service: string) => void;
}

type ViewMode = 'split' | 'desktop' | 'mobile';

const serviceNames = { websites: 'Websites & Web Apps', videos: 'AI Videos', images: 'AI Images' };

const PALETTES: Record<string, string[]> = {
  yeahchutti: ['#0F172A', '#E85D04', '#F4F3EF'],
  'shri-krishna-high-school': ['#132A4A', '#D4AF6A', '#FAF8F5'],
  peblo: ['#2D1E6B', '#F97316', '#38BDF8'],
};

function formatHost(url?: string) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function ProjectViewer({ projects, selected, close, discuss }: ProjectViewerProps) {
  const swipe = useRef<{x: number; y: number} | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = useStudioMotion();
  const [current, setCurrent] = useState(selected);
  const [viewMode, setViewMode] = useState<ViewMode>(selected.phone ? 'split' : 'desktop');
  const [touring, setTouring] = useState(false);
  const websites = current.category === 'websites';
  const hasPhone = Boolean(websites && current.phone);
  const hasScroll = Boolean(websites && current.scroll);
  const activeMode: ViewMode = !hasPhone ? 'desktop' : viewMode;
  const index = projects.indexOf(current);
  const host = formatHost(current.liveUrl);
  const palette = PALETTES[current.id] ?? ['#D92638', '#D4AF6A', '#141318'];

  useEffect(() => {
    const viewer = dialog.current!;
    const previous = document.body.style.overflow;
    const trigger = document.activeElement;
    const source = trigger?.getBoundingClientRect();
    viewer.showModal();
    const box = viewer.getBoundingClientRect();
    const offsetX = source ? source.left + source.width / 2 - box.left - box.width / 2 : 0;
    const offsetY = source ? source.top + source.height / 2 - box.top - box.height / 2 : 0;
    const entrance = reduced ? null : viewer.animate([
      { opacity: 0, transform: `translate(${offsetX * .16}px,${offsetY * .16}px) scale(.9)`, clipPath: 'inset(10% 8% round 24px)' },
      { opacity: 1, transform: 'translate(0,0) scale(1)', clipPath: 'inset(0% 0% round 20px)' },
    ], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    document.body.style.overflow = 'hidden';
    return () => {
      entrance?.cancel();
      viewer.close();
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);

  const move = (by: number) => {
    const next = projects[(index + by + projects.length) % projects.length];
    setCurrent(next);
    setTouring(false);
    if (!next.phone && viewMode === 'mobile') setViewMode('desktop');
    dialog.current?.scrollTo(0, 0);
  };

  return createPortal(
    <dialog
      ref={dialog}
      className="studio-viewer"
      data-website={websites || undefined}
      aria-labelledby="studio-viewer-title"
      aria-describedby="studio-viewer-description"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}
      onKeyDown={event => {
        if (event.target instanceof HTMLVideoElement) return;
        if (event.key === 'ArrowRight') move(1);
        if (event.key === 'ArrowLeft') move(-1);
      }}
    >
      <div className="studio-viewer-inner">
        <div className="studio-viewer-header">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D92638] shrink-0" />
            <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[.12em] truncate">
              {websites ? 'Case Study' : 'Concept Study'} · {String(index + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </span>
            {host && (
              <span className="hidden md:inline-block font-mono text-[10px] text-white/45 tracking-wider">
                · {host}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {projects.length > 1 && <>
              <button type="button" aria-label="Previous project" title="Previous (Left arrow)" onClick={() => move(-1)}><ArrowLeft size={19} /></button>
              <button type="button" aria-label="Next project" title="Next (Right arrow)" onClick={() => move(1)}><ArrowRight size={19} /></button>
            </>}
            <button type="button" aria-label="Close project" title="Close (Esc)" onClick={close} autoFocus><X size={21} /></button>
          </div>
        </div>

        <div className="studio-viewer-content">
          {/* Animated Media Stage */}
          <div className="studio-viewer-media relative overflow-hidden p-3 sm:p-5"
            style={{ background: `radial-gradient(ellipse at 65% 25%, ${palette[0]}55, #08080a 78%)` }}
            onTouchStart={event => {
              const touch = event.touches[0];
              swipe.current = !current.video && event.touches.length === 1
                ? { x: touch.clientX, y: touch.clientY } : null;
            }}
            onTouchCancel={() => { swipe.current = null; }}
            onTouchEnd={event => {
              const start = swipe.current;
              swipe.current = null;
              const touch = event.changedTouches[0];
              if (!start || !touch || event.touches.length) return;
              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;
              if (Math.abs(dx) > 68 && Math.abs(dx) > 2 * Math.abs(dy)) move(dx > 0 ? -1 : 1);
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${current.id}-${activeMode}`}
                initial={reduced ? false : { opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: -10, scale: 0.985 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="w-full flex items-center justify-center"
              >
                {current.video ? (
                  <video
                    controls playsInline autoPlay={!reduced} muted
                    aria-label={current.name + ' — independent AI video concept'}
                    poster={current.thumbnail} src={current.video}
                    className="rounded-xl shadow-2xl"
                  />
                ) : activeMode === 'split' && current.phone ? (
                  <div className="relative w-full max-w-[640px] py-2 flex items-end justify-center">
                    <div className="w-[88%] rounded-xl overflow-hidden border border-white/15 bg-[#121216] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-[#17171c]">
                        <span className="w-2 h-2 rounded-full bg-white/30" />
                        <span className="w-2 h-2 rounded-full bg-white/20" />
                        <span className="w-2 h-2 rounded-full bg-white/20" />
                        {host && <span className="ml-2 font-mono text-[9px] text-white/45 truncate">{host}</span>}
                      </div>
                      <div className="aspect-[16/10] overflow-hidden bg-[#0b0b0e]">
                        <img
                          src={touring && current.scroll ? current.scroll : current.thumbnail}
                          alt={current.name + ' desktop website'}
                          className={`w-full block object-cover object-top transition-transform ease-in-out ${
                            touring && current.scroll ? 'duration-[5500ms] -translate-y-[48%]' : 'duration-700 h-full'
                          }`}
                        />
                      </div>
                    </div>
                    <div className="w-[24%] min-w-[82px] -ml-[12%] -mb-2 z-10 rounded-[16px] sm:rounded-[20px] p-1 sm:p-1.5 border border-white/25 bg-[#151519] shadow-[0_22px_50px_rgba(0,0,0,0.85)]">
                      <img
                        src={current.phone}
                        alt={current.name + ' mobile view'}
                        className="w-full h-auto block rounded-[12px] sm:rounded-[14px] object-cover"
                      />
                    </div>
                  </div>
                ) : (
                  <img
                    src={
                      activeMode === 'mobile' && current.phone
                        ? current.phone
                        : touring && current.scroll
                        ? current.scroll
                        : current.thumbnail
                    }
                    alt={current.alt || current.name + (activeMode === 'mobile' && current.phone ? ' mobile website' : ' desktop website')}
                    className="rounded-xl shadow-2xl"
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Case Study Narrative & Controls */}
          <div className="studio-viewer-details">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                aria-live="polite"
                aria-atomic="true"
              >
                <p className="font-mono text-[11px] text-[#D4AF6A] uppercase tracking-[0.18em] font-semibold">
                  {current.categoryLabel}
                </p>
                <h3 id="studio-viewer-title" aria-live="polite" className="mt-2.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
                  {current.name}
                </h3>

                {/* Craft Tags + Palette Specimens */}
                <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                  {(websites
                    ? ['Custom Code', 'Responsive Layout', 'Interactive UI']
                    : current.video
                    ? ['AI Direction', 'Motion Synthesis', 'Sound Design']
                    : ['Art Direction', 'AI Photography', 'Campaign Grade']
                  ).map(tag => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md border border-white/12 bg-white/[0.04] font-mono text-[10px] uppercase tracking-wider text-white/70"
                    >
                      {tag}
                    </span>
                  ))}
                  {websites && (
                    <span className="inline-flex items-center gap-1 ml-1 px-2 py-1 rounded-md border border-white/12 bg-white/[0.03]" title="Signature palette">
                      {palette.map(hex => (
                        <span key={hex} className="w-2.5 h-2.5 rounded-full border border-white/25" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                  )}
                </div>

                {websites ? (
                  <dl id="studio-viewer-description" className="mt-5 grid gap-4 border-t border-white/10 pt-4">
                    {[
                      ['Client Vision', current.vision],
                      ['Our Approach', current.approach],
                      ['Outcome & Build', current.description],
                    ].map(([title, text]) => text && (
                      <div key={title}>
                        <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D4AF6A]">{title}</dt>
                        <dd className="mt-1 text-sm leading-relaxed text-white/80">{text}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p id="studio-viewer-description" className="mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-white/75">
                    {current.description}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            {hasPhone && (
              <div className="flex flex-wrap items-center gap-1.5 mt-5" role="group" aria-label="Device presentation">
                {([
                  { id: 'split', label: 'Split', icon: Layers },
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                ] as const).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={activeMode === id}
                    onClick={() => { setTouring(false); setViewMode(id); }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border border-white/20 transition-colors aria-pressed:bg-white aria-pressed:text-black hover:border-white/40"
                  >
                    <Icon size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
                {hasScroll && activeMode !== 'mobile' && (
                  <button
                    type="button"
                    aria-pressed={touring}
                    onClick={() => setTouring(t => !t)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border border-white/20 transition-colors aria-pressed:bg-[#D4AF6A] aria-pressed:text-black aria-pressed:border-[#D4AF6A] hover:border-white/40"
                  >
                    <ScrollText size={13} aria-hidden="true" />
                    <span>{touring ? 'Stop Tour' : 'Scroll Tour'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              {websites && current.liveUrl && (
                <a
                  href={current.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex gap-1.5 items-center text-sm font-medium text-white underline underline-offset-4 decoration-white/35 hover:decoration-white transition-colors"
                >
                  Visit live site <ArrowUpRight size={15} />
                </a>
              )}
              <button
                type="button"
                className="inline-flex items-center text-xs sm:text-sm font-semibold gap-2 px-4 py-2 rounded-full bg-[#D92638] hover:bg-[#b81d2d] text-white transition-colors"
                onClick={() => { close(); discuss(serviceNames[current.category]); }}
              >
                Discuss a Similar Project <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
