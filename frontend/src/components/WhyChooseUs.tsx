import { useSectionProgress } from '../utils/sectionProgress'
import { useStudioMotion, motionReduced } from '../utils/motion'
import { animateWhileVisible } from '../utils/visibleAnimation';
import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, useSpring, MotionValue } from 'framer-motion';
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
  items: string[];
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
  isSelected: boolean;
  onSelect: () => void;
  hoverShiftOverride?: number;
}

const PlayingCardBack: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => (
  <div 
    style={{
      transform: 'rotateY(180deg)',
      backfaceVisibility: 'hidden',
      WebkitBackfaceVisibility: 'hidden',
    }}
    className={`absolute inset-0 rounded-[16px] sm:rounded-[22px] overflow-hidden p-2 sm:p-3 flex flex-col items-center justify-between border select-none ${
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
  isDarkMode: boolean;
}> = ({ pillar, isHovered, isDarkMode }) => {
  const suitColor = pillar.isRedSuit
    ? isDarkMode ? 'text-[#DF3B4D]' : 'text-[#7B1427]'
    : isDarkMode ? 'text-[#D4AF6A]' : 'text-[#181617]';

  const headerRow = (
    <div className="flex items-center justify-between gap-1.5 sm:gap-2">
      <span className={`font-display font-medium text-[10px] sm:text-[11px] lg:text-[13px] tracking-[0.04em] uppercase ${
        isDarkMode ? 'text-white' : 'text-[#151314]'
      }`}>
        {pillar.tag}
      </span>
      <span className={`inline-flex items-baseline gap-0.5 font-serif font-bold text-[13px] sm:text-[17px] lg:text-[19px] leading-none shrink-0 ${suitColor}`}>
        <span>{pillar.rank}</span>
        <span className="text-[9px] sm:text-[11px]">{pillar.suit}</span>
      </span>
    </div>
  );

  return (
    <div
      style={{
        transform: 'rotateY(0deg) translateZ(1px)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      className={`absolute inset-0 rounded-[16px] sm:rounded-[20px] p-2.5 lg:p-3 flex flex-col justify-between select-none overflow-hidden transition-all duration-300 ${
      isDarkMode
        ? 'bg-[#141318] text-[#FAF7F2] border border-white/14 shadow-[0_18px_42px_rgba(0,0,0,0.82)]'
        : 'bg-[#FCFBF8] text-[#151314] border border-black/[0.08] shadow-[0_16px_38px_rgba(20,16,14,0.09)]'
    } ${
      isHovered
        ? isDarkMode
          ? 'ring-1 ring-[#D4AF6A]/40 border-white/25'
          : 'ring-1 ring-[#7B1427]/30 border-[#7B1427]/20'
        : ''
    }`}>
      {/* GPU Specular Glare + Holographic Foil Sheen driven via CSS vars (zero React re-renders) */}
      <div
        aria-hidden="true"
        className={`awwwards-foil pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-[inherit] ${
          isHovered ? 'opacity-45' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-[inherit]"
        style={{
          opacity: isHovered ? 0.34 : 0,
          background: 'radial-gradient(240px circle at var(--mx, 50%) var(--my, 35%), rgba(255, 252, 245, 0.42), transparent 75%)',
        }}
      />

      {/* Top Row: Category Title Left + Signature Rank/Suit Right */}
      <div className="relative z-10">
        {headerRow}
      </div>

      {/* Dotted-Divided Capability Rows */}
      <ul className="relative z-10 my-auto py-0.5 sm:py-2 flex flex-col">
        {pillar.items.map((line, i) => (
          <li
            key={line}
            className={`text-left text-[10.5px] lg:text-[11.5px] leading-[1.25] sm:leading-snug py-[3px] lg:py-1.5 border-b border-dotted last:border-b-0 ${
              isDarkMode
                ? 'border-white/18'
                : 'border-black/15'
            } ${
              i === 0
                ? isDarkMode ? 'text-white font-medium' : 'text-[#151314] font-medium'
                : isDarkMode ? 'text-white/75' : 'text-[#3B3637]'
            }`}
          >
            {line}
          </li>
        ))}
      </ul>

      {/* Mirrored 180°-Inverted Footer Matching Playing-Card Symmetry */}
      <div className="relative z-10 rotate-180 opacity-90" aria-hidden="true">
        {headerRow}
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
  isSelected,
  onSelect,
  hoverShiftOverride = 0,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const active = isHovered || isSelected;
  const cardRef = useRef<HTMLDivElement>(null);
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltSpring = { damping: 24, stiffness: 260, mass: 0.5 };
  const smoothTiltX = useSpring(rawTiltX, tiltSpring);
  const smoothTiltY = useSpring(rawTiltY, tiltSpring);

  // Staggered flight triggers: cards peel off sequentially from the deck
  const startProgress = 0.04 + index * 0.05;
  const flight = useTransform(scrollYProgress, [startProgress, startProgress + .24], [0, 1]);

  // Smooth scroll transformations matching Lusion's math
  // X: from 0 (center deck) to targetX (spread across vacant width)
  const smoothX = useTransform(
    flight,
    [0, 0.8, 1],
    [0, targetX * 1.02, targetX]
  );

  // Y: from 0 to targetY (alternating arc offsets)
  const smoothY = useTransform(
    flight,
    [0, 0.6, 1],
    [0, targetY - 18, targetY]
  );

  // 3D Flip: RotateY from 180deg (face down showing back) to 0deg (face up showing front)
  // with backInOut overshoot (-12deg snap)
  const smoothRotateY = useTransform(
    flight,
    [0, 0.65, 1],
    [180, -12, 0]
  );

  // Fan Z-rotation: transitions from initial deck angle to final spread fan angle
  const smoothRotateZ = useTransform(
    flight,
    [0, 0.75, 1],
    [initialRotateZ, initialRotateZ * 1.25, targetRotateZ]
  );

  // Scale from 0.92 to 1.0
  const smoothScale = useTransform(
    flight,
    [0, 0.6, 1],
    [0.92, 1.02, 1]
  );

  // Smooth spring physics
  const springConfig = { damping: 24, stiffness: 200, mass: 0.6 };

  // Lusion Signature Balloon Floating Wave (Up-and-Down Effect)
  const hover = useSpring(0, springConfig);
  useEffect(() => { hover.set(active ? 1 : 0); }, [active, hover]);
  const floatY = useTransform(() =>
    Math.sin(time.get() * 2.2 + index * 1.1) * (isDesktop ? 12 : 4) * (1 - hover.get()) - (isDesktop ? 24 : 10) * hover.get()
  );
  const floatRotation = useTransform(() =>
    Math.cos(time.get() * 1.6 + index * 1.1) * (isDesktop ? 1.5 : 0.7) * (1 - hover.get())
  );

  const shadowScale = useTransform(floatY, [-24, -12, 12], [1.4, 1.08, 0.92]);
  const shadowOpacity = useTransform(floatY, [-24, -12, 12], [0.95, 0.47, 0.23]);
  const shadowY = useTransform(hover, [0, 1], [0, 14]);

  // Controlled hover/tap zoom: 1.4x on desktop, 1.25x on tablet, 1.22x on mobile
  const hoverScale = isDesktop ? 1.4 : isTablet ? 1.25 : 1.22;

  // Inward margin compensation when zoomed so outer cards never clip screen edges
  const hoverShiftX = isDesktop
    ? index === 0 ? 40 : index === 5 ? -40 : index === 1 ? 16 : index === 4 ? -16 : 0
    : hoverShiftOverride;

  const handleMouseMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current || e.pointerType !== 'mouse') return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cardRef.current.style.setProperty('--mx', `${x}px`);
    cardRef.current.style.setProperty('--my', `${y}px`);

    rawTiltX.set((.5 - y/rect.height) * 24);
    rawTiltY.set((x/rect.width - .5) * 24);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const displayRotateX = useTransform(() => (active ? smoothTiltX.get() : 0));
  const displayRotateY = useTransform(() => (active ? smoothTiltY.get() : smoothRotateY.get()));
  const displayRotateZ = useTransform(() => (active ? 0 : smoothRotateZ.get()));

  // A phone composites one flat surface per card. Swap the painted face only
  // while edge-on. The parent still performs the full perspective rotation.
  const compact = !isDesktop && !isTablet;
  // The two transforms share a centre. Compose them in the same order on
  // phones so the face and its shadow travel on one perspective plane.
  const selection = useSpring(0, { stiffness:280, damping:24, mass:.6 })
  useEffect(() => { selection.set(active ? 1 : 0) },[selection,active])
  const phoneTransform = useTransform(() => {
    if(!compact)return 'none'
    const zoom=selection.get()
    return [
      'perspective(1400px)',
      'translate3d('+smoothX.get()+'px,'+smoothY.get()+'px,0)',
      'scale('+smoothScale.get()+')',
      'rotateX('+displayRotateX.get()+'deg)',
      'rotateY('+displayRotateY.get()+'deg)',
      'rotateZ('+displayRotateZ.get()+'deg)',
      'translate('+hoverShiftX*zoom+'px,'+floatY.get()+'px)',
      'scale('+(1+(hoverScale-1)*zoom)+')',
      'rotateZ('+floatRotation.get()+'deg)'
    ].join(' ')
  })
  useEffect(() => {
    const node = cardRef.current!;
    if (!compact) return;
    let previous: boolean | undefined;
    const face = (angle: number) => {
      const back = angle > 90;
      if (previous !== back) node.toggleAttribute('data-back', back);
      previous = back;
    };
    face(displayRotateY.get());
    const off = displayRotateY.on('change', face);
    return () => { off(); node.removeAttribute('data-back'); };
  }, [compact, displayRotateY]);

  return (
    <motion.div
      ref={cardRef}
      data-flat-card={compact || undefined}
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail === 0 || window.matchMedia('(hover: none)').matches) {
          cardRef.current?.style.setProperty('--mx', `${Math.round(cardWidth * 0.35)}px`);
          cardRef.current?.style.setProperty('--my', `${Math.round(cardHeight * 0.25)}px`);
          onSelect();
        }
      }}
      role="button"
      aria-pressed={isSelected}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.currentTarget.click();
        }
      }}
      onBlur={handleMouseLeave}
      onPointerMove={handleMouseMove}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setIsHovered(true); }}
      onPointerLeave={handleMouseLeave}
      style={compact ? {
        transform: phoneTransform,
        zIndex: active ? 100 : 10 + index,
        transformStyle: 'flat',
      } : {
        x: smoothX,
        y: smoothY,
        rotateY: displayRotateY,
        rotateX: displayRotateX,
        rotateZ: displayRotateZ,
        scale: smoothScale,
        zIndex: active ? 100 : 10 + index,
        transformPerspective: 1400,
        transformStyle: compact ? 'flat' : 'preserve-3d',
      }}
      data-card-sound="true"
      className="absolute cursor-pointer will-change-transform transform-gpu select-none"
    >
      {/* Inner motion container: executes Zoom, Inward Edge Shift, and Balloon Wave independently */}
      <motion.div
        animate={compact ? undefined : {
          x: active ? hoverShiftX : 0,
          scale: active ? hoverScale : 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 280,
          damping: 24,
          mass: 0.6,
        }}
        style={{
          y: compact ? undefined : floatY,
          rotateZ: compact ? undefined : floatRotation,
          width: `${cardWidth}px`,
          height: `${cardHeight}px`,
          transformStyle: compact ? 'flat' : 'preserve-3d',
          transformOrigin: 'center center',
        }}
        className="relative"
      >
        {/* Dynamic Floor Shadow responding to balloon height & hover expansion */}
        <motion.div
          aria-hidden="true"
          className="absolute -bottom-3 inset-x-2 h-7 rounded-[22px] bg-[radial-gradient(ellipse,rgba(0,0,0,.48),transparent_72%)] pointer-events-none"
          style={{ willChange: compact ? "transform, opacity" : undefined, scale: shadowScale, opacity: shadowOpacity, y: shadowY }}
        />

        {/* Slender Playing Card Container */}
        <div className={`card-faces w-full h-full ${compact ? '' : '[transform-style:preserve-3d]'}`}>
          <PlayingCardBack isDarkMode={isDarkMode} />
          <PlayingCardFront
            pillar={pillar}
            isHovered={active}
            isDarkMode={isDarkMode}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};

