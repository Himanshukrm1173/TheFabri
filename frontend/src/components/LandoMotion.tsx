import { useStudioMotion } from '../utils/motion'
import { animateWhileVisible } from '../utils/visibleAnimation';
import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·+';

/**
 * High-speed character-scramble hook inspired by landonorris.com telemetry tags.
 * Locks characters left-to-right while keeping spaces intact and respecting reduced motion.
 */
export function useTextScramble(text: string, trigger: boolean | number = true): string {
  const reduced = useStudioMotion();
  const [output, setOutput] = useState(text);

  useEffect(() => {
    if (!trigger) {
      setOutput(text);
      return;
    }

    if (reduced) {
      setOutput(text);
      return;
    }

    let frameId = 0;
    const duration = 520;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const lockedCount = Math.floor(progress * text.length);

      let next = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ' || ch === '·' || ch === '/' || ch === '&') {
          next += ch;
        } else if (i < lockedCount) {
          next += ch;
        } else {
          next += SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        }
      }
      setOutput(next);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setOutput(text);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [text, trigger, reduced]);

  return output;
}

interface ScrambleTextProps {
  text: string;
  active?: boolean;
  className?: string;
}

/**
 * Scrambles text into place when active/visible and re-triggers cleanly on hover.
 */
export const ScrambleText: React.FC<ScrambleTextProps> = ({ text, active = true, className = '' }) => {
  const [hoverTick, setHoverTick] = useState(0);
  const display = useTextScramble(text, active ? hoverTick + 1 : false);

  return (
    <span
      onMouseEnter={() => setHoverTick((n) => n + 1)}
      className={className}
    >
      {display}
    </span>
  );
};

interface RollingTextProps {
  text: string;
  className?: string;
  active?: boolean;
}

/**
 * Dual-track vertical character roll on hover (uses CSS group-hover or local hover).
 */
