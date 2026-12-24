import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  useInView,
} from 'framer-motion';
import { KineticText } from './KineticText';
import {
  useTextScramble,
  ClipReveal,
  SignatureDraw,
  LiquidBlobRevealCanvas,
} from './LandoMotion';
import { CardOrnaments } from './CardDecor';
import { ArrowUpRight } from 'lucide-react';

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
  const [visualGlare, setVisualGlare] = useState({ x: 0, y: 0 });

  // Scroll-driven parallax for the visual canvas image
  const { scrollYProgress } = useScroll({
    target: visualCardRef,
    offset: ['start end', 'end start'],
  });
  const imageParallaxY = useSpring(
    useTransform(scrollYProgress, [0, 1], [-18, 18]),
    { stiffness: 140, damping: 24 }
  );

  // 3D Tilt for Visual Canvas Card
  const vMouseX = useMotionValue(0);
  const vMouseY = useMotionValue(0);
  const vSpring = { stiffness: 200, damping: 24, mass: 0.6 };
  const vRotateX = useSpring(useTransform(vMouseY, [-0.5, 0.5], [6, -6]), vSpring);
  const vRotateY = useSpring(useTransform(vMouseX, [-0.5, 0.5], [-6, 6]), vSpring);
  const vScale = useSpring(visualHovered ? 1.02 : 1, vSpring);

  const pillars: PillarData[] = [
    {
      num: '01',
      tag: 'DESIGN & CODE',
      title: 'Design and Code Together',
      description:
        'Good brands need more than copy-paste templates. We build every site from scratch so every click feels smooth and clear.',
    },
    {
      num: '02',
      tag: 'AI VIDEO & 3D MOTION',
      title: 'AI Images, Videos and 3D Motion',
      description:
        'We make 3D visuals, smooth animations, AI images and videos that show off your product in the best light.',
    },
    {
      num: '03',
      tag: 'SPEED & QUALITY',
      title: 'Fast, Reliable Delivery',
      description:
        'Great ideas only work when they are built well. We make sure your site loads fast, reads clearly, and works on every screen.',
    },
  ];

  const handleVisualMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!visualCardRef.current) return;
    const rect = visualCardRef.current.getBoundingClientRect();
    vMouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    vMouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    setVisualGlare({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleVisualLeave = () => {
    setVisualHovered(false);
    vMouseX.set(0);
    vMouseY.set(0);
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
      {/* Subtle Ambient Accent Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 right-0 w-[460px] h-[460px] rounded-full blur-3xl transition-colors duration-700 ${
          isDarkMode ? 'bg-[#D92638]/10' : 'bg-[#7B1427]/6'
        }`}
      />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Centered Editorial Heading & Description */}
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

          <p
            className={`text-base sm:text-lg md:text-xl font-normal leading-relaxed max-w-2xl mx-auto mb-6 transition-colors ${
              isDarkMode ? 'text-neutral-300' : 'text-ink-600'
            }`}
          >
            The Fabri is an independent design and tech studio. We work with founders and growing brands to build websites, AI images, videos and identities people actually remember.
          </p>

          <div
            className={`w-12 h-[1.5px] mx-auto mb-5 transition-colors ${
              isDarkMode ? 'bg-[#D92638]/70' : 'bg-[#7B1427]/60'
            }`}
          />

          <p
            className={`text-xs sm:text-sm leading-relaxed font-sans font-normal max-w-xl mx-auto transition-colors ${
              isDarkMode ? 'text-neutral-400' : 'text-ink-500'
            }`}
          >
            &ldquo;We Don&apos;t Just Create. We Make It Matter.&rdquo; — from clear words and clean design to fast, reliable code.
          </p>

          <SignatureDraw isDarkMode={isDarkMode} className="mt-4" />
        </motion.div>

        {/* Editorial Showcase: Centered Wide 3D Visual + Symmetrical 3-Column Pillars */}
        <div className="flex flex-col gap-8 sm:gap-10 mb-20">
          {/* Centered Wide Visual Canvas Card */}
          <motion.div
            ref={visualCardRef}
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={
              headerInView
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 36, scale: 0.96 }
            }
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-4xl mx-auto"
            style={{ perspective: 1200 }}
          >
            <motion.div
              data-card-sound="true"
              onClick={onStartProject}
              onMouseMove={handleVisualMove}
              onMouseEnter={() => setVisualHovered(true)}
              onMouseLeave={handleVisualLeave}
              style={{
                rotateX: vRotateX,
                rotateY: vRotateY,
                scale: vScale,
                transformStyle: 'preserve-3d',
              }}
              className={`group relative rounded-3xl overflow-hidden aspect-[16/9] flex items-center justify-center cursor-pointer select-none transition-colors duration-500 will-change-transform transform-gpu border ${
                isDarkMode
                  ? 'bg-[#151518] border-white/15 hover:border-[#D92638]/50 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)]'
                  : 'bg-ink-900 border-black/10 hover:border-[#7B1427]/40 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.22)]'
              }`}
            >
              {/* Counter-Parallax Studio Visual */}
              <motion.img
                src="/assets/film.webp"
                alt="The Fabri Creative Studio Space"
                style={{ y: imageParallaxY }}
                className={`w-full h-[112%] object-cover object-center transition-transform duration-700 ease-out opacity-95 ${
                  visualHovered ? 'scale-108 saturate-115 contrast-105' : 'scale-102'
                }`}
              />

              {/* Lando-style Organic Liquid Blob Mask & Topographic Contour Canvas */}
              <LiquidBlobRevealCanvas
                isDarkMode={isDarkMode}
                isHovered={visualHovered}
                pointer={visualGlare}
              />

              {/* Cursor-Tracking Specular Glare */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
                style={{
                  opacity: visualHovered ? 0.38 : 0,
                  background: `radial-gradient(circle 340px at ${visualGlare.x}px ${visualGlare.y}px, rgba(255,255,255,0.32), transparent 75%)`,
                }}
              />

              {/* Dark Atmospheric Vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/20 pointer-events-none z-10" />

              {/* Decorative Corner Registration Marks & Sheen */}
              <div className="pointer-events-none absolute inset-0 z-20">
                <CardOrnaments isDarkMode={true} isHovered={visualHovered} accent="gold" pointerPos={visualGlare} />
              </div>

              {/* Top Action Arrow */}
              <div
                className="absolute top-4 right-4 z-20 flex items-center justify-end"
                style={{ transform: 'translateZ(20px)' }}
              >
                <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-md border border-white/35 flex items-center justify-center text-white group-hover:bg-white group-hover:text-black group-hover:border-white transition-all duration-300 group-hover:scale-110">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>

              {/* Bottom Caption with Sliding Arrow */}
              <div
                className="absolute bottom-6 left-6 right-6 z-20"
                style={{ transform: 'translateZ(24px)' }}
              >
                <div className="flex items-center overflow-hidden">
                  <span
                    className={`inline-block font-mono font-bold text-[#D92638] transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      visualHovered
                        ? 'w-5 opacity-100 translate-x-0 mr-1.5'
                        : 'w-0 opacity-0 -translate-x-3 mr-0'
                    }`}
                  >
                    →
                  </span>
                  <p className="text-base sm:text-lg font-display text-white font-medium leading-snug">
                    Engineering memorable emotion through code, motion, and form.
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Three Liquid Glass Manifesto Pillars in a Classy 3-Column Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {pillars.map((pillar, idx) => (
              <LusionPillarCard
                key={pillar.num}
                pillar={pillar}
                index={idx}
                isDarkMode={isDarkMode}
                onStartProject={onStartProject}
              />
            ))}
          </div>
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
          <button
            type="button"
            onClick={onStartProject}
            className="mt-4 inline-flex items-center gap-2 font-medium text-[#7B1427] dark:text-[#ff7986] hover:underline underline-offset-4"
          >
            Tell us what you’re building <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};
