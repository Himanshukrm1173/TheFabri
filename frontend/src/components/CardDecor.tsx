import React from 'react';
import { motion } from 'framer-motion';

interface CardOrnamentsProps {
  isDarkMode: boolean;
  isHovered?: boolean;
  accent?: 'crimson' | 'gold';
  pointerPos?: { x: number; y: number };
}

/**
 * Architectural corner registration brackets, subtle lattice dots, cursor-tracking
 * chromatic rim glow, and sweeping glass sheen across studio cards.
 */
export const CardOrnaments: React.FC<CardOrnamentsProps> = ({
  isDarkMode,
  isHovered = false,
  accent = 'crimson',
  pointerPos,
}) => {
  const cornerColor =
    accent === 'gold'
      ? isDarkMode
        ? 'border-[#D4AF6A]/65'
        : 'border-[#9A7B3E]/55'
      : isDarkMode
      ? 'border-[#D92638]/65'
      : 'border-[#7B1427]/55';

  const subtleCorner = isDarkMode ? 'border-white/15' : 'border-black/10';
  const activeBorder = isHovered ? cornerColor : subtleCorner;

  return (
    <>
      {/* Lusion Cursor-Tracking Chromatic Border Glow */}
      {pointerPos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] p-[1.5px] transition-opacity duration-300"
          style={{
            opacity: isHovered ? 1 : 0,
            background: isDarkMode
              ? `radial-gradient(260px circle at ${pointerPos.x}px ${pointerPos.y}px, rgba(212, 175, 106, 0.85), rgba(217, 38, 56, 0.55) 45%, transparent 75%)`
              : `radial-gradient(260px circle at ${pointerPos.x}px ${pointerPos.y}px, rgba(123, 20, 39, 0.72), rgba(154, 123, 62, 0.45) 45%, transparent 75%)`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            maskComposite: 'exclude',
          }}
        />
      )}

      {/* Subtle architectural dot matrix in top-right */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 right-0 w-32 h-32 opacity-25 transition-opacity duration-500 ${
          isHovered ? 'opacity-45' : 'opacity-15'
        }`}
        style={{
          backgroundImage: `radial-gradient(${
            isDarkMode ? 'rgba(212,175,106,0.45)' : 'rgba(123,20,39,0.35)'
          } 1px, transparent 1px)`,
          backgroundSize: '10px 10px',
          maskImage: 'radial-gradient(circle at top right, black 0%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at top right, black 0%, transparent 72%)',
        }}
      />

      {/* Diagonal glass sheen on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit]"
      >
        <div className="fabri-card-sheen w-full h-full" />
      </div>

      {/* Animated corner registration L-brackets */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3.5 left-3.5 w-3 h-3 border-t border-l rounded-tl-[4px] transition-all duration-400 ${activeBorder} ${
          isHovered ? 'translate-x-0.5 translate-y-0.5 scale-110' : ''
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3.5 right-3.5 w-3 h-3 border-t border-r rounded-tr-[4px] transition-all duration-400 ${activeBorder} ${
          isHovered ? '-translate-x-0.5 translate-y-0.5 scale-110' : ''
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3.5 left-3.5 w-3 h-3 border-b border-l rounded-bl-[4px] transition-all duration-400 ${activeBorder} ${
          isHovered ? 'translate-x-0.5 -translate-y-0.5 scale-110' : ''
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3.5 right-3.5 w-3 h-3 border-b border-r rounded-br-[4px] transition-all duration-400 ${activeBorder} ${
          isHovered ? '-translate-x-0.5 -translate-y-0.5 scale-110' : ''
        }`}
      />
    </>
  );
};

interface SectionFlowDividerProps {
  isDarkMode: boolean;
}

/**
 * Smooth scroll-drawn architectural bridge between major sections so transitions
 * feel continuous rather than abrupt border cuts.
 */
export const SectionFlowDivider: React.FC<SectionFlowDividerProps> = ({ isDarkMode }) => {
  return (
    <div
      aria-hidden="true"
      className="relative max-w-[1400px] mx-auto px-6 md:px-12 py-3 flex items-center justify-center pointer-events-none select-none overflow-hidden"
    >
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-full h-px origin-center ${
          isDarkMode
            ? 'bg-gradient-to-r from-transparent via-white/15 to-transparent'
            : 'bg-gradient-to-r from-transparent via-black/12 to-transparent'
        }`}
      >
        <motion.span
          initial={{ left: '-12%', opacity: 0 }}
          whileInView={{ left: '112%', opacity: [0, 1, 0] }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute top-1/2 -translate-y-1/2 w-24 h-[1.5px] blur-[0.5px] ${
            isDarkMode
              ? 'bg-gradient-to-r from-transparent via-[#D4AF6A] to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#7B1427] to-transparent'
          }`}
        />
      </motion.div>

      {/* Subtle architectural quarter-ticks */}
      <span className={`absolute left-[25%] text-[9px] font-mono ${isDarkMode ? 'text-white/20' : 'text-black/20'}`}>+</span>
      <span className={`absolute right-[25%] text-[9px] font-mono ${isDarkMode ? 'text-white/20' : 'text-black/20'}`}>+</span>

      <motion.span
        initial={{ scale: 0, rotate: 0, opacity: 0 }}
        whileInView={{ scale: 1, rotate: 225, opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.7, delay: 0.18, type: 'spring', stiffness: 260, damping: 20 }}
        className={`absolute w-2.5 h-2.5 border ${
          isDarkMode
            ? 'bg-[#0B0B0D] border-[#D4AF6A]/75 shadow-[0_0_12px_rgba(212,175,106,0.35)]'
            : 'bg-white border-[#7B1427]/65 shadow-[0_0_10px_rgba(123,20,39,0.2)]'
        }`}
      />
    </div>
  );
};