export const RollingText: React.FC<RollingTextProps> = ({ text, className = '', active }) => {
  const [localHover, setLocalHover] = useState(false);
  const isRolled = !useStudioMotion() && (active !== undefined ? active : localHover);

  return (
    <span
      onMouseEnter={() => setLocalHover(true)}
      onMouseLeave={() => setLocalHover(false)}
      className={`relative inline-flex overflow-hidden leading-[1.2] ${className}`}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {text.split('').map((char, idx) => (
          <span
            key={idx}
            className="inline-block motion-reduce:!transform-none"
            style={{
              textShadow: '0 1.25em 0 currentColor',
              transform: isRolled ? 'translateY(-1.25em)' : 'translateY(0)',
              transitionProperty: 'transform',
              transitionDuration: '440ms',
              transitionDelay: `${Math.min(idx * 12, 180)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          >
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </span>
    </span>
  );
};

interface ClipRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

/**
 * Editorial baseline mask slide-up reveal inspired by landonorris.com typography choreography.
 * Observes the unshifted outer wrapper so IntersectionObserver always fires reliably.
 */
export const ClipReveal: React.FC<ClipRevealProps> = ({ children, delay = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.02 });
  const reduced = useStudioMotion();

  return (
    <div ref={ref} className={className}>
      <motion.div
        initial={{ y: 26, opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
        animate={
          reduced || isInView
            ? { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }
            : { y: 26, opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }
        }
        transition={{
          duration: reduced ? 0 : 0.72,
          delay: reduced ? 0 : delay,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

interface SignatureDrawProps {
  isDarkMode: boolean;
  className?: string;
}

/**
 * Hand-drawn studio signature SVG stroke animation that draws on scroll and re-inks on hover.
 */
export const SignatureDraw: React.FC<SignatureDrawProps> = ({ isDarkMode, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const [drawKey, setDrawKey] = useState(0);

  const primaryStroke = isDarkMode ? '#D92638' : '#7B1427';
  const goldStroke = isDarkMode ? '#D4AF6A' : '#9A7B3E';

  return (
    <div
      ref={ref}
      onMouseEnter={() => setDrawKey((k) => k + 1)}
      title="The Fabri Signature"
      className={`inline-flex flex-col items-center cursor-pointer select-none ${className}`}
    >
      <svg
        key={drawKey}
        viewBox="0 0 240 68"
        fill="none"
        className="w-40 sm:w-48 h-auto overflow-visible"
        aria-label="The Fabri handwritten signature"
      >
        {/* Calligraphic "the fabri" continuous flourish */}
        <motion.path
          d="M16 42 C 20 18, 28 10, 30 34 C 31 44, 24 46, 36 32 C 44 22, 48 22, 46 38 C 46 44, 54 34, 62 28 C 68 24, 66 38, 74 36 C 84 34, 96 14, 102 12 C 106 11, 92 48, 88 56 C 86 60, 96 36, 110 30 C 118 26, 114 42, 124 38 C 132 35, 134 24, 140 28 C 145 31, 138 42, 148 38 C 156 35, 162 14, 166 12 C 169 10, 158 42, 168 38 C 176 35, 178 26, 186 28 C 192 30, 188 40, 198 36 C 204 34, 208 26, 212 34"
          stroke={primaryStroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0.2 }}
          animate={inView ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.2 }}
          transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Dynamic motorsport-inspired underline swoosh */}
        <motion.path
          d="M 28 54 Q 124 42 222 50"
          stroke={goldStroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={inView ? { pathLength: 1, opacity: 0.9 } : { pathLength: 0, opacity: 0 }}
          transition={{ duration: 0.75, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
        {/* Accent studio dot */}
        <motion.circle
          cx="224"
          cy="34"
          r="2.6"
          fill={goldStroke}
          initial={{ scale: 0, opacity: 0 }}
          animate={inView ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
          transition={{ duration: 0.35, delay: 1.15, type: 'spring', stiffness: 420, damping: 18 }}
        />
      </svg>
    </div>
  );
};

interface LiquidBlobRevealCanvasProps {
  isDarkMode: boolean;
  isHovered: boolean;
  pointer: { x: number; y: number };
}

/**
 * Cursor-reactive liquid metaball mask + topographic contour canvas inspired by landonorris.com.
 * Sweeping the cursor parts the dark editorial veil with organic morphing blobs & glowing contour rims.
 */
export const LiquidBlobRevealCanvas: React.FC<LiquidBlobRevealCanvasProps> = ({
  isDarkMode,
  isHovered,
  pointer,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(isHovered);
  const pointerRef = useRef(pointer);
  const isDarkRef = useRef(isDarkMode);

  useEffect(() => {
    hoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    pointerRef.current = pointer;
  }, [pointer]);

  useEffect(() => {
    isDarkRef.current = isDarkMode;
  }, [isDarkMode]);

  const reduced = useStudioMotion();
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (reduced) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }

    const trailCount = 7;
    const trail = Array.from({ length: trailCount }, () => ({ x: 0, y: 0, r: 0 }));
    let revealStrength = 0;
    let last = performance.now();

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now * 0.001;

      const dpr = canvas.width / Math.max(1, canvas.clientWidth || 1);
      const w = canvas.width;
      const h = canvas.height;

      const targetStrength = hoveredRef.current ? 1 : 0;
      revealStrength += (targetStrength - revealStrength) * (1 - Math.exp(-dt / (hoveredRef.current ? 0.16 : 0.45)));

      const px = pointerRef.current.x * dpr;
      const py = pointerRef.current.y * dpr;

      if (hoveredRef.current && trail[0].r < 2) {
        for (let i = 0; i < trailCount; i++) {
          trail[i].x = px;
          trail[i].y = py;
        }
      }

      // Smooth organic spring chain for trailing liquid droplets
      trail[0].x += (px - trail[0].x) * (1 - Math.exp(-dt / 0.06));
      trail[0].y += (py - trail[0].y) * (1 - Math.exp(-dt / 0.06));
      trail[0].r = (92 * dpr) * revealStrength;

      for (let i = 1; i < trailCount; i++) {
        const prev = trail[i - 1];
        const lag = 0.055 + i * 0.022;
        trail[i].x += (prev.x - trail[i].x) * (1 - Math.exp(-dt / lag));
        trail[i].y += (prev.y - trail[i].y) * (1 - Math.exp(-dt / lag));
        const falloff = 1 - i / (trailCount + 1);
        trail[i].r = (76 * dpr) * falloff * revealStrength;
      }

      ctx.clearRect(0, 0, w, h);

      // 1. Subtle atmospheric veil + faint topographic contour arcs
      ctx.save();
      ctx.fillStyle = isDarkRef.current ? 'rgba(11, 11, 13, 0.46)' : 'rgba(14, 14, 18, 0.34)';
      ctx.fillRect(0, 0, w, h);

      // Subtle topographic contour rings drifting gently across the veil
      ctx.strokeStyle = isDarkRef.current ? 'rgba(212, 175, 106, 0.08)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1 * dpr;
      for (let ring = 0; ring < 4; ring++) {
        ctx.beginPath();
        const yBase = h * (0.22 + ring * 0.18);
        for (let x = 0; x <= w; x += 28 * dpr) {
          const wave =
            Math.sin(x * 0.004 + t * 0.65 + ring * 1.1) * 18 * dpr +
            Math.cos(x * 0.008 - t * 0.4 + ring) * 8 * dpr;
          if (x === 0) ctx.moveTo(x, yBase + wave);
          else ctx.lineTo(x, yBase + wave);
        }
        ctx.stroke();
      }

      // 2. Carve organic wobbling liquid blob mask around cursor & trail
      if (revealStrength > 0.01) {
        ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < trailCount; i++) {
          const node = trail[i];
          if (node.r <= 1) continue;
          const grad = ctx.createRadialGradient(node.x, node.y, node.r * 0.15, node.x, node.y, node.r);
          grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
          grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.88)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;

          ctx.beginPath();
          const steps = 18;
          for (let s = 0; s <= steps; s++) {
            const ang = (s / steps) * Math.PI * 2;
            const wobble =
              1 +
              0.14 * Math.sin(ang * 3 + t * 3.2 + i) +
              0.08 * Math.cos(ang * 5 - t * 2.4 + i * 1.7);
            const rx = node.x + Math.cos(ang) * node.r * wobble;
            const ry = node.y + Math.sin(ang) * node.r * wobble;
            if (s === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Draw luminous crimson + champagne-gold contour ring around active liquid blob
      if (revealStrength > 0.02) {
        ctx.save();
        const lead = trail[0];
        ctx.strokeStyle = isDarkRef.current
          ? `rgba(217, 38, 56, ${0.55 * revealStrength})`
          : `rgba(212, 175, 106, ${0.65 * revealStrength})`;
        ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath();
        const steps = 28;
        for (let s = 0; s <= steps; s++) {
          const ang = (s / steps) * Math.PI * 2;
          const wobble =
            1 +
            0.14 * Math.sin(ang * 3 + t * 3.2) +
            0.08 * Math.cos(ang * 5 - t * 2.4);
          const rx = lead.x + Math.cos(ang) * lead.r * 0.84 * wobble;
          const ry = lead.y + Math.sin(ang) * lead.r * 0.84 * wobble;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    const stop = animateWhileVisible(canvas, draw);

    return () => {
      stop();
      ro.disconnect();
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[15] w-full h-full"
    />
  );
};
