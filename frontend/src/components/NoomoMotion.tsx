import React, { useRef } from 'react';
import { motion, MotionValue, useMotionValue, useReducedMotion, useSpring, useScroll, useTransform, useVelocity } from 'framer-motion';

interface MagneticPullProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

/**
 * Magnetic cursor attraction wrapper with elastic spring release.
 */
export const MagneticPull: React.FC<MagneticPullProps> = ({
  children,
  strength = 0.28,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 22, mass: 0.45 });
  const sy = useSpring(y, { stiffness: 260, damping: 22, mass: 0.45 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current || e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width * 0.5);
    const dy = e.clientY - (rect.top + rect.height * 0.5);
    x.set(dx * strength);
    y.set(dy * strength);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x: sx, y: sy }}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
};

interface LusionHoverSweepProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}

/**
 * Lusion-style cursor-origin liquid radial hover glow inside buttons & pills
 * without rendering any custom circle cursor.
 */
export const LusionHoverSweep: React.FC<LusionHoverSweepProps> = ({
  children,
  className = '',
  glowColor = 'rgba(212, 175, 106, 0.28)',
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 480, damping: 30, mass: 0.5 };
  const glowX = useSpring(x, spring);
  const glowY = useSpring(y, spring);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left - 110);
    y.set(e.clientY - rect.top - 110);
  };

  return (
    <div
      onPointerEnter={handleMove}
      onPointerMove={handleMove}
      className={`group/glow relative inline-block overflow-hidden rounded-full ${className}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-[220px] h-[220px] opacity-0 transition-opacity duration-300 motion-safe:group-hover/glow:opacity-100"
        style={{
          x: glowX,
          y: glowY,
          background: `radial-gradient(circle 110px, ${glowColor}, transparent 75%)`,
        }}
      />
    </div>
  );
};

interface ScrollDepthLayerProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

/**
 * Modular scroll-driven vertical depth offset for layered grid parallax.
 */
export const ScrollDepthLayer: React.FC<ScrollDepthLayerProps> = ({
  children,
  offset = 18,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const rawY = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const y = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.5 });

  return (
    <motion.div ref={ref} style={{ y }} className={`will-change-transform ${className}`}>
      {children}
    </motion.div>
  );
};

interface ScrubWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}

const ScrubWord: React.FC<ScrubWordProps> = ({ word, progress, range }) => {
  const opacity = useTransform(progress, range, [0.22, 1]);
  const y = useTransform(progress, range, [4, 0]);
  return (
    <span className="inline-block mr-[0.27em] overflow-hidden align-top">
      <motion.span style={{ opacity, y }} className="inline-block">
        {word}
      </motion.span>
    </span>
  );
};

interface ScrollWordRevealProps {
  text: string;
  className?: string;
}

/**
 * Scroll-scrubbed word-by-word luminance reveal inspired by lusion.co/about editorial storytelling.
 */
export const ScrollWordReveal: React.FC<ScrollWordRevealProps> = ({ text, className = '' }) => {
  const container = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: container,
    offset: ['start 88%', 'end 52%'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.5 });

  if (reduced) {
    return <p ref={container} className={className}>{text}</p>;
  }

  const words = text.split(/\s+/).filter(Boolean);
  const step = 1 / Math.max(words.length, 1);

  return (
    <p ref={container} className={className}>
      {words.map((word, index) => {
        const start = Math.max(0, index * step * 0.85);
        const end = Math.min(1, start + Math.max(step * 2.2, 0.14));
        return <ScrubWord key={`${word}-${index}`} word={word} progress={smooth} range={[start, end]} />;
      })}
    </p>
  );
};

interface VelocitySkewProps {
  children: React.ReactNode;
  maxSkew?: number;
  className?: string;
}

/**
 * Physical scroll-velocity inertia tilt matching lusion.co/about kinetic depth.
 */
export const VelocitySkew: React.FC<VelocitySkewProps> = ({
  children,
  maxSkew = 1.6,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const rawSkew = useTransform(scrollVelocity, [-1600, 1600], [-maxSkew, maxSkew]);
  const skewY = useSpring(rawSkew, { stiffness: 180, damping: 24, mass: 0.45 });

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div style={{ skewY }} className={`will-change-transform ${className}`}>
      {children}
    </motion.div>
  );
};
