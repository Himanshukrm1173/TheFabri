import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LoopTransitionCurtainProps {
  visible: boolean;
}

/**
 * Pure Blank Obsidian Curtain for Lusion-style Loop Transitions:
 * Fades the viewport cleanly to blank before and after the hero intro animation.
 */
export const LoopTransitionCurtain: React.FC<LoopTransitionCurtainProps> = ({ visible }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] bg-[#050507] pointer-events-auto"
        />
      )}
    </AnimatePresence>
  );
};
