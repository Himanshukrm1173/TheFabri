import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';

interface WorkPreviewProps {
  isDarkMode: boolean;
  onSetDarkMode?: (dark: boolean) => void;
  onViewPortfolio: () => void;
  onOpenProject: (projectId: string) => void;
}

interface LusionPreviewCardProps {
  card: {
    id: string;
    image: string;
    video: string;
    title: string;
    subtitle: string;
    category: string;
  };
  isDarkMode: boolean;
  onClick: () => void;
}

const LusionPreviewCard: React.FC<LusionPreviewCardProps> = ({
  card,
  isDarkMode,
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 0, y: 0 });

  // Spring physics setup matching Lusion's organic tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 22, stiffness: 220, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);
  const scale = useSpring(isHovered ? 1.03 : 1, springConfig);

  const shadowX = useSpring(useTransform(mouseX, [-0.5, 0.5], [12, -12]), springConfig);
  const shadowY = useSpring(useTransform(mouseY, [-0.5, 0.5], [14, 26]), springConfig);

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

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-card-sound="true"
      className="group relative w-full h-[240px] sm:h-[280px] md:h-full cursor-pointer select-none"
      style={{ perspective: 1000 }}
    >
      {/* 1. Lusion Dynamic Perspective Floor Shadow */}
      <motion.div
        aria-hidden="true"
        style={{
          x: shadowX,
          y: shadowY,
        }}
        className={`absolute -bottom-3 sm:-bottom-4 inset-x-4 sm:inset-x-5 h-8 sm:h-10 rounded-[24px] sm:rounded-[32px] bg-black/40 dark:bg-black/95 blur-xl pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isHovered ? 'opacity-90 blur-2xl scale-110' : 'opacity-25 blur-lg scale-95'
        }`}
      />

      {/* 2. 3D Card Shell with transform-style: preserve-3d */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full rounded-[20px] sm:rounded-[22px] lg:rounded-[26px] overflow-hidden flex flex-col justify-between border border-white/50 dark:border-white/25 bg-neutral-900 shadow-[0_10px_30px_-6px_rgba(0,0,0,0.25),inset_0_1.5px_2px_rgba(255,255,255,0.5),inset_0_-1.5px_2px_rgba(0,0,0,0.3)] group-hover:border-white/90 dark:group-hover:border-white/40 group-hover:shadow-[0_34px_70px_-12px_rgba(0,0,0,0.55),inset_0_2.5px_3px_rgba(255,255,255,0.8),inset_0_-2px_3px_rgba(0,0,0,0.4)] transition-colors duration-500"
      >
        {/* Full-bleed crisp artwork */}
        <img
          src={card.image}
          alt={card.title}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out ${
            isHovered ? 'scale-108 opacity-40' : 'scale-100 opacity-100'
          }`}
        />

        {/* Lusion Hover Preview Video */}
        {card.video && (
          <video
            ref={videoRef}
            src={card.video}
            muted
            loop
            playsInline
            preload="metadata"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ease-out pointer-events-none ${
              isHovered ? 'opacity-100 scale-108' : 'opacity-0 scale-100'
            }`}
          />
        )}

        {/* Lusion Dynamic Cursor-Tracking Glare Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: isHovered ? 0.45 : 0,
            background: `radial-gradient(circle 360px at ${glarePos.x}px ${glarePos.y}px, rgba(255, 255, 255, 0.35), transparent 75%)`,
          }}
        />

        {/* Subtle base vignette for contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25 pointer-events-none z-10" />

        {/* Top Bar inside card: 3D Frosted Glass Arrow Button (pops in Z space) */}
        <div 
          className="relative z-20 p-3.5 sm:p-4 flex items-center justify-end w-full"
          style={{ transform: 'translateZ(25px)' }}
        >
          <div className="w-8 h-8 sm:w-8 sm:h-8 lg:w-9 lg:h-9 rounded-full bg-white/25 hover:bg-white/40 dark:bg-black/40 backdrop-blur-md text-white border border-white/40 shadow-[0_4px_12px_rgba(0,0,0,0.25),inset_0_1px_1px_rgba(255,255,255,0.6)] flex items-center justify-center transition-all duration-300 group-hover:bg-white group-hover:text-black group-hover:border-white group-hover:scale-110">
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>

        {/* Bottom Summary with Lusion Signature Sliding Arrow (pops in Z space) */}
        <div 
          className="relative z-20 p-4 sm:p-5 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-all duration-400 transform translate-y-0 sm:translate-y-1 group-hover:translate-y-0"
          style={{ transform: 'translateZ(30px)' }}
        >
          <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-white/90 block mb-0.5 truncate drop-shadow-sm font-semibold">
            {card.category}
          </span>
          
          {/* Title with sliding arrow prefix */}
          <div className="flex items-center overflow-hidden">
            <span className={`inline-block font-mono font-bold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered ? 'w-4 opacity-100 translate-x-0 mr-1.5' : 'w-0 opacity-0 -translate-x-3 mr-0'
            } ${isDarkMode ? 'text-fabri-accent' : 'text-fabri-accent'}`}>
              →
            </span>
            <h4 className="text-sm sm:text-base font-bold text-white truncate drop-shadow-md tracking-tight">
              {card.title}
            </h4>
          </div>
        </div>

      </motion.div>
    </div>
  );
};

