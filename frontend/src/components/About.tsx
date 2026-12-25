import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
  useInView,
} from 'framer-motion';
import { KineticText } from './KineticText';
import {
  useTextScramble,
  ClipReveal,
  RollingText,
} from './LandoMotion';
import { LusionHoverSweep, MagneticPull, ScrollDepthLayer, ScrollWordReveal, VelocitySkew } from './NoomoMotion';
import { CardOrnaments } from './CardDecor';
import { ShowreelModal } from './ShowreelModal';
import { ArrowUpRight, Play } from 'lucide-react';

interface AboutProps {
  isDarkMode: boolean;
  onStartProject: () => void;
}

interface PillarData {
  num: string;
  tag: string;
  title: string;
  description: string;
}

const LusionPillarCard: React.FC<{
  pillar: PillarData;
  index: number;
  isDarkMode: boolean;
  onStartProject: () => void;
}> = ({ pillar, index, isDarkMode, onStartProject }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(cardRef, { once: true, margin: '-10% 0px' });

  const [isHovered, setIsHovered] = useState(false);
  const [hoverTick, setHoverTick] = useState(0);
  const [glarePos, setGlarePos] = useState({ x: 0, y: 0 });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 220, damping: 24, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-5, 5]), springConfig);
  const scale = useSpring(isHovered ? 1.04 : 1, springConfig);

  const scrambledTag = useTextScramble(pillar.tag, isInView ? hoverTick + 1 : false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    setGlarePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{
        opacity: 0,
        y: 50,
        x: index % 2 === 0 ? -24 : 24,
        rotateZ: index % 2 === 0 ? -2 : 2,
        scale: 0.95,
      }}
      animate={
        isInView
          ? { opacity: 1, y: 0, x: 0, rotateZ: 0, scale: 1 }
          : {
              opacity: 0,
              y: 50,
              x: index % 2 === 0 ? -24 : 24,
              rotateZ: index % 2 === 0 ? -2 : 2,
              scale: 0.95,
            }
      }
      transition={{
        duration: 0.78,
        delay: index * 0.12,
        ease: [0.16, 1, 0.3, 1],
      }}
      style={{ perspective: 1100 }}
      className="h-full"
    >
      <motion.div
        data-card-sound="true"
        onClick={onStartProject}
        role="button"
        tabIndex={0}
        aria-label={pillar.title + ' — start a project'}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onStartProject();
          }
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => {
          setIsHovered(true);
          setHoverTick((t) => t + 1);
        }}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: 'preserve-3d',
        }}
        className="apple-glass group relative p-6 sm:p-8 rounded-2xl h-full flex flex-col justify-between transition-colors duration-500 cursor-pointer select-none overflow-hidden will-change-transform transform-gpu"
      >
        {/* Decorative Architectural Corner Brackets & Glass Sheen */}
        <CardOrnaments
          isDarkMode={isDarkMode}
          isHovered={isHovered}
          accent={index === 1 ? 'gold' : 'crimson'}
          pointerPos={glarePos}
        />

        {/* Oversized Subtle Index Watermark */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-3 right-5 font-display font-bold text-[76px] leading-none select-none transition-transform duration-500 ${
            isDarkMode ? 'text-white/[0.03]' : 'text-black/[0.03]'
          } ${isHovered ? '-translate-y-1.5' : ''}`}
        >
          {pillar.num}
        </span>

        {/* Cursor-Tracking Specular Glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 rounded-[inherit]"
          style={{
            opacity: isHovered ? 0.38 : 0,
            background: isDarkMode
              ? `radial-gradient(circle 340px at ${glarePos.x}px ${glarePos.y}px, rgba(217, 38, 56, 0.22), rgba(255, 255, 255, 0.1) 45%, transparent 75%)`
              : `radial-gradient(circle 340px at ${glarePos.x}px ${glarePos.y}px, rgba(255, 255, 255, 0.8), rgba(123, 20, 39, 0.08) 50%, transparent 75%)`,
          }}
        />

        {/* Top Meta Row: Green Number & Tag */}
        <div
          className="relative z-20 flex items-center justify-between mb-3"
          style={{ transform: 'translateZ(16px)' }}
        >
          <div className="inline-flex items-center gap-2">
            <span
              className={`font-mono text-xs sm:text-sm font-bold tracking-wider transition-colors duration-300 ${
                isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]'
              }`}
            >
              {pillar.num} /
            </span>
            <span
              className={`text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.18em] font-semibold transition-colors duration-300 ${
                isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]'
              }`}
            >
              {scrambledTag}
            </span>
          </div>

          <div
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
              isDarkMode
                ? 'border-white/15 bg-white/5 text-white/60 group-hover:bg-[#D92638] group-hover:text-white group-hover:border-[#D92638]'
                : 'border-black/10 bg-black/5 text-ink-600 group-hover:bg-[#7B1427] group-hover:text-white group-hover:border-[#7B1427]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>

        {/* Title with Lusion Signature Sliding Arrow */}
        <div
          className="relative z-20 flex items-center overflow-hidden mb-2.5"
          style={{ transform: 'translateZ(20px)' }}
        >
          <span
            className={`inline-block font-mono font-bold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered ? 'w-5 opacity-100 translate-x-0 mr-1.5' : 'w-0 opacity-0 -translate-x-3 mr-0'
            } ${isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'}`}
          >
            →
          </span>
          <h3
            className={`text-xl font-display font-semibold transition-colors duration-300 tracking-tight ${
              isDarkMode
                ? 'text-white group-hover:text-[#D92638]'
                : 'text-ink-900 group-hover:text-[#7B1427]'
            }`}
          >
            {pillar.title}
          </h3>
        </div>

        {/* High-Contrast Description */}
        <p
          className={`relative z-20 text-sm leading-relaxed font-normal ${
            isDarkMode ? 'text-neutral-300' : 'text-ink-600'
          }`}
          style={{ transform: 'translateZ(12px)' }}
        >
          {pillar.description}
        </p>

        {/* Bottom Lusion Dotted Leader + Sweeping Laser Beam */}
        <div className="relative z-20 mt-5 pt-1">
          <div
            className={`w-full border-b border-dotted ${
              isDarkMode ? 'border-white/15' : 'border-black/15'
            }`}
          />
          <div
            className={`h-[1.5px] bg-gradient-to-r transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] -mt-[1px] ${
              isDarkMode
                ? 'from-[#D92638] via-[#D92638]/60 to-transparent'
                : 'from-[#7B1427] via-[#7B1427]/60 to-transparent'
            } ${isHovered ? 'w-full opacity-100' : 'w-0 opacity-0'}`}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};

