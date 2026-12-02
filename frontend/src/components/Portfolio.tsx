import { LocalPortfolioGallery } from './LocalPortfolioGallery';
import { workLinks } from '../data/contactSettings';
import React, { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useScroll, useInView } from 'framer-motion';
import { projectsData } from '../data/projects';
import { Project, ProjectCategory } from '../types';
import { ArrowUpRight } from 'lucide-react';
import { LusionText } from './LusionText';
import './fabri-motion-pass.css';

function WorkStudy({ index, features }: { index: number; features: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: .55 });
  return (
    <div ref={ref} className={`fabri-work-study fabri-work-study-${index + 1} fm-work-study`}
      data-revealed={inView} aria-hidden="true">
      <div className="fabri-work-window">
        <span /><span /><span />
        <div className="fm-work-features">
          {features.map((feature, i) => <i key={feature} className={i === 2 ? 'fm-work-action' : undefined}>{feature}</i>)}
        </div>
      </div>
    </div>
  );
}

interface PortfolioProps {
  isDarkMode: boolean;
  onOpenProjectModal: (projectId: string) => void;
  onOpenVideoModal?: (videoSrc: string, title: string) => void;
}

interface LusionPortfolioCardProps {
  project: Project;
  index: number;
  isDarkMode: boolean;
  onOpenModal: (id: string) => void;
}

/**
 * Lusion Signature Matrix Scramble Cipher Hook
 * Replicates Lusion's letter scramble on card entry:
 * Characters rapidly cycle through ASCII glyphs before locking into the real title/tags.
 */
const useTextScramble = (text: string, active: boolean) => {
  const [displayText, setDisplayText] = useState(text);
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*<>[]{}';

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const maxFrames = Math.min(32, Math.floor(text.length * 1.4));
    const interval = setInterval(() => {
      frame++;
      const progress = frame / maxFrames;
      const revealedLength = Math.floor(progress * text.length);

      const scrambled = text
        .split('')
        .map((char, i) => {
          if (char === ' ' || char === '•' || char === '·' || char === '/' || char === '-') return char;
          if (i < revealedLength) return text[i];
          return glyphs[Math.floor(Math.random() * glyphs.length)];
        })
        .join('');

      setDisplayText(scrambled);

      if (frame >= maxFrames) {
        setDisplayText(text);
        clearInterval(interval);
      }
    }, 28);

    return () => clearInterval(interval);
  }, [active, text]);

  return displayText;
};

