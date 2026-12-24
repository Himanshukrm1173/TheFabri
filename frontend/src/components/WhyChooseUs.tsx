import { animateWhileVisible } from '../utils/visibleAnimation';
import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useScroll, useTransform, useSpring, MotionValue } from 'framer-motion';
import { KineticText } from './KineticText';

interface WhyChooseUsProps {
  isDarkMode: boolean;
}

interface PillarItem {
  id: string;
  rank: string;
  suit: string;
  isRedSuit: boolean;
  tag: string;
  title: string;
  features: string[];
}

interface ScatterCardProps {
  pillar: PillarItem;
  index: number;
  totalCards: number;
  scrollYProgress: MotionValue<number>;
  targetX: number;
  targetY: number;
  targetRotateZ: number;
  initialRotateZ: number;
  cardWidth: number;
  cardHeight: number;
  time: MotionValue<number>;
  isDesktop: boolean;
  isTablet: boolean;
  isDarkMode: boolean;
}

const PlayingCardBack: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => (
  <div 
    className={`absolute inset-0 rounded-[20px] sm:rounded-[24px] overflow-hidden p-2.5 sm:p-3 flex flex-col items-center justify-between border select-none [transform:rotateY(180deg)] [backface-visibility:hidden] ${
      isDarkMode 
        ? 'bg-[#131317] border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.85)]' 
        : 'bg-[#7B1427] border-amber-950/40 shadow-[0_20px_50px_rgba(0,0,0,0.22)] text-white'
    }`}
  >
    {/* Inner Card Margin Border */}
    <div className={`w-full h-full rounded-[15px] sm:rounded-[19px] p-2.5 flex flex-col items-center justify-between border relative overflow-hidden ${
      isDarkMode 
        ? 'border-white/15 bg-gradient-to-b from-[#1A1A20] via-[#0E0E12] to-[#1A1A20]' 
        : 'border-white/25 bg-gradient-to-b from-[#8C1B30] via-[#5F0D1D] to-[#8C1B30]'
    }`}>
      {/* Luxury Diamond Lattice Pattern */}
      <div 
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at center, currentColor 1.2px, transparent 1.2px), radial-gradient(circle at center, currentColor 1.2px, transparent 1.2px)`,
          backgroundSize: '14px 14px',
          backgroundPosition: '0 0, 7px 7px'
        }}
      />
      
      {/* Top Corner Monograms */}
      <div className="w-full flex justify-between items-center text-[9px] font-mono tracking-widest opacity-60">
        <span>TF</span>
        <span>TF</span>
      </div>

      {/* Central Royal Guilloche Medallion */}
      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center relative shadow-inner ${
        isDarkMode 
          ? 'border-white/20 bg-white/5 text-white' 
          : 'border-amber-200/50 bg-white/10 text-amber-100'
      }`}>
        <div className="absolute inset-1 rounded-full border border-dashed border-current opacity-30" />
        <span className="font-serif font-black text-xs sm:text-sm tracking-widest">
          TF
        </span>
      </div>

      {/* Bottom Corner Monograms */}
      <div className="w-full flex justify-between items-center text-[9px] font-mono tracking-widest opacity-60 rotate-180">
        <span>TF</span>
        <span>TF</span>
      </div>
    </div>
  </div>
);

