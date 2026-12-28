import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';

interface ArchitecturalGridProps {
  isDarkMode: boolean;
}

/**
 * Museum-grade architectural design lines, scroll-drawn margin thread,
 * rotating registration crosshairs, and live pointer/scroll telemetry HUD (desktop >= lg).
 */
export const ArchitecturalGrid: React.FC<ArchitecturalGridProps> = ({ isDarkMode }) => {
  const { scrollY, scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });
  const scrollVel = useVelocity(scrollY);
  const crossRotate = useTransform(smoothProgress, [0, 1], [0, 180]);

  const [nearTop, setNearTop] = useState(true);
  const [pct, setPct] = useState(0);
  const [vel, setVel] = useState(0);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let shown = true;
    const updateVisibility = () => {
      const next = scrollY.get() < innerHeight*.25;
      if (next !== shown) setNearTop(shown = next);
    };
    updateVisibility();
    const unsubY = scrollY.on('change',updateVisibility);
    const unsub = scrollYProgress.on('change', (v) => {
      if (shown && window.innerWidth >= 1024) setPct(Math.round(v * 100));
    });
    const unsubVel = scrollVel.on('change', (v) => {
      if (shown && window.innerWidth >= 1280) setVel(Math.min(999, Math.round(Math.abs(v) * 0.12)));
    });
    let lastReadout = -Infinity;
    const onMove = (e: MouseEvent) => {
      if (e.timeStamp-lastReadout < 50) return;
      lastReadout = e.timeStamp;
      if (shown && window.innerWidth >= 1280) setCoords({ x: Math.round(e.clientX), y: Math.round(e.clientY) });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      unsubY();
      unsub();
      unsubVel();
      window.removeEventListener('mousemove', onMove);
    };
  }, [scrollY, scrollYProgress, scrollVel]);

  const lineClass = isDarkMode ? 'bg-white/[0.06]' : 'bg-black/[0.06]';
  const crossClass = isDarkMode ? 'text-white/25' : 'text-black/25';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[15] overflow-hidden"
    >
      {/* Left & Right Architectural Margin Hairlines */}
      <div className={`absolute top-0 bottom-0 left-2 lg:left-8 w-[1px] transition-colors duration-700 ${lineClass}`} />
      <div className={`absolute top-0 bottom-0 right-2 lg:right-8 w-[1px] transition-colors duration-700 ${lineClass}`} />

      {/* Center Subtle Guide Thread */}
      <div
        className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] transition-colors duration-700 opacity-40 ${lineClass}`}
      />

      {/* Precision Fine Ruler Ticks along Left Margin */}
      <div className="flex flex-col justify-between absolute left-[2px] lg:left-[26px] top-[14%] bottom-[14%] w-3 opacity-35">
        {Array.from({ length: 13 }).map((_, idx) => (
          <span
            key={idx}
            className={`block h-[1px] transition-colors ${
              idx % 3 === 0 ? 'w-3' : 'w-1.5'
            } ${isDarkMode ? 'bg-[#D4AF6A]/45' : 'bg-[#7B1427]/35'}`}
          />
        ))}
      </div>

      {/* Scroll-Drawn Living Accent Line on Left Margin */}
      <motion.div
        style={{ willChange: "transform", scaleY: smoothProgress, transformOrigin: 'top' }}
        className={`absolute top-0 left-2 lg:left-8 w-[1.5px] h-full ${
          isDarkMode
            ? 'bg-gradient-to-b from-[#D92638] via-[#D4AF6A] to-[#D92638]/40'
            : 'bg-gradient-to-b from-[#7B1427] via-[#9A7B3E] to-[#7B1427]/40'
        }`}
      />

      {/* Rotating Scroll-Linked Registration Crosshairs (+) */}
      {[28, 52, 76].map((topPct) => (
        <React.Fragment key={topPct}>
          <motion.span
            style={{ top: `${topPct}%`, willChange: "transform", rotate: crossRotate }}
            className={`absolute left-[4px] lg:left-[27px] -translate-y-1/2 font-mono text-[11px] leading-none transition-colors ${crossClass}`}
          >
            +
          </motion.span>
          <motion.span
            style={{ top: `${topPct}%`, willChange: "transform", rotate: crossRotate }}
            className={`absolute right-[4px] lg:right-[27px] -translate-y-1/2 font-mono text-[11px] leading-none transition-colors ${crossClass}`}
          >
            +
          </motion.span>
        </React.Fragment>
      ))}

      {/* Bottom-Left Live Scroll Ring, Momentum & Pointer Coordinates HUD */}
      <div
        style={{opacity:nearTop ? 1 : 0}}
        className={`hidden lg:flex fixed bottom-6 left-20 studio-hud items-center gap-3 text-[10px] font-mono tracking-wider transition-colors duration-500 ${
          isDarkMode ? 'text-white/45' : 'text-black/45'
        }`}
      >
        <div className="relative w-7 h-7 flex items-center justify-center">
          <svg className="w-7 h-7 -rotate-90" viewBox="0 0 28 28">
            <circle
              cx="14"
              cy="14"
              r="11"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1.2"
            />
            <motion.circle
              cx="14"
              cy="14"
              r="11"
              fill="none"
              stroke={isDarkMode ? '#D4AF6A' : '#7B1427'}
              strokeWidth="1.5"
              strokeLinecap="round"
              style={{ pathLength: smoothProgress }}
            />
          </svg>
          <span className="absolute text-[8px] tabular-nums font-semibold">
            {String(pct).padStart(2, '0')}
          </span>
        </div>

        <span className="tabular-nums hidden xl:inline">
          X {String(coords.x).padStart(4, '0')} · Y {String(coords.y).padStart(4, '0')} · V {String(vel).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
};
