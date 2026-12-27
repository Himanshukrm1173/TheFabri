import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FabriLogo } from './FabriLogo';
import { dissolve } from '../utils/inquiryDust';

interface StudioPreloaderProps {
  isDarkMode?: boolean;
  tagline?: string;
  ready?: boolean;
  dismiss?: () => void;
}

export const StudioPreloader: React.FC<StudioPreloaderProps> = ({
  isDarkMode: darkProp,
  tagline = 'Ideas into Extraordinary',
  ready = true,
  dismiss,
}) => {
  const isDarkMode =
    darkProp ?? (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
  const cardRef = useRef<HTMLDivElement>(null);
  const dustLayerRef = useRef<HTMLDivElement>(null);
  const disposeDust = useRef<(() => void) | undefined>(undefined);

  const [progress, setProgress] = useState(0);
  const [snapping, setSnapping] = useState(false);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  const startDissolve = React.useCallback(() => {
    if (snapping) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dismiss?.();
      return;
    }
    const card = cardRef.current;
    const layer = dustLayerRef.current;
    if (!card || !layer) {
      dismiss?.();
      return;
    }
    setSnapping(true);
    disposeDust.current = dissolve(
      card,
      layer,
      isDarkMode,
      () => dismiss?.(),
      { sweep: 1.4, duration: 2.25, cornerRadius: 0, dismissOnResize: false }
    );
  }, [snapping, dismiss, isDarkMode]);

  useEffect(() => {
    if (snapping) return;
    const start = performance.now();
    const duration = 1150;
    let rafId = 0;
    let triggerTimer = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const isReady = readyRef.current;
      const pct = isReady ? Math.round(eased * 100) : Math.min(92, Math.round(eased * 92));
      setProgress(pct);
      if (t < 1 || !isReady) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        triggerTimer = window.setTimeout(() => startDissolve(), 120);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(triggerTimer);
    };
  }, [snapping, startDissolve]);

  useEffect(() => {
    return () => {
      disposeDust.current?.();
      disposeDust.current = undefined;
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[200] select-none ${
        snapping ? 'pointer-events-none' : 'cursor-pointer'
      }`}
      onClick={() => {
        if (!snapping) {
          setProgress(100);
          startDissolve();
        }
      }}
    >
      {/* Up to 1,048,576 GPU-generated WebGL2 dust fragments above the eroding preloader screen */}
      <div
        ref={dustLayerRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none z-50"
      />

      {/* Eroding Fullscreen Preloader Plate (sliced identically to Let's Talk modal) */}
      <div
        ref={cardRef}
        inert={snapping}
        className={`relative z-10 w-full h-full flex flex-col justify-between p-6 sm:p-12 transition-colors duration-300 ${
          isDarkMode ? 'bg-[#0B0B0D] text-[#F4F3EF]' : 'bg-white text-[#111111]'
        }`}
      >
        {/* Top bar */}
        <div
          className={`flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.22em] ${
            isDarkMode ? 'text-white/45' : 'text-black/45'
          }`}
        >
          <span>The Fabri</span>
          <span>{tagline}</span>
        </div>

        {/* Center Emblem + Architectural Counter */}
        <div className="flex flex-col items-center justify-center gap-6">
          <motion.div
            data-dust-outline="true"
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
              data-dust-outline="true"
              className={`w-48 sm:w-64 h-[1.5px] rounded-full overflow-hidden mt-4 mx-auto ${
                isDarkMode ? 'bg-white/10' : 'bg-black/10'
              }`}
            >
              <div
                className={`h-full origin-left ${
                  isDarkMode
                    ? 'bg-gradient-to-r from-[#D92638] via-[#D4AF6A] to-white'
                    : 'bg-gradient-to-r from-[#7B1427] via-[#9A7B3E] to-[#111111]'
                }`}
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div
          className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[11px] font-mono ${
            isDarkMode ? 'text-white/35' : 'text-black/40'
          }`}
        >
          <span>Websites · 3D Motion · AI Images · AI Videos</span>
          <span>Tap anywhere to skip</span>
        </div>
      </div>
    </div>
  );
};
