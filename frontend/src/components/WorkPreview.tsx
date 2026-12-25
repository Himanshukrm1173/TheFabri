import { useStudioMotion } from '../utils/motion'
import React, { useState, useRef } from 'react';
import { motion, useInView, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { MagneticPull, ScrollDepthLayer, LusionHoverSweep } from './NoomoMotion';
import { ClipReveal, RollingText } from './LandoMotion';
import type { Project } from '../data/projects';
import { WebsitePreview, websiteColour } from './WebsitePreview';
import { CardOrnaments } from './CardDecor';

interface WorkPreviewProps {
  projects: Project[];
  isDarkMode: boolean;
  onViewPortfolio: () => void;
}

interface LusionPreviewCardProps {
  card: Project;
  index: number;
  isDarkMode: boolean;
}

const LusionPreviewCard: React.FC<LusionPreviewCardProps> = ({
  card,
  index,
  isDarkMode,
}) => {
  const reduced = useStudioMotion();
  const cardRef = useRef<HTMLAnchorElement>(null);
  const inView = useInView(cardRef, { amount: 0.55 });
  const [isHovered, setIsHovered] = useState(false);

  // Spring physics setup matching Lusion's organic tilt (100% outside React state)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 22, stiffness: 220, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-5, 5]), springConfig);
  const scale = useSpring(isHovered && !reduced ? 1.025 : 1, springConfig);

  const shadowX = useSpring(useTransform(mouseX, [-0.5, 0.5], [12, -12]), springConfig);
  const shadowY = useSpring(useTransform(mouseY, [-0.5, 0.5], [14, 26]), springConfig);

  const handleMouseMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (!cardRef.current || reduced || e.pointerType !== 'mouse') return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    mouseX.set(px / rect.width - 0.5);
    mouseY.set(py / rect.height - 0.5);
    const progress = Math.max(0, Math.min(1, (py / rect.height - .16) / .66));
    cardRef.current.style.setProperty('--tour', (-48*progress)+'%');
    cardRef.current.style.setProperty('--mx', `${px}px`);
    cardRef.current.style.setProperty('--my', `${py}px`);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    cardRef.current?.style.removeProperty('--tour');
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <a
      ref={cardRef}
      href={card.liveUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${card.name} (opens in a new tab)`}
      data-in-view={inView || undefined}
      onPointerMove={handleMouseMove}
      onPointerEnter={e => e.pointerType === 'mouse' && handleMouseEnter()}
      onPointerLeave={handleMouseLeave}
      onFocus={e => setIsHovered(!reduced && e.currentTarget.matches(':focus-visible'))}
      onBlur={handleMouseLeave}
      data-card-sound="true"
      className="group awwwards-card block rounded-[22px] focus-visible:outline-offset-4 relative w-full h-full cursor-pointer select-none"
      style={{ ...websiteColour(card), perspective: 1000 }}
    >
      {/* 1. Lusion Dynamic Perspective Floor Shadow */}
      <motion.div
        aria-hidden="true"
        style={{
          x: shadowX,
          y: shadowY,
        }}
        className={`absolute -bottom-3 sm:-bottom-4 inset-x-4 sm:inset-x-5 h-8 sm:h-10 rounded-[24px] sm:rounded-[32px] bg-black/40 dark:bg-black/95 blur-xl pointer-events-none transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isHovered ? 'opacity-45 blur-xl scale-105' : 'opacity-25 blur-lg scale-95'
        }`}
      />

      {/* 2. 3D Card Shell with transform-style: preserve-3d */}
      <motion.div
        style={{
          rotateX: reduced ? 0 : rotateX,
          rotateY: reduced ? 0 : rotateY,
          scale: reduced ? 1 : scale,
          transformStyle: 'preserve-3d',
        }}
        className="studio-scene awwwards-border-glow awwwards-glare relative w-full h-full rounded-[20px] sm:rounded-[22px] lg:rounded-[26px] overflow-hidden flex flex-col justify-between border border-white/50 dark:border-white/25 bg-neutral-900 shadow-[0_10px_30px_-6px_rgba(0,0,0,0.25),inset_0_1.5px_2px_rgba(255,255,255,0.5),inset_0_-1.5px_2px_rgba(0,0,0,0.3)] group-hover:border-white/90 dark:group-hover:border-white/40 group-hover:shadow-[0_34px_70px_-12px_rgba(0,0,0,0.55),inset_0_2.5px_3px_rgba(255,255,255,0.8),inset_0_-2px_3px_rgba(0,0,0,0.4)] transition-colors duration-500"
      >
        {/* Subtle base vignette for contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none z-10" />

        {/* Decorative Corner Registration Marks & Glass Sheen */}
        <div className="pointer-events-none absolute inset-0 z-20">
          <CardOrnaments isDarkMode={true} isHovered={isHovered} accent="gold" />
        </div>

        {/* Top Bar inside card: Index Pill + 3D Frosted Glass Arrow Button */}
        <div 
          className="relative z-20 p-3.5 sm:p-4 flex items-center justify-between w-full"
          style={{ transform: 'translateZ(25px)' }}
        >
          <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-[10px] font-mono tracking-[0.18em] text-white/90 uppercase">
            0{index + 1} · Client
          </span>
          <div className="w-8 h-8 sm:w-8 sm:h-8 lg:w-9 lg:h-9 rounded-full bg-white/25 hover:bg-white/40 dark:bg-black/40 backdrop-blur-md text-white border border-white/40 shadow-[0_4px_12px_rgba(0,0,0,0.25),inset_0_1px_1px_rgba(255,255,255,0.6)] flex items-center justify-center transition-all duration-300 group-hover:bg-white group-hover:text-black group-hover:border-white group-hover:scale-110">
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>

        <WebsitePreview project={card} />

        {/* Bottom Summary with Lusion Signature Sliding Arrow (pops in Z space) */}
        <div 
          className="relative z-20 p-4 sm:p-5 min-h-[104px] opacity-95 sm:opacity-100 group-hover:opacity-100 transition-all duration-400 transform translate-y-0 group-hover:-translate-y-0.5"
          style={{ transform: 'translateZ(30px)' }}
        >
          <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#D4AF6A] block mb-0.5 truncate drop-shadow-sm font-semibold">
            {card.categoryLabel}
          </span>
          
          {/* Title with sliding arrow prefix */}
          <div className="flex items-center overflow-hidden">
            <span className={`inline-block font-mono font-bold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered ? 'w-4 opacity-100 translate-x-0 mr-1.5' : 'w-0 opacity-0 -translate-x-3 mr-0'
            } ${isDarkMode ? 'text-[#D92638]' : 'text-[#D4AF6A]'}`}>
              →
            </span>
            <h3 className="text-sm sm:text-base font-bold text-white leading-tight drop-shadow-md tracking-tight">
              {card.name}
            </h3>
          </div>

          <div
            className={`mt-2 h-[1.5px] bg-gradient-to-r from-[#D92638] via-[#D4AF6A] to-transparent transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered ? 'w-full opacity-100' : 'w-0 opacity-0'
            }`}
          />
        </div>

      </motion.div>
    </a>
  );
};

export const WorkPreview: React.FC<WorkPreviewProps> = ({
  isDarkMode,
  projects,
  onViewPortfolio,
}) => {
  const reduced = useStudioMotion();
  const cards = projects.filter(p => p.category === 'websites' && p.featured && p.liveUrl).slice(0, 3);
  if (!cards.length) return null;

  return (
    <section className={`studio-preview py-12 sm:py-16 lg:py-20 px-5 sm:px-8 md:px-12 transition-colors duration-700 overflow-visible bg-transparent ${
      isDarkMode 
        ? 'text-white' 
        : 'text-[#111111]'
    }`}>
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        
        {/* Left Column: Heading & Info */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-3 flex flex-col items-start pr-0 lg:pr-4"
        >
          
          {/* Clean Editorial Eyebrow */}
          <div className="inline-flex items-center gap-2.5 mb-4 sm:mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D92638]" />
            <span className={`text-[11px] font-mono uppercase tracking-[0.2em] font-semibold ${
              isDarkMode ? 'text-white/65' : 'text-[#555555]'
            }`}>
              Selected Work
            </span>
          </div>

          <ClipReveal>
            <h2 className={`text-[32px] sm:text-[40px] lg:text-[44px] font-bold tracking-[-0.03em] leading-[1.1] mb-3 sm:mb-4 transition-colors ${
              isDarkMode ? 'text-white' : 'text-[#111111]'
            }`}>
              Their Vision.
              <br />
              <span className="font-serif-italic text-burgundy dark:text-brand-red">Our Craft.</span>
            </h2>
          </ClipReveal>

          <p className={`text-[14px] sm:text-[16px] font-normal leading-[1.55] max-w-[340px] mb-6 sm:mb-8 transition-colors ${
            isDarkMode ? 'text-white/70' : 'text-[#555555]'
          }`}>
            Explore how we transformed our clients’ ideas into working websites.
          </p>

          <MagneticPull strength={0.26}>
            <LusionHoverSweep>
              <button
                onClick={onViewPortfolio}
                className={`inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-2.5 rounded-full text-[12px] sm:text-[13px] font-semibold transition-all shadow-sm hover:scale-[1.01] active:scale-[0.99] ${
                  isDarkMode 
                    ? 'bg-white hover:bg-neutral-100 text-[#111111]' 
                    : 'bg-[#111111] hover:bg-black text-white'
                }`}
              >
                <RollingText text="View Portfolio" />
                <span className="font-sans text-sm">→</span>
              </button>
            </LusionHoverSweep>
          </MagneticPull>
        </motion.div>

        <div className="awwwards-grid lg:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-3 xl:gap-5 py-4">
          {cards.map((card, idx) => (
            <ScrollDepthLayer key={card.id} offset={reduced ? 0 : idx === 1 ? -10 : 10} className="h-full">
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 40, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.62, delay: idx * 0.075, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                <LusionPreviewCard card={card} index={idx} isDarkMode={isDarkMode} />
              </motion.div>
            </ScrollDepthLayer>
          ))}
        </div>
      </div>
    </section>
  );
};
