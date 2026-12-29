import { useStudioMotion } from '../utils/motion'
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Monitor, Smartphone, Layers, ScrollText, X } from 'lucide-react';
import type { Project } from '../data/projects';
import { AdaptiveCloth } from './AdaptiveCloth';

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
  fragrance: ['#7B1427', '#E6B263', '#16080C'],
  eyewear: ['#E84E0F', '#FFAA52', '#170A05'],
  pizza: ['#B81D24', '#F4BE4A', '#170708'],
  running: ['#1846E8', '#FF783D', '#070B19'],
  coffee: ['#0CA8C4', '#8CE8F5', '#061519'],
  whale: ['#226BB0', '#F0885B', '#08121B'],
};

const STAGE_THEME: Record<string, { glow: string; deep: string }> = {
  yeahchutti: { glow: '#C2592B', deep: '#120B08' },
  'shri-krishna-high-school': { glow: '#1E407A', deep: '#070D1A' },
  peblo: { glow: '#4B2FA3', deep: '#0D081C' },
  fragrance: { glow: '#7B1427', deep: '#14060A' },
  eyewear: { glow: '#D9480F', deep: '#150904' },
  pizza: { glow: '#B81D24', deep: '#150607' },
  running: { glow: '#1846E8', deep: '#060A18' },
  coffee: { glow: '#0CA8C4', deep: '#051317' },
  whale: { glow: '#226BB0', deep: '#07111A' },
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
  const [draggingCloth, setDraggingCloth] = useState(false);
  const websites = current.category === 'websites';
  const conceptWebsite = websites && /^concept website\b/i.test(current.categoryLabel);
  const hasPhone = Boolean(websites && current.phone);
  const hasScroll = Boolean(websites && current.scroll);
  const activeMode: ViewMode = !hasPhone ? 'desktop' : viewMode;
  const index = projects.indexOf(current);
  const host = formatHost(current.liveUrl);
  const palette = PALETTES[current.id] ?? ['#D92638', '#D4AF6A', '#141318'];
  const stage = STAGE_THEME[current.id] ?? { glow: '#D92638', deep: '#100C10' };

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

  const [direction, setDirection] = useState(1);
  const move = (by: number) => {
    setDirection(Math.sign(by));
    const next = projects[(index + by + projects.length) % projects.length];
    setCurrent(next);
    setTouring(false);
    if (!next.phone && viewMode === 'mobile') setViewMode('desktop');
    dialog.current?.scrollTo(0, 0);
  };

  return createPortal(
    <dialog
      ref={dialog}
      className="studio-viewer transition-[border-color,box-shadow] duration-500"
      data-website={websites || undefined}
      style={{
        borderColor: `${palette[0]}55`,
        boxShadow: `0 28px 110px rgba(0, 0, 0, 0.88), 0 0 72px -18px ${palette[0]}55`,
      }}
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
        <div
          className="studio-viewer-header transition-colors duration-500"
          style={{ borderBottomColor: `${palette[0]}38` }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-500"
              style={{ backgroundColor: palette[1] }}
            />
            <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[.12em] truncate">
              {websites && !conceptWebsite ? 'Case Study' : 'Concept Study'} · {String(index + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </span>
            {host && (
              <span className="hidden md:inline-block font-mono text-[10px] text-white/75 tracking-wider">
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
          <div
            className={`studio-viewer-media relative overflow-hidden transition-[background] duration-500 ${current.category === 'images' ? 'p-1 sm:p-2' : 'p-3 sm:p-5'}`}
            style={{
              background: `radial-gradient(ellipse 80% 75% at 50% 42%, ${stage.glow}42 0%, ${stage.deep} 70%, #07070A 100%)`,
            }}
            onTouchStart={event => {
              if (draggingCloth || current.category === 'images') { swipe.current = null; return; }
              const touch = event.touches[0];
              swipe.current = !current.video && event.touches.length === 1
                ? { x: touch.clientX, y: touch.clientY } : null;
            }}
            onTouchCancel={() => { swipe.current = null; }}
            onTouchEnd={event => {
              if (draggingCloth || current.category === 'images') { swipe.current = null; return; }
              const start = swipe.current;
              swipe.current = null;
              const touch = event.changedTouches[0];
              if (!start || !touch || event.touches.length) return;
              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;
              if (Math.abs(dx) > 68 && Math.abs(dx) > 2 * Math.abs(dy)) move(dx > 0 ? -1 : 1);
            }}
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={`${current.id}-${activeMode}`}
                custom={direction}
                variants={{
                  arrive: (sign:number) => ({ x: sign * 42, scale: 1.06, clipPath: sign > 0 ? 'inset(0 0 0 96%)' : 'inset(0 96% 0 0)' }),
                  leave: (sign:number) => ({ x: -sign * 32, scale: .97, opacity: 0, transition:{duration:.18, ease:[.87,0,.13,1]} }),
                }}
                initial={reduced ? false : 'arrive'}
                animate={{ opacity: 1, x: 0, scale: 1, clipPath:'inset(0 0% 0 0%)' }}
                exit={reduced ? undefined : 'leave'}
                transition={{ duration: reduced ? 0 : .58, ease: [.87, 0, .13, 1] }}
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
                        {host && <span className="ml-2 font-mono text-[11px] text-white/85 truncate">{host}</span>}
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
                ) : current.category === 'images' ? (
                  <AdaptiveCloth
                    project={current}
                    index={Math.max(0, index)}
                    reduced={Boolean(reduced)}
                    aspect={1}
                    className="w-full h-[56dvh] sm:h-[68dvh] max-h-[76dvh]"
                    onDraggingChange={setDraggingCloth}
                  />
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
          <div
            className="studio-viewer-details transition-[background] duration-500"
            style={{
              background: `linear-gradient(165deg, ${stage.glow}1a 0%, #101014 45%, ${stage.deep} 100%)`,
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={reduced ? false : 'hidden'}
                animate="show"
                exit={reduced ? undefined : { opacity: 0, y: -8, transition: { duration: 0.16 } }}
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: reduced ? 0 : 0.045 } },
                }}
                aria-live="polite"
                aria-atomic="true"
              >
                <motion.p
                  variants={{
                    hidden: { opacity: 0, y: 10 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
                  }}
                  className="font-mono text-xs uppercase tracking-[0.16em] font-semibold transition-colors duration-500"
                  style={{ color: palette[1] }}
                >
                  {current.categoryLabel}
                </motion.p>
                <motion.h3
                  id="studio-viewer-title"
                  aria-live="polite"
                  variants={{
                    hidden: { clipPath: 'inset(0% 0% 100% 0%)', y: 18 },
                    show: { clipPath: 'inset(-8% 0% -12% 0%)', y: 0, transition: { duration: 0.56, ease: [0.16, 1, 0.3, 1] } },
                  }}
                  className="mt-2.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight"
                >
                  {current.name}
                </motion.h3>

                {/* Craft Tags + Palette Specimens */}
                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: 10 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
                  }}
                  className="mt-3.5 flex flex-wrap items-center gap-1.5"
                >
                  {(websites
                    ? ['Custom Code', 'Responsive Layout', 'Interactive UI']
                    : current.video
                    ? ['AI Direction', 'Motion Synthesis', 'Sound Design']
                    : ['Art Direction', 'AI Photography', 'Campaign Grade']
                  ).map(tag => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md border font-mono text-[11px] uppercase tracking-wider text-white/90 transition-colors duration-500"
                      style={{
                        borderColor: `${palette[0]}45`,
                        backgroundColor: `${palette[0]}18`,
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                  {(websites || current.category === 'images') && (
                    <span
                      className="inline-flex items-center gap-1 ml-1 px-2 py-1 rounded-md border bg-white/[0.03]"
                      style={{ borderColor: `${palette[0]}35` }}
                      title="Signature palette"
                    >
                      {palette.map(hex => (
                        <span key={hex} className="w-2.5 h-2.5 rounded-full border border-white/25" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                  )}
                </motion.div>

                {websites ? (
                  <dl id="studio-viewer-description" className="mt-5 grid gap-4 border-t border-white/10 pt-4">
                    {[
                      [conceptWebsite ? 'Concept Vision' : 'Client Vision', current.vision],
                      ['Our Approach', current.approach],
                      ['Outcome & Build', current.description],
                    ].map(([title, text]) => text && (
                      <motion.div
                        key={title}
                        variants={{
                          hidden: { opacity: 0, y: 12 },
                          show: { opacity: 1, y: 0, transition: { duration: 0.48, ease: [0.16, 1, 0.3, 1] } },
                        }}
                      >
                        <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[#D4AF6A]">{title}</dt>
                        <dd className="mt-1 text-sm leading-relaxed text-white/90">{text}</dd>
                      </motion.div>
                    ))}
                  </dl>
                ) : (
                  <motion.p
                    id="studio-viewer-description"
                    variants={{
                      hidden: { opacity: 0, y: 12 },
                      show: { opacity: 1, y: 0, transition: { duration: 0.48, ease: [0.16, 1, 0.3, 1] } },
                    }}
                    className="mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-white/88"
                  >
                    {current.description}
                  </motion.p>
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