export const WorkPreview: React.FC<WorkPreviewProps> = ({
  isDarkMode,
  onViewPortfolio,
}) => {
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const cards = [
    {
      id: 'first-pour',
      image: '/assets/card-mountain-new.jpg',
      video: '/assets/portfolio/first-pour/film.mp4',
      title: 'Cosmic Mountain & Orbit',
      subtitle: 'First Pour Coffee Studio',
      category: 'Cinematic Key Visual',
    },
    {
      id: 'the-interval',
      image: '/assets/card-laptop-new.jpg',
      video: '/assets/portfolio/the-interval/film.mp4',
      title: 'Obsidian Device & Star Emblem',
      subtitle: 'The Interval Sound Lab',
      category: 'Hardware Identity',
    },
    {
      id: 'courtyard-form',
      image: '/assets/card-sunset-new.jpg',
      video: '/assets/opening-reel.mp4',
      title: 'Crimson Sun & Calm Seas',
      subtitle: 'The Postcard Hotel',
      category: 'Slow Travel Experience',
    },
  ];

  const activeCard = cards.find((c) => c.id === activeCardId);

  return (
    <section className={`py-12 sm:py-16 lg:py-20 px-5 sm:px-8 md:px-12 transition-colors duration-700 border-b overflow-visible bg-transparent ${
      isDarkMode 
        ? 'border-white/10 text-white' 
        : 'border-[#E2E0D8] text-[#111111]'
    }`}>
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        
        {/* Left Column: Heading & Info */}
        <div className="lg:col-span-4 flex flex-col items-start pr-0 lg:pr-4">
          
          {/* Eyebrow Pill: ● Our Work */}
          <div className="apple-glass-pill inline-flex items-center gap-2 px-3.5 py-1 rounded-full shadow-xs mb-4 sm:mb-5 transition-colors">
            <span className="w-2 h-2 rounded-full bg-[#D9383A]" />
            <span className={`text-[11px] sm:text-[12px] font-semibold tracking-wide ${
              isDarkMode ? 'text-white/80' : 'text-[#444444]'
            }`}>
              Our Work
            </span>
          </div>

          <h2 className={`text-[32px] sm:text-[40px] lg:text-[44px] font-bold tracking-[-0.03em] leading-[1.1] mb-3 sm:mb-4 transition-colors ${
            isDarkMode ? 'text-white' : 'text-[#111111]'
          }`}>
            Crafting digital
            <br />
            experiences that last.
          </h2>

          <p className={`text-[14px] sm:text-[16px] font-normal leading-[1.55] max-w-[340px] mb-6 sm:mb-8 transition-colors ${
            isDarkMode ? 'text-white/70' : 'text-[#555555]'
          }`}>
            A glimpse of what we create — innovative, beautiful and built for the future.
          </p>

          <button
            onClick={onViewPortfolio}
            className={`inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-2.5 rounded-full text-[12px] sm:text-[13px] font-semibold transition-all shadow-sm hover:scale-[1.01] active:scale-[0.99] ${
              isDarkMode 
                ? 'bg-fabri-paper hover:bg-cream-200 text-fabri-ink'
                : 'bg-[#111111] hover:bg-black text-white'
            }`}
          >
            <span>View Portfolio</span>
            <span className="font-sans text-sm">→</span>
          </button>
        </div>

        {/* Right Column: Stacked Cards on Mobile (1-by-1) vs 3-Column on Tablet/Desktop */}
        <div className="lg:col-span-8 relative min-h-0 md:min-h-[360px] lg:min-h-[400px] flex items-center justify-center w-full">
          <AnimatePresence mode="wait">
            {activeCard ? (
              /* Landscape Video Display (Pure Video + Cross Button Only) */
              <motion.div
                key={`video-${activeCard.id}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full aspect-[16/9] sm:h-[350px] md:h-[390px] lg:h-[420px] rounded-[20px] sm:rounded-[28px] overflow-hidden bg-black shadow-2xl border border-white/20 flex items-center justify-center"
              >
                {/* 3D Floor Shadow underneath landscape player */}
                <div 
                  aria-hidden="true"
                  className="absolute -bottom-4 inset-x-8 h-10 rounded-[32px] bg-black/45 dark:bg-black/95 blur-2xl pointer-events-none" 
                />

                {/* Direct High-Fidelity Video Playback */}
                <video
                  key={activeCard.video}
                  src={activeCard.video}
                  autoPlay
                  controls
                  playsInline
                  className="w-full h-full object-cover rounded-[20px] sm:rounded-[28px] relative z-10"
                />

                {/* Only Cross Button when clicked on card */}
                <button
                  onClick={() => setActiveCardId(null)}
                  className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full text-white flex items-center justify-center bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/25 transition-all shadow-lg hover:scale-110 active:scale-95 cursor-pointer"
                  aria-label="Close video"
                >
                  <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </motion.div>
            ) : (
              /* Stacked One-by-One on Mobile (grid-cols-1) & 3-Column on Tablet/Desktop (md:grid-cols-3) */
              <motion.div
                key="cards-container"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="w-full grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 md:gap-5 lg:gap-6 h-auto md:h-[360px] lg:h-[400px] pt-2 sm:pt-4 pb-4 sm:pb-6"
              >
                {cards.map((card) => (
                  <LusionPreviewCard
                    key={card.id}
                    card={card}
                    isDarkMode={isDarkMode}
                    onClick={() => setActiveCardId(card.id)}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </section>
  );
};
