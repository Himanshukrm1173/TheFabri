import React from 'react';
import { motion } from 'framer-motion';

interface KineticTextProps {
  text: string;
  className?: string;
}

export const KineticText: React.FC<KineticTextProps> = ({ text, className = '' }) => {
  // Split into words so that word-wrapping remains natural on all viewports
  const words = text.split(' ');

  return (
    <span className={`inline-block ${className}`}>
      {words.map((word, wordIdx) => (
        <span key={wordIdx} className="inline-block whitespace-nowrap">
          {word.split('').map((char, charIdx) => (
            <motion.span
              key={charIdx}
              className="inline-block cursor-pointer select-none origin-bottom will-change-transform transform-gpu"
              whileHover={{
                scale: 1.36,
                y: -12,
                rotate: charIdx % 2 === 0 ? -4 : 4,
                transition: {
                  type: 'spring',
                  stiffness: 600,
                  damping: 14,
                  mass: 0.35,
                },
              }}
              whileTap={{
                scale: 1.36,
                y: -12,
                rotate: charIdx % 2 === 0 ? -4 : 4,
                transition: {
                  type: 'spring',
                  stiffness: 600,
                  damping: 14,
                  mass: 0.35,
                },
              }}
              animate={{
                scale: 1,
                y: 0,
                rotate: 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 450,
                damping: 9, // Underdamped: creates the signature elastic jump-rebound on exit before settling
                mass: 0.5,
              }}
            >
              {char}
            </motion.span>
          ))}
          {/* Add spacing between words except for the last word */}
          {wordIdx < words.length - 1 && (
            <span className="inline-block">&nbsp;</span>
          )}
        </span>
      ))}
    </span>
  );
};