const PlayingCardFront: React.FC<{
  pillar: PillarItem;
  isHovered: boolean;
  glarePos: { x: number; y: number };
  isDarkMode: boolean;
}> = ({ pillar, isHovered, glarePos, isDarkMode }) => {
  const suitColor = pillar.isRedSuit
    ? isDarkMode ? 'text-[#D92638]' : 'text-[#8B1528]'
    : isDarkMode ? 'text-white' : 'text-neutral-900';

  return (
    <div className={`absolute inset-0 rounded-[16px] sm:rounded-[20px] p-2 lg:p-3 xl:p-4 flex flex-col justify-between select-none [transform:rotateY(0deg)] [backface-visibility:hidden] overflow-hidden backdrop-blur-md transition-all duration-300 ${
      isDarkMode
        ? 'bg-[#15151A]/95 text-white border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)]'
        : 'bg-white/95 text-neutral-900 border border-black/10 shadow-[0_20px_50px_rgba(0,0,0,0.14)]'
    } ${
      isHovered
        ? isDarkMode
          ? 'ring-1 ring-white/30'
          : 'ring-1 ring-[#7B1427]/30'
        : ''
    }`}>
      {/* Specular Glare Tracking Mouse */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-[inherit]"
        style={{
          opacity: isHovered ? 0.38 : 0,
          background: `radial-gradient(circle 260px at ${glarePos.x}px ${glarePos.y}px, rgba(255, 255, 255, 0.45), transparent 75%)`,
        }}
      />

      {/* Inner Ornamental Hairline Border */}
      <div 
        aria-hidden="true" 
        className="pointer-events-none absolute inset-1.5 sm:inset-2 rounded-[12px] sm:rounded-[15px] border border-black/5 dark:border-white/10"
      />

      {/* Giant Suit Watermark in Background */}
      <div 
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center select-none overflow-hidden"
      >
        <span className={`text-5xl sm:text-6xl font-serif leading-none opacity-[0.03] dark:opacity-[0.05] ${suitColor}`}>
          {pillar.suit}
        </span>
      </div>

      {/* Top Header: Category Tag, Full Title & Royal Rank/Suit */}
      <div className="flex items-start justify-between relative z-10 gap-1 lg:gap-2 pb-1 lg:pb-2 border-b border-black/5 dark:border-white/10">
        <div className="flex flex-col pr-1">
          <span className={`text-[7.5px] sm:text-[8px] font-mono uppercase tracking-[0.18em] font-medium ${
            isDarkMode ? 'text-white/45' : 'text-neutral-400'
          }`}>
            {pillar.tag}
          </span>
          <h4 className={`text-[11px] sm:text-[12px] lg:text-[12.5px] font-display font-bold tracking-tight uppercase mt-1 leading-snug whitespace-normal ${
            isDarkMode ? 'text-white' : 'text-neutral-900'
          }`}>
            {pillar.title}
          </h4>
        </div>

        {/* Top-Right Rank & Suit */}
        <div className="flex flex-col items-center leading-none shrink-0 pt-0.5">
          <span className={`font-serif font-black text-sm sm:text-base tracking-tight ${suitColor}`}>
            {pillar.rank}
          </span>
          <span className={`text-[9.5px] sm:text-[10px] mt-0.5 ${suitColor}`}>
            {pillar.suit}
          </span>
        </div>
      </div>

      {/* Center Capabilities: Evenly distributed to match taller playing card proportions */}
      <div className="flex-1 flex flex-col justify-evenly py-1 lg:py-2 relative z-10 gap-0.5 lg:gap-1 xl:gap-2">
        {pillar.features.map((feat, idx) => (
          <div key={idx} className="relative group/item">
            <div className="flex items-center justify-between text-[10px] lg:text-[11px] font-medium leading-snug relative z-10">
              <span className={`transition-colors whitespace-normal leading-tight xl:leading-snug ${
                isDarkMode ? 'text-white/85 group-hover/item:text-white' : 'text-neutral-700 group-hover/item:text-black'
              }`}>
                {feat}
              </span>
            </div>
            {/* Lusion Dotted Leader Line */}
            <div 
              aria-hidden="true" 
              className="w-full border-b border-dotted border-black/15 dark:border-white/15 mt-0.5 xl:mt-1.5"
            />
          </div>
        ))}
      </div>

      {/* Bottom Corner Rank & Suit (Classic Playing Card Symmetry) */}
      <div className="hidden md:flex items-end justify-between relative z-10 pt-1">
        <div className="flex flex-col items-center leading-none rotate-180 opacity-85">
          <span className={`font-serif font-black text-xs sm:text-sm tracking-tight ${suitColor}`}>
            {pillar.rank}
          </span>
          <span className={`text-[8.5px] sm:text-[9px] mt-0.5 ${suitColor}`}>
            {pillar.suit}
          </span>
        </div>
        <span className={`text-[7.5px] font-mono uppercase tracking-[0.18em] opacity-40 ${
          isDarkMode ? 'text-white' : 'text-neutral-500'
        }`}>
          {pillar.tag}
        </span>
      </div>
    </div>
  );
};

const ScatterCard: React.FC<ScatterCardProps> = ({
  pillar,
  index,
  totalCards,
  scrollYProgress,
  targetX,
  targetY,
  targetRotateZ,
  initialRotateZ,
  cardWidth,
  cardHeight,
  time,
  isDesktop,
  isTablet,
  isDarkMode,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  // Staggered flight triggers: cards peel off sequentially from the deck
  const startProgress = 0.05 + index * 0.055;
  const endProgress = Math.min(startProgress + 0.25, 0.68);

  // Smooth scroll transformations matching Lusion's math
  // X: from 0 (center deck) to targetX (spread across vacant width)
  const rawX = useTransform(
    scrollYProgress,
    [startProgress, endProgress * 0.8, endProgress],
    [0, targetX * 1.02, targetX]
  );

  // Y: from 0 to targetY (alternating arc offsets)
  const rawY = useTransform(
    scrollYProgress,
    [startProgress, endProgress * 0.6, endProgress],
    [0, targetY - 18, targetY]
  );

  // 3D Flip: RotateY from 180deg (face down showing back) to 0deg (face up showing front)
  // with backInOut overshoot (-12deg snap)
  const rawRotateY = useTransform(
    scrollYProgress,
    [startProgress, endProgress * 0.65, endProgress],
    [180, -12, 0]
  );

  // Fan Z-rotation: transitions from initial deck angle to final spread fan angle
  const rawRotateZ = useTransform(
    scrollYProgress,
    [startProgress, endProgress * 0.75, endProgress],
    [initialRotateZ, initialRotateZ * 1.25, targetRotateZ]
  );

  // Scale from 0.92 to 1.0
  const rawScale = useTransform(
    scrollYProgress,
    [startProgress, endProgress * 0.6, endProgress],
    [0.92, 1.02, 1]
  );

  // Smooth spring physics
  const springConfig = { damping: 24, stiffness: 200, mass: 0.6 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothRotateY = useSpring(rawRotateY, springConfig);
  const smoothRotateZ = useSpring(rawRotateZ, springConfig);
  const smoothScale = useSpring(rawScale, springConfig);

  // Lusion Signature Balloon Floating Wave (Up-and-Down Effect)
  const hover = useSpring(0, springConfig);
  useEffect(() => { hover.set(isHovered ? 1 : 0); }, [isHovered, hover]);
  const floatY = useTransform(() =>
    Math.sin(time.get() * 2.2 + index * 1.1) * 12 * (1 - hover.get()) - 24 * hover.get()
  );
  const floatRotation = useTransform(() =>
    Math.cos(time.get() * 1.6 + index * 1.1) * 1.5 * (1 - hover.get())
  );

  const shadowScale = useTransform(floatY, [-24, -12, 12], [1.4, 1.08, 0.92]);
  const shadowOpacity = useTransform(floatY, [-24, -12, 12], [0.95, 0.47, 0.23]);
  const shadowY = useTransform(hover, [0, 1], [0, 14]);

  // Controlled hover zoom: 1.4x on desktop, 1.25x on tablet, 1.15x on mobile
  const hoverScale = isDesktop ? 1.4 : isTablet ? 1.25 : 1.15;

  // Inward margin compensation when zoomed so outer cards never clip screen edges
  const hoverShiftX = isDesktop
    ? index === 0 ? 40 : index === 5 ? -40 : index === 1 ? 16 : index === 4 ? -16 : 0
    : 0;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setGlarePos({ x, y });

    // Interactive 3D tilt tracking mouse cursor
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const tiltX = -((y - centerY) / centerY) * 12;
    const tiltY = ((x - centerX) / centerX) * 12;
    setTilt({ x: tiltX, y: tiltY });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0 });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        x: smoothX,
        y: smoothY,
        rotateY: isHovered ? tilt.y : smoothRotateY,
        rotateX: isHovered ? tilt.x : 0,
        rotateZ: isHovered ? 0 : smoothRotateZ,
        scale: smoothScale,
        zIndex: isHovered ? 100 : 10 + index,
        transformPerspective: 1400,
        transformStyle: 'preserve-3d',
      }}
      data-card-sound="true"
      className="absolute cursor-pointer will-change-transform transform-gpu select-none"
    >
      {/* Inner motion container: executes 2x Zoom, Inward Edge Shift, and Balloon Wave independently */}
      <motion.div
        animate={{
          x: isHovered ? hoverShiftX : 0,
          scale: isHovered ? hoverScale : 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 280,
          damping: 24,
          mass: 0.6,
        }}
        style={{
          y: floatY,
          rotateZ: floatRotation,
          width: `${cardWidth}px`,
          height: `${cardHeight}px`,
          transformStyle: 'preserve-3d',
          transformOrigin: 'center center',
        }}
        className="relative"
      >
        {/* Dynamic Floor Shadow responding to balloon height & hover expansion */}
        <motion.div
          aria-hidden="true"
          className="absolute -bottom-3 inset-x-2 h-7 rounded-[22px] bg-black/45 dark:bg-black/95 blur-xl pointer-events-none"
          style={{ scale: shadowScale, opacity: shadowOpacity, y: shadowY }}
        />

        {/* Slender Playing Card Container */}
        <div className="w-full h-full [transform-style:preserve-3d]">
          <PlayingCardBack isDarkMode={isDarkMode} />
          <PlayingCardFront
            pillar={pillar}
            isHovered={isHovered}
            glarePos={glarePos}
            isDarkMode={isDarkMode}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};