const LusionPortfolioCard: React.FC<LusionPortfolioCardProps> = ({
  project,
  index,
  isDarkMode,
  onOpenModal,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 0, y: 0 });

  const isOdd = index % 2 === 1;

  // Lusion In-View Trigger for entry text scrambles
  const isInView = useInView(containerRef, { once: false, margin: '-8% 0px -8% 0px' });

  // 1. Scroll-triggered Entry Animation (starts when top of card enters bottom of viewport, completes at center)
  const { scrollYProgress: entryProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'start 35%'],
  });

  // 2. Full Viewport Scroll Progress for continuous differential parallax
  const { scrollYProgress: fullScrollProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  // Lusion Exact Entry Physics:
  // - Even cards (left column): drift from x: -35px, initial tilt rotateZ: -3.5°
  // - Odd cards (right column): drift from x: +35px, initial tilt rotateZ: +3.5°
  // - Vertical emergence: y: 100px -> 0px
  // - Scale: 0.91 -> 1.0
  // - Opacity: 0 -> 1 with exponential curve
  const rawY = useTransform(entryProgress, [0, 1], [100, 0]);
  const rawX = useTransform(entryProgress, [0, 1], [isOdd ? 35 : -35, 0]);
  const rawRotateZ = useTransform(entryProgress, [0, 1], [isOdd ? 3.5 : -3.5, 0]);
  const rawScale = useTransform(entryProgress, [0, 1], [0.91, 1]);
  const rawOpacity = useTransform(entryProgress, [0, 0.35, 1], [0, 0.65, 1]);

  // Spring physics matching Lusion's second-order dynamics
  const springConfig = { stiffness: 140, damping: 22, mass: 0.7 };
  const smoothY = useSpring(rawY, springConfig);
  const smoothX = useSpring(rawX, springConfig);
  const smoothRotateZ = useSpring(rawRotateZ, springConfig);
  const smoothScale = useSpring(rawScale, springConfig);
  const smoothOpacity = useSpring(rawOpacity, { stiffness: 180, damping: 24 });

  // Continuous subtle column parallax (decouples left & right column speeds as you scroll)
  const rawParallaxY = useTransform(
    fullScrollProgress,
    [0, 1],
    [isOdd ? 35 : -25, isOdd ? -35 : 25]
  );
  const smoothParallaxY = useSpring(rawParallaxY, { stiffness: 80, damping: 22 });

  // Inner image counter-parallax (window depth effect inside the card mask)
  const imageY = useTransform(fullScrollProgress, [0, 1], [-20, 20]);
  const imageScale = useTransform(fullScrollProgress, [0, 0.5, 1], [1.08, 1.02, 1.08]);

  // 3. Interactive 3D Cursor Hover Physics
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const hoverSpringConfig = { damping: 24, stiffness: 220, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), hoverSpringConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), hoverSpringConfig);
  const hoverZoomScale = useSpring(isHovered ? 1.025 : 1, hoverSpringConfig);

  const shadowX = useSpring(useTransform(mouseX, [-0.5, 0.5], [10, -10]), hoverSpringConfig);
  const shadowY = useSpring(useTransform(mouseY, [-0.5, 0.5], [14, 26]), hoverSpringConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
    setGlarePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  // Lusion Line 1 Tags formatted with middle dots
  const line1RawTags = [
    project.categoryLabel,
    ...(project.fullCaseStudy?.deliverables?.slice(0, 2) || ['Concept', 'Design', '3D Motion']),
  ].join(' • ').toUpperCase();

  const scrambledLine1 = useTextScramble(line1RawTags, isInView);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${isOdd ? 'lg:mt-24' : ''}`}
    >
      {/* Scroll-animated container applying Lusion 3D Entrance & Parallax */}
      <motion.div
        style={{
          y: smoothY,
          x: smoothX,
          rotateZ: smoothRotateZ,
          scale: smoothScale,
          opacity: smoothOpacity,
        }}
        className="will-change-transform transform-gpu"
      >
        {/* Continuous scroll-drift motion layer */}
        <motion.div
          style={{ y: smoothParallaxY }}
          className="will-change-transform transform-gpu"
        >
          <div
            ref={cardRef}
            onClick={() => onOpenModal(project.id)}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="group relative cursor-pointer select-none"
            style={{ perspective: 1200 }}
          >
            {/* Lusion Ambient Project Aura Background Glow */}
            <div
              aria-hidden="true"
              className="absolute -inset-4 sm:-inset-6 rounded-[36px] blur-3xl pointer-events-none transition-opacity duration-700 -z-10"
              style={{
                backgroundColor: project.accentColor || (isDarkMode ? '#FF4D6D' : '#7B1427'),
                opacity: isHovered ? (isDarkMode ? 0.22 : 0.14) : (isDarkMode ? 0.07 : 0.04),
              }}
            />

            {/* Dynamic Lusion Perspective Floor Shadow */}
            <motion.div
              aria-hidden="true"
              style={{
                x: shadowX,
                y: shadowY,
              }}
              className={`absolute -bottom-3 sm:-bottom-5 inset-x-6 sm:inset-x-8 h-8 sm:h-12 rounded-[28px] bg-black/40 dark:bg-black/95 blur-xl pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isHovered ? 'opacity-95 blur-2xl scale-110' : 'opacity-25 blur-lg scale-95'
              }`}
            />

            {/* 3D Glass Article Shell */}
            <motion.article
              style={{
                rotateX,
                rotateY,
                scale: hoverZoomScale,
                transformStyle: 'preserve-3d',
              }}
              className="apple-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between transition-colors duration-500 relative overflow-hidden"
            >
              {/* Lusion Dynamic Cursor-Tracking Glare Highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-[inherit]"
                style={{
                  opacity: isHovered ? 0.35 : 0,
                  background: `radial-gradient(circle 420px at ${glarePos.x}px ${glarePos.y}px, rgba(255, 255, 255, 0.35), transparent 75%)`,
                }}
              />

              {/* Media Preview Box with Counter-Parallax Interior */}
              <div
                className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-ink-900 mb-5 flex items-center justify-center [mask-image:radial-gradient(white,black)]"
                style={{ transform: 'translateZ(15px)' }}
              >
                {/* Counter-Parallax Image */}
                <motion.img
                  style={{
                    y: imageY,
                    scale: isHovered ? 1.08 : imageScale,
                  }}
                  src={project.thumbnail}
                  alt={project.name}
                  className={`w-full h-[115%] object-cover object-center transition-all duration-700 ease-out will-change-transform ${
                    isHovered && project.videoSrc ? 'opacity-20' : 'opacity-100'
                  }`}
                />

                {/* Lusion Hover Preview Video */}
                {project.videoSrc && (
                  <video
                    ref={videoRef}
                    src={project.videoSrc}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ease-out pointer-events-none ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                )}

                {/* Subtle vignette gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity pointer-events-none" />

                {/* Badges on preview */}
                <div className="absolute top-4 left-4 flex items-center gap-2 z-10">
                  <span className="apple-glass-pill px-3 py-1 rounded-full text-[11px] font-mono font-medium">
                    {project.categoryLabel}
                  </span>
                </div>

                {/* Top-Right Arrow Action Button (pops in 3D) */}
                <div
                  className="apple-glass-pill absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center transition-all shadow-md z-10 text-white group-hover:bg-white group-hover:text-black group-hover:scale-110"
                  style={{ transform: 'translateZ(30px)' }}
                >
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>

              {/* Lusion Iconic Footer Section */}
              <div className="px-2 pb-2" style={{ transform: 'translateZ(20px)' }}>
                {/* Line 1: Matrix / Cipher Scramble Tags */}
                <div className="overflow-hidden mb-2">
                  <p className={`text-[10px] sm:text-[11px] font-mono tracking-wider transition-colors duration-300 uppercase truncate ${
                    isDarkMode ? 'text-white/60 group-hover:text-white/80' : 'text-neutral-500 group-hover:text-neutral-800'
                  }`}>
                    {scrambledLine1}
                  </p>
                </div>

                {/* Line 2: Title with Sliding Arrow Prefix */}
                <div className="flex items-baseline justify-between mb-2">
                  <div className="flex items-center overflow-hidden">
                    {/* Lusion Sliding Arrow on Hover */}
                    <span className={`inline-block font-mono font-bold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isHovered
                        ? 'w-5 opacity-100 translate-x-0 mr-1.5'
                        : 'w-0 opacity-0 -translate-x-3 mr-0'
                    } ${isDarkMode ? 'text-fabri-accent' : 'text-burgundy'}`}>
                      →
                    </span>
                    <h3 className={`text-2xl sm:text-3xl font-display font-medium tracking-tight transition-all duration-300 ${
                      isDarkMode ? 'text-white group-hover:text-fabri-accent' : 'text-ink-900 group-hover:text-burgundy'
                    }`}>
                      {project.name}
                    </h3>
                  </div>

                  <span className={`text-xs font-mono shrink-0 ml-3 ${isDarkMode ? 'text-white/40' : 'text-ink-400'}`}>
                    2026
                  </span>
                </div>

                {/* Tagline */}
                <p className={`text-xs font-mono uppercase tracking-wider mb-2 ${
                  isDarkMode ? 'text-fabri-accent' : 'text-burgundy'
                }`}>
                  {project.tagline}
                </p>

                {/* Description */}
                <p className={`text-sm font-normal leading-relaxed line-clamp-2 ${
                  isDarkMode ? 'text-white/60' : 'text-ink-500'
                }`}>
                  {project.description}
                </p>
              </div>
            </motion.article>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export const Portfolio: React.FC<PortfolioProps> = ({
  isDarkMode,
  onOpenProjectModal,
}) => {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('all');

  const categories: { key: ProjectCategory; label: string }[] = [
    { key: 'all', label: 'All Work' },
    { key: 'websites', label: 'Websites' },
    { key: 'video', label: 'Film & Motion' },
    { key: 'graphics', label: 'Graphics' },
    { key: 'uiux', label: 'UI/UX' },
    { key: 'branding', label: 'Branding' },
  ];

  const filteredProjects = activeCategory === 'all'
    ? projectsData
    : projectsData.filter((p) => p.category === activeCategory);

  return (
    <section id="work" className={`py-24 px-6 md:px-12 border-t transition-colors duration-700 overflow-visible bg-transparent ${
      isDarkMode ? 'border-white/10 text-white' : 'border-black/5 text-[#111111]'
    }`}>
      <div className="max-w-[1400px] mx-auto">
        
        {/* Section Header: Vertically Stacked & Centered */}
        <div className="flex flex-col items-center text-center mb-14 sm:mb-18">
          <div className="max-w-2xl mx-auto">
            <h2 className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-4 transition-colors ${
              isDarkMode ? 'text-white' : 'text-ink-900'
            }`}>
              Our Work{' '}
              <LusionText
                text="Speaks."
                className={`font-serif-italic font-bold transition-colors ${
                  isDarkMode ? 'text-fabri-accent' : 'text-[#7B1427]'
                }`}
              />
            </h2>

            <p className={`text-base sm:text-lg font-normal leading-relaxed mb-8 transition-colors ${
              isDarkMode ? 'text-white/70' : 'text-ink-500'
            }`}>
              Explore what we’ve built. We’ll add more projects as they go live.
            </p>
          </div>

        </div>
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:gap-10">
          {[
            { type: 'School website', title: 'A school website that keeps families informed', detail: 'Students can check notices online. Parents can learn about the school, meet the teachers, explore the gallery and labs, and send an admission enquiry.', tags: ['Notices', 'Teachers & labs', 'Admissions'] },
            { type: 'Agency website', title: 'A simpler website that explains what the agency does', detail: 'Visitors can understand the agency’s services, explore its YouTube content, and reach out using a simple enquiry form.', tags: ['Services', 'YouTube content', 'Enquiry'] },
          ].map((p, index) => <article key={p.type} className="apple-glass rounded-[2rem] p-7 sm:p-10">
            <p className="font-mono text-xs uppercase tracking-[.2em] text-fabri-accent">0{index + 1} / {p.type}</p>
            <WorkStudy index={index} features={index === 0
              ? ['Notice board', 'Teachers & labs', 'Admissions']
              : ['Services', 'YouTube content', 'Enquiry']} />
            <p className="mt-2 text-[11px] opacity-70">Project illustration</p>
            <h3 className="mb-4 mt-8 max-w-md font-display text-3xl font-medium tracking-tight sm:text-4xl">{p.title}</h3>
            <p className={isDarkMode ? 'leading-relaxed text-white/75' : 'leading-relaxed text-ink-600'}>{p.detail}</p>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Project features">
              {p.tags.map(tag => <li key={tag} className="apple-glass-pill rounded-full px-3 py-1.5 text-xs">{tag}</li>)}
            </ul>
            {workLinks[index] && <a href={workLinks[index]} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-11 items-center rounded-full border border-current px-4 py-2 text-sm font-semibold">Visit Live Website</a>}
          </article>)}
        </div>
        <LocalPortfolioGallery />
      </div>
    </section>
  );
};