export const About: React.FC<AboutProps> = ({ isDarkMode, onStartProject }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const visualCardRef = useRef<HTMLDivElement>(null);
  const headerInView = useInView(sectionRef, { once: true, margin: '-12% 0px' });
  const [visualHovered, setVisualHovered] = useState(false);
  const [visualPointer, setVisualPointer] = useState({ x: 0, y: 0 });
  const [reelOpen, setReelOpen] = useState(false);
  const reduced = useReducedMotion();

  // Scroll-scrubbed Lusion /about choreography: horizontal marquee, drawing SVG path & expanding reel stage
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 95, damping: 24, mass: 0.55 });
  const aboutMarqueeX = useTransform(smoothScroll, [0, 1], ['6%', '-22%']);
  const pathLength = useTransform(smoothScroll, [0.06, 0.72], [0, 1]);

  const { scrollYProgress: reelScroll } = useScroll({
    target: visualCardRef,
    offset: ['start end', 'center center'],
  });
  const smoothReelScroll = useSpring(reelScroll, { stiffness: 110, damping: 24, mass: 0.5 });
  const reelScrollScale = useTransform(smoothReelScroll, [0, 1], [0.91, 1]);
  const reelScrollRadius = useTransform(smoothReelScroll, [0, 1], [34, 24]);

  // 3D Tilt & Cursor-Following Play Badge for Visual Canvas Card
  const vMouseX = useMotionValue(0);
  const vMouseY = useMotionValue(0);
  const btnX = useMotionValue(0);
  const btnY = useMotionValue(0);
  const vSpring = { stiffness: 200, damping: 24, mass: 0.6 };
  const vRotateX = useSpring(useTransform(vMouseY, [-0.5, 0.5], [6, -6]), vSpring);
  const vRotateY = useSpring(useTransform(vMouseX, [-0.5, 0.5], [-6, 6]), vSpring);
  const vScale = useSpring(visualHovered ? 1.02 : 1, vSpring);
  const reelBtnX = useSpring(btnX, { stiffness: 240, damping: 26, mass: 0.45 });
  const reelBtnY = useSpring(btnY, { stiffness: 240, damping: 26, mass: 0.45 });

  const pillars: PillarData[] = [
    {
      num: '01', tag: 'DESIGN & DEVELOPMENT', title: 'Websites & Interfaces',
      description: 'We design websites and app interfaces around what your customers need to do, from finding information to making a booking.',
    },
    {
      num: '02', tag: 'BRANDING & AI', title: 'Images, Videos & Identity',
      description: 'We bring your brand’s colours, style and message into product images, AI videos and campaign artwork.',
    },
    {
      num: '03', tag: 'BUSINESS AUTOMATION', title: 'Everyday Workflows',
      description: 'We help you organise enquiries, send reminders and keep track of leads without repeating the same tasks by hand.',
    },
  ];

  const handleVisualMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reduced || !visualCardRef.current) return;
    const rect = visualCardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    vMouseX.set(nx);
    vMouseY.set(ny);
    btnX.set(nx * rect.width * 0.28);
    btnY.set(ny * rect.height * 0.28);
    setVisualPointer({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleVisualLeave = () => {
    setVisualHovered(false);
    vMouseX.set(0);
    vMouseY.set(0);
    btnX.set(0);
    btnY.set(0);
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      className={`py-24 sm:py-28 px-6 md:px-12 relative overflow-hidden transition-colors duration-700 bg-transparent ${
        isDarkMode
          ? 'text-white'
          : 'text-ink-900'
      }`}
    >
      {/* Lusion /about Scroll-Drawing Architectural Flow Path */}
      {!reduced && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 900"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-0 opacity-40"
        >
          <motion.path
            d="M -60 120 C 320 40, 480 340, 880 260 C 1120 210, 1080 560, 640 620 C 280 670, 180 820, 1260 860"
            stroke={isDarkMode ? 'rgba(212, 175, 106, 0.22)' : 'rgba(123, 20, 39, 0.14)'}
            strokeWidth="1.5"
            style={{ pathLength }}
          />
        </svg>
      )}

      {/* Subtle Ambient Accent Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 right-0 w-[460px] h-[460px] rounded-full blur-3xl transition-colors duration-700 ${
          isDarkMode ? 'bg-[#D92638]/10' : 'bg-[#7B1427]/6'
        }`}
      />

      {/* Scroll-Scrubbed Studio Typography Ribbon */}
      <div aria-hidden="true" className="pointer-events-none select-none mb-8 overflow-hidden relative z-0">
        <motion.div style={{ x: reduced ? 0 : aboutMarqueeX }} className="whitespace-nowrap">
          <span className="text-[44px] sm:text-[72px] lg:text-[96px] font-serif-italic font-bold tracking-tight leading-[1.2] opacity-[0.045]">
            Crafted in India · Websites &amp; Interfaces · AI Cinema · Automation · The Fabri ·
          </span>
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Centered Editorial Heading & Scroll-Scrubbed Narrative */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={headerInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mx-auto text-center mb-16 sm:mb-20"
        >
          <ClipReveal>
            <h2
              className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.08] mb-5 transition-colors ${
                isDarkMode ? 'text-white' : 'text-ink-900'
              }`}
            >
              Creativity Meets{' '}
              <KineticText
                text="Technology."
                className={`font-serif-italic font-bold transition-colors ${
                  isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                }`}
              />
            </h2>
          </ClipReveal>

          <ScrollWordReveal
            text="An independent creative and engineering studio crafting custom websites, visual direction, and digital automation."
            className={`text-base sm:text-lg md:text-xl font-normal leading-relaxed max-w-2xl mx-auto mb-6 transition-colors ${
              isDarkMode ? 'text-neutral-200' : 'text-ink-700'
            }`}
          />

          <div
            className={`w-12 h-[1.5px] mx-auto transition-colors ${
              isDarkMode ? 'bg-[#D92638]/70' : 'bg-[#7B1427]/60'
            }`}
          />
        </motion.div>

        {/* Editorial Showcase: Scroll-Expanding 3D Showreel + Multi-Plane Parallax Pillars */}
        <div className="flex flex-col gap-8 sm:gap-10 mb-20">
          {/* Scroll-Expanding Wide Visual Canvas Card */}
          <motion.div
            ref={visualCardRef}
            style={{
              perspective: 1200,
              scale: reduced ? 1 : reelScrollScale,
            }}
            className="w-full max-w-4xl mx-auto will-change-transform"
          >
            <motion.button
              type="button"
              aria-label="Play Our Work. In Motion. — 18-second showreel"
              aria-haspopup="dialog"
              onClick={() => setReelOpen(true)}
              onMouseMove={handleVisualMove}
              onMouseEnter={() => setVisualHovered(!reduced)}
              onMouseLeave={handleVisualLeave}
              style={{
                rotateX: vRotateX,
                rotateY: vRotateY,
                scale: vScale,
                borderRadius: reduced ? 24 : reelScrollRadius,
                transformStyle: 'preserve-3d',
              }}
              className="group block relative w-full overflow-hidden aspect-video select-none border border-white/15 bg-black shadow-2xl focus-visible:outline-offset-4"
            >
              <img
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                src="/studio/reel-cover.jpg"
                alt=""
              />
              {/* Cursor-reactive subtle studio sheen across the showreel */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: visualHovered ? 0.5 : 0,
                  background: `radial-gradient(circle 320px at ${visualPointer.x}px ${visualPointer.y}px, rgba(212, 175, 106, 0.22), transparent 72%)`,
                }}
              />
              <motion.span
                style={reduced ? undefined : { x: reelBtnX, y: reelBtnY }}
                className="absolute bottom-[9%] left-[58%] inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 sm:px-5 sm:py-3 font-semibold text-xs sm:text-base text-black shadow-lg transition-colors group-hover:bg-[#D92638] group-hover:text-white will-change-transform"
              >
                <Play size={15} fill="currentColor" /> Play showreel · 0:18
              </motion.span>
            </motion.button>
            <ShowreelModal isOpen={reelOpen} onClose={() => setReelOpen(false)} />
          </motion.div>

          {/* Three Liquid Glass Manifesto Pillars with Multi-Plane Scroll Depth & Velocity Tilt */}
          <VelocitySkew maxSkew={1.2}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {pillars.map((pillar, idx) => (
                <ScrollDepthLayer key={pillar.num} offset={reduced ? 0 : idx === 1 ? -14 : 16} className="h-full">
                  <LusionPillarCard
                    pillar={pillar}
                    index={idx}
                    isDarkMode={isDarkMode}
                    onStartProject={onStartProject}
                  />
                </ScrollDepthLayer>
              ))}
            </div>
          </VelocitySkew>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="pt-12 border-t border-black/10 dark:border-white/10 text-center"
        >
          <p className="font-display text-2xl sm:text-4xl tracking-tight text-balance">
            Have a project in mind?
          </p>
          <div className="mt-5 flex justify-center">
            <MagneticPull strength={0.22}>
              <LusionHoverSweep>
                <button
                  type="button"
                  onClick={onStartProject}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-medium text-[#7B1427] dark:text-[#ff7986] border border-current/20 hover:bg-[#7B1427] hover:text-white dark:hover:bg-[#D92638] transition-colors"
                >
                  <RollingText text="Start a Project" /> <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </LusionHoverSweep>
            </MagneticPull>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
