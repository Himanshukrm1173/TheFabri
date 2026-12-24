import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

interface ArchitecturalGridProps {
  isDarkMode: boolean;
}

/**
 * Museum-grade architectural design lines, scroll-drawn margin thread,
 * and live pointer/scroll telemetry HUD (desktop >= lg).
 */
export const ArchitecturalGrid: React.FC<ArchitecturalGridProps> = ({ isDarkMode }) => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });

  const [pct, setPct] = useState(0);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const unsub = scrollYProgress.on('change', (v) => {
      setPct(Math.round(v * 100));
    });
    const onMove = (e: MouseEvent) => {
      setCoords({ x: Math.round(e.clientX), y: Math.round(e.clientY) });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      unsub();
      window.removeEventListener('mousemove', onMove);
    };
  }, [scrollYProgress]);

  const lineClass = isDarkMode ? 'bg-white/[0.06]' : 'bg-black/[0.06]';
  const crossClass = isDarkMode ? 'text-white/25' : 'text-black/25';

  return (
    <div
      aria-hidden="true"
      className="hidden lg:block fixed inset-0 pointer-events-none z-[15] overflow-hidden"
    >
      {/* Left & Right Architectural Margin Hairlines */}
      <div className={`absolute top-0 bottom-0 left-8 w-[1px] transition-colors duration-700 ${lineClass}`} />
      <div className={`absolute top-0 bottom-0 right-8 w-[1px] transition-colors duration-700 ${lineClass}`} />

      {/* Center Subtle Guide Thread */}
      <div
        className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] transition-colors duration-700 opacity-40 ${lineClass}`}
      />

      {/* Scroll-Drawn Living Accent Line on Left Margin */}
      <motion.div
        style={{ scaleY: smoothProgress, transformOrigin: 'top' }}
        className={`absolute top-0 left-8 w-[1.5px] h-full ${
          isDarkMode
            ? 'bg-gradient-to-b from-[#D92638] via-[#D4AF6A] to-[#D92638]/40'
            : 'bg-gradient-to-b from-[#7B1427] via-[#9A7B3E] to-[#7B1427]/40'
        }`}
      />

      {/* Architectural Intersection Crosshairs (+) */}
      {[28, 52, 76].map((topPct) => (
        <React.Fragment key={topPct}>
          <span
            style={{ top: `${topPct}%` }}
            className={`absolute left-[27px] -translate-y-1/2 font-mono text-[11px] leading-none transition-colors ${crossClass}`}
          >
            +
          </span>
          <span
            style={{ top: `${topPct}%` }}
            className={`absolute right-[27px] -translate-y-1/2 font-mono text-[11px] leading-none transition-colors ${crossClass}`}
          >
            +
          </span>
        </React.Fragment>
      ))}

      {/* Bottom-Left Live Scroll Ring & Pointer Coordinates HUD */}
      <div
        className={`fixed bottom-5 left-12 flex items-center gap-3 text-[10px] font-mono tracking-wider transition-colors duration-500 ${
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
          X {String(coords.x).padStart(4, '0')} · Y {String(coords.y).padStart(4, '0')}
        </span>
      </div>
    </div>
  );
};
