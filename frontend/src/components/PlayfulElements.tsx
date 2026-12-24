import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion';

const STUDIO_QUIPS = [
  'Pixels aligned ✓',
  'Zero templates harmed',
  'Fueled by espresso',
  '60fps or bust',
  'Boop! Nice click',
];

/**
 * Playful cursor-tracking Studio Eyes ("Studio Watchers")
 * Fills the open header space with a fun, tactile micro-interaction.
 */
export const StudioWatchers: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const boxRef = useRef<HTMLButtonElement>(null);
  const [quipIndex, setQuipIndex] = useState(0);
  const [wink, setWink] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pupilX = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.4 });
  const pupilY = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.4 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!boxRef.current) return;
      const rect = boxRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(5.5, Math.hypot(dx, dy) / 32);
      rawX.set(Math.cos(angle) * dist);
      rawY.set(Math.sin(angle) * dist);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [rawX, rawY]);

  const handleBoop = () => {
    setWink(true);
    setQuipIndex((prev) => (prev + 1) % STUDIO_QUIPS.length);
    window.setTimeout(() => setWink(false), 260);
  };

  return (
    <motion.button
      ref={boxRef}
      type="button"
      onClick={handleBoop}
      whileHover={{ scale: 1.04, rotate: -1 }}
      whileTap={{ scale: 0.94, rotate: 2 }}
      data-card-sound="true"
      aria-label="Interactive studio eyes"
      className={`apple-glass-pill group inline-flex items-center gap-3.5 px-4 py-2.5 rounded-full select-none cursor-pointer transition-colors ${
        isDarkMode ? 'text-white' : 'text-ink-900'
      }`}
    >
      {/* Pair of Cursor-Tracking Eyes */}
      <div className="flex items-center gap-1.5">
        {[0, 1].map((eye) => (
          <motion.div
            key={eye}
            animate={
              eye === 1 && wink
                ? { scaleY: 0.15 }
                : { scaleY: [1, 1, 0.12, 1, 1] }
            }
            transition={
              eye === 1 && wink
                ? { duration: 0.18 }
                : { duration: 4.5, repeat: Infinity, repeatDelay: 2.5, times: [0, 0.48, 0.5, 0.52, 1] }
            }
            className={`w-7 h-7 rounded-full flex items-center justify-center border ${
              isDarkMode
                ? 'bg-[#F4F3EF] border-white/30'
                : 'bg-white border-black/15 shadow-inner'
            }`}
          >
            <motion.div
              style={{ x: pupilX, y: pupilY }}
              className={`w-3 h-3 rounded-full relative ${
                isDarkMode ? 'bg-[#0B0B0D]' : 'bg-[#111111]'
              }`}
            >
              <span className="absolute top-0.5 left-0.5 w-1 h-1 rounded-full bg-white" />
            </motion.div>
          </motion.div>
        ))}
      </div>

      {/* Rotating Playful Quip */}
      <div className="text-left min-w-[138px]">
        <AnimatePresence mode="wait">
          <motion.span
            key={quipIndex}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="block text-[11px] font-mono font-medium tracking-tight"
          >
            {STUDIO_QUIPS[quipIndex]}
          </motion.span>
        </AnimatePresence>
      </div>
    </motion.button>
  );
};

interface Spark {
  id: number;
  x: number;
  symbol: string;
}

/**
 * Playful bouncing "Send Good Vibes" pill with floating particle sparks.
 */
export const StudioVibeSpark: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const [count, setCount] = useState(0);
  const [sparks, setSparks] = useState<Spark[]>([]);

  const handleClick = () => {
    setCount((c) => c + 1);
    const symbols = ['✦', '⚡', '★', '♥'];
    const id = Date.now() + Math.random();
    const newSparks: Spark[] = Array.from({ length: 3 }, (_, i) => ({
      id: id + i,
      x: (Math.random() - 0.5) * 64,
      symbol: symbols[Math.floor(Math.random() * symbols.length)],
    }));
    setSparks((prev) => [...prev.slice(-9), ...newSparks]);
  };

  return (
    <div className="relative inline-flex items-center">
      <AnimatePresence>
        {sparks.map((s) => (
          <motion.span
            key={s.id}
            initial={{ opacity: 1, y: 0, x: s.x * 0.2, scale: 0.7 }}
            animate={{ opacity: 0, y: -56, x: s.x, scale: 1.25, rotate: 20 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            onAnimationComplete={() =>
              setSparks((prev) => prev.filter((item) => item.id !== s.id))
            }
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 -top-2 text-sm font-bold ${
              isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]'
            }`}
          >
            {s.symbol}
          </motion.span>
        ))}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={handleClick}
        whileHover={{ scale: 1.05, rotate: 1.5 }}
        whileTap={{ scale: 0.9, rotate: -2 }}
        data-card-sound="true"
        className={`apple-glass-pill inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full text-xs font-mono cursor-pointer select-none ${
          isDarkMode ? 'text-white' : 'text-ink-900'
        }`}
      >
        <motion.span
          animate={{ rotate: [0, 12, -10, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.5 }}
          className={isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]'}
        >
          ✦
        </motion.span>
        <span>{count === 0 ? 'Tap for Good Vibes' : `Good Vibes ×${count}`}</span>
      </motion.button>
    </div>
  );
};
