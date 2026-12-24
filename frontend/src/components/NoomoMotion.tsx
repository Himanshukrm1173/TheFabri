import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useScroll, useTransform } from 'framer-motion';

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

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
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
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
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

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left - 110);
    y.set(e.clientY - rect.top - 110);
  };

  return (
    <div
      onMouseEnter={handleMove}
      onMouseMove={handleMove}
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