export const WhyChooseUs: React.FC<WhyChooseUsProps> = ({ isDarkMode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Real-time animation ticker for the balloon floating wave effect
  const time = useMotionValue(0);
  useEffect(() => {
    if (!containerRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = performance.now();
    return animateWhileVisible(containerRef.current, now => {
      time.set(time.get() + Math.min(50, now - last) / 1000);
      last = now;
    });
  }, [time]);

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Clean full spellings across all pillars (no abbreviations, no buzzwords)
  const pillars: PillarItem[] = [
    {
      id: 'foundation',
      rank: 'A',
      suit: '✦',
      isRedSuit: true,
      tag: 'Design',
      title: 'Design-First Approach',
      features: [
        'Custom Brand Look',
        'Clean Fonts & Colors',
        'Clean Page Layouts',
        'Clear Brand Story',
      ],
    },
    {
      id: 'architecture',
      rank: 'K',
      suit: '♠',
      isRedSuit: false,
      tag: 'Code',
      title: 'Fast Modern Code',
      features: [
        'React & TypeScript Code',
        'Clean Styling & Setup',
        'Optimised for Speed',
        'Ready to Grow',
      ],
    },
    {
      id: 'visuals',
      rank: 'Q',
      suit: '◈',
      isRedSuit: true,
      tag: 'Motion & 3D',
      title: 'Custom 3D & Motion',
      features: [
        'Studio-Quality 3D',
        'Smooth Animations',
        'Scroll Effects',
        'Interactive Pages',
      ],
    },
    {
      id: 'craft',
      rank: 'J',
      suit: '♥',
      isRedSuit: true,
      tag: 'Quality',
      title: 'Attention to Detail',
      features: [
        'Clean, Open Layouts',
        'Smooth Motion',
        'Easy-to-Read Text',
        'Sharp on Every Screen',
      ],
    },
    {
      id: 'bespoke',
      rank: '10',
      suit: '▲',
      isRedSuit: false,
      tag: 'Custom',
      title: 'Built From Scratch',
      features: [
        'No Copy-Paste Templates',
        'Lightweight, performance-focused development',
        'Built to Get Clients',
        'Real Results',
      ],
    },
    {
      id: 'partnership',
      rank: '9',
      suit: '♣',
      isRedSuit: false,
      tag: 'Teamwork',
      title: 'Talk Straight to the Team',
      features: [
        'Work Directly With Our Designers and Developers',
        'No Middlemen',
        'Fast, Clear Updates',
      ],
    },
  ];

  const totalCards = pillars.length;

  // Reserve enough space for multiline benefits as the cards spread out.
  const isDesktop = windowSize.width >= 1024;
  const isTablet = windowSize.width >= 768 && windowSize.width < 1024;

  let cardWidth: number;
  let cardHeight: number;
  let targetCoords: { x: number; y: number; rotateZ: number }[];

  if (isDesktop) {
    // Desktop: Utilize full available width up to 1500px with safe 48px padding
    const availableWidth = Math.min(windowSize.width - 48, 1500);
    
    // Balanced gap formula: 16px–24px gap between every card
    const gap = Math.max(Math.floor(availableWidth * 0.016), 16);
    // Slender, proportional card width: ~180px (compact and refined)
    cardWidth = Math.min(Math.floor((availableWidth - 5 * gap) / 6), 182);
    // Increased vertical card length (~305px) while keeping width unchanged
    cardHeight = Math.max(Math.floor(cardWidth * 1.68), 275);

    const stepX = cardWidth + gap;

    targetCoords = pillars.map((_, i) => {
      const t = i - 2.5; // -2.5, -1.5, -0.5, 0.5, 1.5, 2.5
      const x = t * stepX;
      // Controlled subtle alternating Y offset (±10px) + gentle parabolic arc:
      const y = (i % 2 === 0 ? 10 : -10) + (t * t) * 2;
      // Controlled fan tilt so corners stay well within safe clearance zones
      const rotateZ = t * 1.8;
      return { x, y, rotateZ };
    });
  } else if (isTablet) {
    const availableWidth = windowSize.width - 32;
    const gap = 12;
    cardWidth = Math.min(Math.floor((availableWidth - 5 * gap) / 6), 132);
    cardHeight = Math.max(Math.floor(cardWidth * 1.68), 265);
    const stepX = cardWidth + gap;

    targetCoords = pillars.map((_, i) => {
      const t = i - 2.5;
      const x = t * stepX;
      const y = (i % 2 === 0 ? 8 : -8) + (t * t) * 1.8;
      const rotateZ = t * 1.6;
      return { x, y, rotateZ };
    });
  } else {
    // Mobile (< 768px): 2 columns x 3 rows sized to fit any phone viewport height cleanly
    const maxRowHeight = Math.floor((windowSize.height - 210) / 3);
    cardHeight = Math.min(Math.max(maxRowHeight, 192), 228);
    cardWidth = Math.min(Math.floor((windowSize.width - 44) / 2), 152);

    const xSpan = Math.floor(cardWidth / 2 + 8);
    const ySpan = cardHeight + 12;

    targetCoords = [
      { x: -xSpan, y: -ySpan, rotateZ: -2.5 },
      { x: xSpan,  y: -ySpan, rotateZ: 2.5 },
      { x: -xSpan, y: 0,      rotateZ: -1.2 },
      { x: xSpan,  y: 0,      rotateZ: 1.2 },
      { x: -xSpan, y: ySpan,  rotateZ: -1.8 },
      { x: xSpan,  y: ySpan,  rotateZ: 1.8 },
    ];
  }

  // Realistic playing card deck initial rotation pile
  const initialDeckRotations = [-8, -5, -2, 2, 5, 8];

  return (
    <section 
      ref={containerRef}
      className={`relative h-[220vh] sm:h-[240vh] border-t transition-colors duration-700 overflow-x-clip bg-transparent ${
        isDarkMode ? 'border-white/10 text-white' : 'border-black/5 text-ink-900'
      }`}
    >
      {/* Sticky Viewport Container: Pinned with generous top navbar clearance so heading comes full in the frame */}
      <div className="sticky top-0 h-[100dvh] max-md:min-h-[800px] w-full flex flex-col justify-between pt-20 sm:pt-24 pb-4 sm:pb-6 px-3 sm:px-6 md:px-8 overflow-visible">
        <div className="w-full max-w-[1500px] mx-auto h-full flex flex-col justify-between overflow-visible">
          
          {/* Centered Headline: Positioned cleanly below the floating navbar in full view */}
          <div className="relative z-20 text-center mb-1 sm:mb-2 pt-1 sm:pt-2">
            <h2 className={`text-2xl sm:text-3xl md:text-4xl lg:text-[44px] font-display font-medium tracking-tight leading-snug transition-colors ${
              isDarkMode ? 'text-white' : 'text-ink-900'
            }`}>
              Why Brands Choose{' '}
              <KineticText
                text="The Fabri."
                className={`font-serif italic font-bold transition-colors ${
                  isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                }`}
              />
            </h2>
          </div>

          {/* Central 3D Stage: Lusion Full-Width Playing Cards Scatter, Balloon Bobbing & 3D Flip */}
          <div className="relative w-full flex-1 flex items-center justify-center my-auto min-h-[300px] md:min-h-[340px] overflow-visible">
            <div className="relative w-full h-full flex items-center justify-center [perspective:1400px] overflow-visible">
              {pillars.map((pillar, index) => (
                <ScatterCard
                  key={pillar.id}
                  pillar={pillar}
                  index={index}
                  totalCards={totalCards}
                  scrollYProgress={scrollYProgress}
                  targetX={targetCoords[index].x}
                  targetY={targetCoords[index].y}
                  targetRotateZ={targetCoords[index].rotateZ}
                  initialRotateZ={initialDeckRotations[index]}
                  cardWidth={cardWidth}
                  cardHeight={cardHeight}
                  time={time}
                  isDesktop={isDesktop}
                  isTablet={isTablet}
                  isDarkMode={isDarkMode}
                />
              ))}
            </div>
          </div>

          {/* Clean minimal footer spacer */}
          <div className="h-1 w-full" />

        </div>
      </div>
    </section>
  );
};