export const WhyChooseUs: React.FC<WhyChooseUsProps> = ({ isDarkMode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Real-time animation ticker for the balloon floating wave effect
  const reduced = useStudioMotion();
  const time = useMotionValue(0);
  useEffect(() => {
    if (!containerRef.current || motionReduced()) return;
    let last = performance.now();
    return animateWhileVisible(containerRef.current, now => {
      time.set(time.get() + Math.min(50, now - last) / 1000);
      last = now;
    });
  }, [time, reduced]);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = viewportRef.current?.offsetHeight || window.innerHeight;
      setWindowSize(prev => prev.width === width && prev.height === height ? prev : { width, height });
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const scrollYProgress = useSectionProgress(containerRef, 0, 1);


  // One shared spring keeps the six flips in sync at any refresh rate.
  const deckProgress = useSpring(scrollYProgress, {
    stiffness: 260, damping: 26, mass: .55, restDelta: .0001, restSpeed: .001,
  });

  const pillars: PillarItem[] = [
    {
      id: 'brand', rank: 'A', suit: '✦', isRedSuit: true, tag: 'Design',
      items: [
        'Built Around Your Brand',
        'Tailored to Your Business',
        'Audience-First Strategy',
        'Goal-Driven Craft',
      ],
    },
    {
      id: 'creative', rank: 'K', suit: '♠', isRedSuit: false, tag: 'Visuals',
      items: [
        'Creative AI Solutions',
        'Product Imagery',
        'Brand Advertisements',
        'Bespoke Art Direction',
      ],
    },
    {
      id: 'contact', rank: 'Q', suit: '◈', isRedSuit: true, tag: 'Teamwork',
      items: [
        'Direct Communication',
        'Work with Creators',
        'Design & Dev Sync',
        'Zero Middlemen',
      ],
    },
    {
      id: 'cost', rank: 'J', suit: '♥', isRedSuit: true, tag: 'Quotes',
      items: [
        'Transparent Pricing',
        'Defined Project Scope',
        'Clear Timelines',
        'Upfront Cost Clarity',
      ],
    },
    {
      id: 'speed', rank: '10', suit: '▲', isRedSuit: false, tag: 'Speed',
      items: [
        'Performance-Focused',
        'Lightweight Builds',
        'Responsive Layouts',
        'Smooth Usability',
      ],
    },
    {
      id: 'support', rank: '9', suit: '♣', isRedSuit: false, tag: 'Websites',
      items: [
        '30 Days Free Support',
        'Post-Launch Care',
        'Technical Assistance',
        'Original Scope Covered',
      ],
    },
  ];

  // Respect reduced motion preference cleanly with a static accessible grid
  if (reduced) {
    return (
      <section ref={containerRef} className="px-5 py-16 max-w-6xl mx-auto text-ink-900 dark:text-white">
        <h2 className="text-center font-display text-3xl sm:text-5xl mb-10">Why Brands Choose <em className="font-serif-italic text-[#a9182a] dark:text-[#ff6979]">The Fabri.</em></h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pillars.map(pillar => (
            <article key={pillar.id} className="relative min-h-[260px]">
              <PlayingCardFront pillar={pillar} isDarkMode={isDarkMode} isHovered={false} />
            </article>
          ))}
        </div>
      </section>
    );
  }

  const totalCards = pillars.length;

  // Reserve enough space for multiline benefits as the cards spread out.
  const isDesktop = windowSize.width >= 1024;
  const isTablet = windowSize.width >= 940 && windowSize.width < 1024;
  const useThreeColumns = !isDesktop && !isTablet && windowSize.width >= 520;

  let cardWidth: number;
  let cardHeight: number;
  let targetCoords: { x: number; y: number; rotateZ: number; shiftX?: number }[];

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
  } else if (useThreeColumns) {
    // Wide phones and smaller tablets: 3 columns x 2 rows so cards fit comfortably within compact height
    const stageAvailH = Math.max(windowSize.height - 208, 410);
    cardHeight = Math.min(Math.floor((stageAvailH - 12) / 2), 196);
    cardWidth = Math.min(Math.floor((windowSize.width - 56) / 3), Math.round(cardHeight * 0.78), 156);
    const xSpan = cardWidth + 14;
    const ySpan = Math.floor(cardHeight / 2 + 10);

    targetCoords = [
      { x: -xSpan, y: -ySpan, rotateZ: -2.2, shiftX: 14 },
      { x: 0,      y: -ySpan, rotateZ: 0,    shiftX: 0 },
      { x: xSpan,  y: -ySpan, rotateZ: 2.2,  shiftX: -14 },
      { x: -xSpan, y: ySpan,  rotateZ: -1.8, shiftX: 14 },
      { x: 0,      y: ySpan,  rotateZ: 0,    shiftX: 0 },
      { x: xSpan,  y: ySpan,  rotateZ: 1.8,  shiftX: -14 },
    ];
  } else {
    // Narrow phones: 2 columns x 3 rows proportioned cleanly inside ANY mobile height
    const stageAvailH = Math.max(windowSize.height - 196, 576);
    const rowGap = 18;
    cardHeight = Math.min(Math.max(Math.floor((stageAvailH - 2 * rowGap) / 3), 132), 214);
    cardWidth = Math.min(Math.floor((windowSize.width - 36) / 2), Math.max(Math.round(cardHeight * 0.8), 144), 162);

    const xSpan = Math.floor(cardWidth / 2 + 7);
    const ySpan = cardHeight + rowGap;

    targetCoords = [
      { x: -xSpan, y: -ySpan, rotateZ: -2.4, shiftX: Math.round(xSpan * 0.35) },
      { x: xSpan,  y: -ySpan, rotateZ: 2.4,  shiftX: -Math.round(xSpan * 0.35) },
      { x: -xSpan, y: 0,      rotateZ: -1.1, shiftX: Math.round(xSpan * 0.35) },
      { x: xSpan,  y: 0,      rotateZ: 1.1,  shiftX: -Math.round(xSpan * 0.35) },
      { x: -xSpan, y: ySpan,  rotateZ: -1.8, shiftX: Math.round(xSpan * 0.35) },
      { x: xSpan,  y: ySpan,  rotateZ: 1.8,  shiftX: -Math.round(xSpan * 0.35) },
    ];
  }

  // Realistic playing card deck initial rotation pile
  const initialDeckRotations = [-8, -5, -2, 2, 5, 8];

  return (
    <section 
      ref={containerRef}
      data-deck=""
      onClick={() => setSelectedCardId(null)}
      className={`relative h-[168svh] min-h-[960px] sm:h-[180svh] border-t transition-colors duration-700 overflow-x-clip bg-transparent ${
        isDarkMode ? 'border-white/10 text-white' : 'border-black/5 text-ink-900'
      }`}
    >
      <div ref={viewportRef} aria-hidden="true" className="absolute invisible h-[100svh] pointer-events-none" />
      {/* Sticky Viewport Container: Pinned cleanly inside viewport with navbar clearance */}
      <div style={{ minHeight: isDesktop || isTablet ? 550 : useThreeColumns ? 638 : 772 }}
        className="sticky top-0 h-[100svh] w-full flex flex-col justify-between pt-[calc(5rem+env(safe-area-inset-top))] sm:pt-24 pb-3 sm:pb-6 px-3 sm:px-6 md:px-8 overflow-visible">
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
                  scrollYProgress={deckProgress}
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
                  isSelected={selectedCardId === pillar.id}
                  onSelect={() => setSelectedCardId(prev => prev === pillar.id ? null : pillar.id)}
                  hoverShiftOverride={targetCoords[index].shiftX ?? 0}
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
