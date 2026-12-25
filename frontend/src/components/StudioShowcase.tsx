import { useStudioMotion } from '../utils/motion'
import React, { useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import { ArrowUpRight, Play } from 'lucide-react';
import type { usePortfolio, Project } from '../data/projects';
import { ProjectViewer } from './ProjectViewer';
import { KineticText } from './KineticText';
import { MagneticPull, LusionHoverSweep } from './NoomoMotion';
import { WebsitePreview, websiteColour } from './WebsitePreview';
import { CardOrnaments } from './CardDecor';
import { BentImageCarousel } from './BentImageCarousel';

interface StudioShowcaseProps {
  portfolio: ReturnType<typeof usePortfolio>;
  isDarkMode: boolean;
  onDiscussProject: (service?: string) => void;
}

const categories = [
  { id: 'websites', label: 'Client Websites', service: 'Websites & Web Apps' },
  { id: 'images', label: 'AI Images', service: 'AI Images' },
  { id: 'videos', label: 'AI Videos', service: 'AI Videos' },
] as const;

function ClientWebsites({
  items,
  isDarkMode,
  activeId,
  onHover,
  view,
}: {
  items: Project[];
  isDarkMode: boolean;
  activeId: string | null;
  onHover: (project: Project | null) => void;
  view: (project: Project) => void;
}) {
  const reduced = useStudioMotion();
  const [focusPreview, setFocusPreview] = useState<string | null>(null);

  return (
    <div onMouseLeave={() => onHover(null)}>
      {items.map((project, index) => {
        const isActive = activeId === project.id || focusPreview === project.id;
        return (
          <motion.article
            key={project.id}
            initial={reduced ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="group relative border-b border-black/15 dark:border-white/15"
          >
            {/* Sweeping Laser Underline */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 h-[1.5px] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isDarkMode
                  ? 'bg-gradient-to-r from-[#D92638] via-[#D4AF6A] to-transparent'
                  : 'bg-gradient-to-r from-[#7B1427] via-[#9A7B3E] to-transparent'
              } ${isActive ? 'w-full opacity-100' : 'w-0 opacity-0'}`}
            />

            <h3>
              <button
                type="button"
                className="work-toggle"
                data-card-sound="true"
                aria-haspopup="dialog"
                data-preview={focusPreview === project.id || undefined}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') onHover(project);
                }}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible')) setFocusPreview(project.id);
                }}
                onBlur={() => setFocusPreview(null)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setFocusPreview(null);
                    onHover(null);
                  }
                }}
                onClick={() => {
                  setFocusPreview(null);
                  onHover(null);
                  view(project);
                }}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono text-xs sm:text-sm font-semibold transition-colors duration-300 ${
                    isActive
                      ? isDarkMode
                        ? 'text-[#D4AF6A]'
                        : 'text-[#7B1427]'
                      : isDarkMode
                      ? 'text-white/40'
                      : 'text-ink-400'
                  }`}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>

                <span className="flex items-center overflow-hidden min-w-0">
                  <span
                    aria-hidden="true"
                    className={`inline-block font-mono font-bold text-xl sm:text-3xl transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive
                        ? 'w-6 sm:w-8 opacity-100 translate-x-0 mr-2'
                        : 'w-0 opacity-0 -translate-x-4 mr-0'
                    } ${isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'}`}
                  >
                    →
                  </span>
                  <span
                    className={`text-xl sm:text-3xl lg:text-4xl font-display tracking-tight font-medium leading-tight lg:truncate transition-colors duration-300 ${
                      isActive
                        ? isDarkMode
                          ? 'text-white'
                          : 'text-[#7B1427]'
                        : isDarkMode
                        ? 'text-white/85'
                        : 'text-ink-900'
                    }`}
                  >
                    {project.name}
                  </span>
                </span>

                <span className="work-site-slot">
                  <span
                    className={`work-site-category text-xs sm:text-sm font-mono tracking-wider uppercase transition-all duration-300 ${
                      isActive
                        ? isDarkMode
                          ? 'text-[#D4AF6A] -translate-x-1 opacity-100'
                          : 'text-[#7B1427] -translate-x-1 opacity-100'
                        : ''
                    }`}
                  >
                    {project.categoryLabel}
                  </span>
                  <span className="studio-scene work-site-peek" style={websiteColour(project)} aria-hidden="true">
                    <WebsitePreview project={project} />
                  </span>
                </span>

                <span
                  className={`work-open transition-all duration-300 ${
                    isActive
                      ? isDarkMode
                        ? '!bg-white !text-black !border-white scale-110'
                        : '!bg-[#111111] !text-white !border-[#111111] scale-110'
                      : ''
                  }`}
                >
                  <ArrowUpRight
                    size={18}
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </span>
              </button>
            </h3>
          </motion.article>
        );
      })}
    </div>
  );
}

const VideoConceptCard: React.FC<{
  project: Project;
  index: number;
  isDarkMode: boolean;
  onEnlarge: (project: Project) => void;
}> = ({ project, index, isDarkMode, onEnlarge }) => {
  const reduced = useStudioMotion();
  const cardRef = useRef<HTMLButtonElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { damping: 22, stiffness: 220, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [6, -6]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), springConfig);
  const scale = useSpring(isHovered && !reduced ? 1.025 : 1, springConfig);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!cardRef.current || reduced || e.pointerType !== 'mouse') return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    mouseX.set(px / rect.width - 0.5);
    mouseY.set(py / rect.height - 0.5);
    cardRef.current.style.setProperty('--mx', `${px}px`);
    cardRef.current.style.setProperty('--my', `${py}px`);
  };

  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, y: 28, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
      className="group min-w-0"
      style={{ perspective: 1000 }}
    >
      <motion.button
        ref={cardRef}
        type="button"
        style={{ rotateX, rotateY, scale, transformStyle: 'preserve-3d' }}
        className="work-concept awwwards-glare awwwards-border-glow relative border border-black/10 dark:border-white/15 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)]"
        data-card-sound="true"
        aria-haspopup="dialog"
        aria-label={'Play ' + project.name + ' concept project'}
        onPointerMove={handleMove}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setIsHovered(true); }}
        onPointerLeave={() => {
          setIsHovered(false);
          mouseX.set(0);
          mouseY.set(0);
        }}
        onClick={() => onEnlarge(project)}
      >
        <img
          className="aspect-[9/16] max-h-[65svh] transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
          decoding="async"
          src={project.thumbnail}
          alt={project.alt || project.name}
        />

        <div className="pointer-events-none absolute inset-0 z-10">
          <CardOrnaments isDarkMode={true} isHovered={isHovered} accent="gold" />
        </div>

        <span aria-hidden="true" className="z-20">
          <Play fill="currentColor" size={21} />
        </span>
      </motion.button>

      <p className="work-label mt-5">Concept Project · {project.categoryLabel}</p>
      <div className="mt-1 flex items-center overflow-hidden">
        <span
          aria-hidden="true"
          className={`inline-block font-mono font-bold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isHovered ? 'w-5 opacity-100 translate-x-0 mr-1.5' : 'w-0 opacity-0 -translate-x-3 mr-0'
          } ${isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'}`}
        >
          →
        </span>
        <h3 className="text-xl sm:text-2xl font-medium tracking-tight transition-colors duration-300 group-hover:text-burgundy dark:group-hover:text-[#D4AF6A]">
          {project.name}
        </h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed opacity-75 max-w-prose">{project.description}</p>
    </motion.article>
  );
};

