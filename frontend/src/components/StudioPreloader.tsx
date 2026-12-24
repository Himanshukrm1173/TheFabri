import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FabriLogo } from './FabriLogo';

interface StudioPreloaderProps {
  isDarkMode?: boolean;
  tagline: string;
  onReady: () => void;
}

export const StudioPreloader: React.FC<StudioPreloaderProps> = ({ isDarkMode = false, tagline, onReady }) => {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(() =>
    window.matchMedia('(max-width: 767px), (prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (done) {
      // Start the Cinema intro as the curtain lifts, including when it is skipped.
      onReady();
      return;
    }
    const start = performance.now();
    const duration = 1150;
    let rafId = 0;
    let finishTimer = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out cubic counter
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishTimer = window.setTimeout(() => setDone(true), 160);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(finishTimer);
    };
  }, [done, onReady]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          onClick={() => setDone(true)}
          initial={{ opacity: 1 }}
          exit={{
            clipPath: 'inset(0 0 100% 0)',
            transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1] },
          }}
          style={{ clipPath: 'inset(0 0 0% 0)' }}
          className={`fixed inset-0 z-[200] flex flex-col justify-between p-6 sm:p-12 cursor-pointer select-none transition-colors duration-300 ${
            isDarkMode ? 'bg-[#0B0B0D] text-[#F4F3EF]' : 'bg-white text-[#111111]'
          }`}
        >
          {/* Top bar */}
          <div
            className={`flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.22em] ${
              isDarkMode ? 'text-white/45' : 'text-black/45'
            }`}
          >
            <span>The Fabri Studio</span>
            <span>{tagline}</span>
          </div>

          {/* Center Emblem + Architectural Counter */}
          <div className="flex flex-col items-center justify-center gap-6">
            <motion.div
              animate={{ rotate: [0, 90, 180], scale: [0.95, 1.04, 1] }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className={`relative w-16 h-16 rounded-full border flex items-center justify-center ${
                isDarkMode ? 'border-white/15' : 'border-black/15'
              }`}
            >
              <motion.span
                animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0, 0.4] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className={`absolute inset-0 rounded-full border ${
                  isDarkMode ? 'border-[#D4AF6A]/45' : 'border-[#7B1427]/40'
                }`}
              />
              <FabriLogo className={`w-7 h-7 ${isDarkMode ? 'text-white' : 'text-[#111111]'}`} />
            </motion.div>

            <div className="text-center">
              <div className="font-display text-5xl sm:text-7xl font-medium tracking-tight tabular-nums">
                {String(progress).padStart(3, '0')}
                <span
                  className={`text-2xl sm:text-3xl ml-1 ${
                    isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]'
                  }`}
                >
                  %
                </span>
              </div>
              <div
                className={`w-48 sm:w-64 h-[1.5px] rounded-full overflow-hidden mt-4 mx-auto ${
                  isDarkMode ? 'bg-white/10' : 'bg-black/10'
                }`}
              >
                <div
                  className={`h-full transition-all duration-75 ${
                    isDarkMode
                      ? 'bg-gradient-to-r from-[#D92638] via-[#D4AF6A] to-white'
                      : 'bg-gradient-to-r from-[#7B1427] via-[#9A7B3E] to-[#111111]'
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Bottom */}
          <div
            className={`flex items-center justify-between text-[11px] font-mono ${
              isDarkMode ? 'text-white/35' : 'text-black/40'
            }`}
          >
            <span>Websites · 3D Motion · AI Images · AI Videos</span>
            <span>Tap anywhere to skip</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
