import { Silk } from './Silk'
import React from 'react';
import { motion } from 'framer-motion';

// Write to the rim alone, without rerendering the entire card for each event.
export function moveRim(card: HTMLElement, x: number, y: number) {
  const rim = card.querySelector<HTMLElement>('[data-card-rim]');
  rim?.style.setProperty('--rim-x', x+'px');
  rim?.style.setProperty('--rim-y', y+'px');
}

interface CardOrnamentsProps {
  isDarkMode: boolean;
  isHovered?: boolean;
  accent?: 'crimson' | 'gold';
  trackPointer?: boolean;
}

/**
 * Architectural corner registration brackets, subtle lattice dots, cursor-tracking
 * chromatic rim glow, and sweeping glass sheen across studio cards.
 */
export const CardOrnaments: React.FC<CardOrnamentsProps> = ({
  isDarkMode,
  isHovered = false,
  accent = 'crimson',
  trackPointer,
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
      {trackPointer && (
        <div data-card-rim
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] p-[1.5px] transition-opacity duration-300"
          style={{
            opacity: isHovered ? 1 : 0,
            background: isDarkMode
              ? `radial-gradient(260px circle at var(--rim-x, -300px) var(--rim-y, -300px), rgba(212, 175, 106, 0.85), rgba(217, 38, 56, 0.55) 45%, transparent 75%)`
              : `radial-gradient(260px circle at var(--rim-x, -300px) var(--rim-y, -300px), rgba(123, 20, 39, 0.72), rgba(154, 123, 62, 0.45) 45%, transparent 75%)`,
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
    <div aria-hidden="true" className="silk-divider" style={{ opacity: isDarkMode ? .95 : .75 }}>
      <Silk />
    </div>
  );
};