function VideoConcepts({
  items,
  isDarkMode,
  enlarge,
}: {
  items: Project[];
  isDarkMode: boolean;
  enlarge: (project: Project) => void;
}) {
  return (
    <>
      <p className="text-sm sm:text-base leading-relaxed mb-7 opacity-80">
        Curated motion and commercial studies crafted by our studio.
      </p>
      <div className="grid sm:grid-cols-2 gap-8">
        {items.map((project, idx) => (
          <VideoConceptCard
            key={project.id}
            project={project}
            index={idx}
            isDarkMode={isDarkMode}
            onEnlarge={enlarge}
          />
        ))}
      </div>
    </>
  );
}

export function StudioShowcase({ isDarkMode, onDiscussProject, portfolio }: StudioShowcaseProps) {
  const section = useRef<HTMLElement>(null);
  const reduced = !!useStudioMotion();
  const { projects, loading, failed, retry } = portfolio;
  const [viewing, setViewing] = useState<Project | null>(null);
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);
  const [selection, setSelection] = useState<Project['category']>('websites');
  const filters = categories.filter((option) => projects.some((item) => item.category === option.id));
  const active = filters.find((option) => option.id === selection) ?? filters[0];
  const items = projects.filter((item) => item.category === active?.id);

  // Scroll-scrubbed kinetic studio typography band
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });
  const marqueeX = useTransform(smoothScroll, [0, 1], ['4%', '-20%']);

  // Floating cursor-following Preview Portal with 3D velocity tilt physics
  const pointerX = useMotionValue(-360);
  const pointerY = useMotionValue(-360);
  const portalX = useSpring(pointerX, { stiffness: 180, damping: 24, mass: 0.5 });
  const portalY = useSpring(pointerY, { stiffness: 180, damping: 24, mass: 0.5 });
  const velX = useVelocity(portalX);
  const velY = useVelocity(portalY);
  const portalRotateY = useSpring(useTransform(velX, [-900, 900], [-14, 14]), { stiffness: 160, damping: 22 });
  const portalRotateX = useSpring(useTransform(velY, [-900, 900], [12, -12]), { stiffness: 160, damping: 22 });
  const portalSkewZ = useSpring(useTransform(velX, [-900, 900], [-4, 4]), { stiffness: 160, damping: 22 });

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduced || window.innerWidth < 1024) return;
    const right = e.clientX + 28;
    pointerX.set(right + 356 <= window.innerWidth ? right : e.clientX - 368);
    pointerY.set(Math.max(84, Math.min(window.innerHeight - 232, e.clientY - 106)));
  };

  const isImagesView = active?.id === 'images';

  return (
    <section
      ref={section}
      id="work"
      aria-labelledby="work-heading"
      onMouseMove={handlePointerMove}
      className={
        (isImagesView
          ? `py-10 sm:py-12 transition-colors duration-500 ${isDarkMode ? 'bg-[#0B0B0D] text-white' : 'bg-white text-neutral-900'}`
          : 'py-16 sm:py-24 ') +
        'relative overflow-hidden ' +
        (isDarkMode ? 'text-white' : 'text-ink-900')
      }
    >
      {!isImagesView && (
        <div aria-hidden="true" className="pointer-events-none select-none mb-6 sm:mb-10 overflow-hidden">
          <motion.div style={{ x: reduced ? 0 : marqueeX }} className="whitespace-nowrap">
            <span className="text-[48px] sm:text-[78px] lg:text-[104px] font-serif-italic font-bold tracking-tight leading-[1.28] opacity-[.055]">
              The Fabri · Custom Websites · AI Images · AI Videos · Brand Design · The Fabri · Custom Websites ·
            </span>
          </motion.div>
        </div>
      )}

      {isImagesView && active ? (
        /* AI Images Showcase Mode: single-screen centered typography + curved drag marquee */
        <div id="work-selection" className="flex flex-col justify-center">
          <div className="text-center px-4 sm:px-6 pb-1">
            <div className="work-filters justify-center !mb-3 sm:!mb-4" role="group" aria-label="Filter portfolio">
              {filters.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={option.id === active.id}
                  aria-controls="work-selection"
                  onClick={() => {
                    setHoveredProject(null);
                    setSelection(option.id);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <h2
              id="work-heading"
              className="text-3xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.05] max-w-3xl mx-auto"
            >
              Our Work{' '}
              {reduced ? (
                <em className="font-serif-italic text-burgundy dark:text-brand-red">Speaks.</em>
              ) : (
                <KineticText text="Speaks." className="font-serif-italic font-bold text-burgundy dark:text-brand-red" />
              )}
            </h2>

            <p className={`mt-2 sm:mt-3 text-sm sm:text-base max-w-xl mx-auto leading-relaxed ${isDarkMode ? 'text-white/75' : 'text-neutral-700'}`}>
              Visual and campaign imagery crafted for modern brands.
            </p>
          </div>

          <BentImageCarousel
            items={items}
            isDarkMode={isDarkMode}
            reduced={reduced}
            onSelect={setViewing}
          />
        </div>
      ) : (
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 md:px-12">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-5 md:gap-8 mb-8"
          >
            <div className="max-w-2xl">
              <h2
                id="work-heading"
                className="text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.08] mb-4"
              >
                Our Work{' '}
                {reduced ? (
                  <em className="font-serif-italic text-burgundy dark:text-brand-red">Speaks.</em>
                ) : (
                  <KineticText text="Speaks." className="font-serif-italic font-bold text-burgundy dark:text-brand-red" />
                )}
              </h2>
              <p className="text-base sm:text-lg leading-relaxed text-ink-600 dark:text-white/75">
                Client websites alongside our original visual and motion studies.
              </p>
            </div>
            <MagneticPull strength={0.22} className="shrink-0">
              <LusionHoverSweep>
                <button
                  type="button"
                  onClick={() => onDiscussProject(active?.service)}
                  className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
                >
                  Discuss a Similar Project <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </LusionHoverSweep>
            </MagneticPull>
          </motion.div>

          {!active && (
            <div className="border-t border-black/15 dark:border-white/15 py-6">
              <p role="status">
                {loading
                  ? 'Loading projects…'
                  : failed
                  ? 'We couldn’t load our work. Please try again.'
                  : 'No projects are on display at the moment.'}
              </p>
              {failed && (
                <button type="button" className="mt-3 rounded-full border border-current px-5 py-3" onClick={retry}>
                  Try Again
                </button>
              )}
            </div>
          )}

          {active && (
            <>
              <div className="work-filters" role="group" aria-label="Filter portfolio">
                {filters.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={option.id === active.id}
                    aria-controls="work-selection"
                    onClick={() => {
                      setHoveredProject(null);
                      setSelection(option.id);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  id="work-selection"
                  initial={reduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="border-t border-black/15 dark:border-white/15"
                >
                  {active.id === 'websites' ? (
                    <ClientWebsites
                      items={items}
                      isDarkMode={isDarkMode}
                      activeId={hoveredProject?.id ?? null}
                      onHover={setHoveredProject}
                      view={setViewing}
                    />
                  ) : (
                    <div className="pt-7">
                      <VideoConcepts items={items} isDarkMode={isDarkMode} enlarge={setViewing} />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
      )}

      {viewing && (
        <ProjectViewer
          projects={items}
          selected={viewing}
          close={() => setViewing(null)}
          discuss={onDiscussProject}
        />
      )}

      {/* Desktop Floating Cursor-Following Preview Portal with 3D Velocity Tilt Physics */}
      <AnimatePresence>
        {hoveredProject && !reduced && (
          <motion.div
            key={hoveredProject.id}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.85, rotate: 2 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{
              ...websiteColour(hoveredProject),
              x: portalX,
              y: portalY,
              rotateX: portalRotateX,
              rotateY: portalRotateY,
              rotateZ: portalSkewZ,
              transformPerspective: 900,
            }}
            className="studio-scene hidden lg:flex fixed top-0 left-0 z-40 pointer-events-none w-[340px] aspect-[16/10] rounded-2xl overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.5)] border border-white/25 flex-col justify-center p-4"
          >
            <WebsitePreview project={hoveredProject} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white">
              <span className="text-[11px] font-mono uppercase tracking-wider text-white/85">
                {hoveredProject.categoryLabel}
              </span>
              <span className="text-[11px] font-mono text-[#D4AF6A]">View Case →</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
