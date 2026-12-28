import { dissolve, type SnapScene } from '../utils/inquiryDust'
import { useStudioMotion } from '../utils/motion'
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { servicesData } from '../data/services';
import { studioAvailability } from '../data/contact';
import { EnquiryForm } from './Contact';
import { FabriLogo } from './FabriLogo';

interface InquiryModalProps {
  isOpen: boolean;
  scene: SnapScene;
  initialService?: string;
  initialDraft?: string;
  onClose: () => void;
}

export const InquiryModal: React.FC<InquiryModalProps> = ({
  isOpen,
  scene,
  initialService,
  initialDraft,
  onClose,
}) => {
  // Keep unsent fields in this page only. No browser storage or background requests.
  const saved = useRef<Record<string,string>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const dustLayer = useRef<HTMLDivElement>(null);
  const [snapping, setSnapping] = useState(false);

  const closeButton = useRef<HTMLButtonElement>(null);
  const disposeDust = useRef<(() => void) | undefined>(undefined);
  const reducedMotion = useStudioMotion();

  const dismiss = () => {
    const card = cardRef.current;
    const layer = dustLayer.current;
    if (snapping || reducedMotion || !card || !layer) {
      onClose();
      return;
    }
    setSnapping(true);
    disposeDust.current = dissolve(card, layer, scene !== 'glass', onClose, { scene });
    if (!disposeDust.current) onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key !== 'Tab' || !cardRef.current) return;
      const controls = cardRef.current.querySelectorAll<HTMLElement>('button:enabled, input:enabled, select:enabled, textarea:enabled, a[href]');
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) return;
      if (!cardRef.current.contains(document.activeElement) ||
          (e.shiftKey ? document.activeElement === first : document.activeElement === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      disposeDust.current?.();
      disposeDust.current = undefined;
      setSnapping(false);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-enquiry-heading"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.28 }}
          className="fixed inset-0 z-[120] flex items-start sm:items-center justify-center p-4 sm:p-8 overflow-y-auto"
        >
          {/* Particle layer above the fading card */}
          <div
            ref={dustLayer}
            aria-hidden="true"
            className="fixed inset-0 w-full h-full pointer-events-none z-50"
          />

          {/* Backdrop */}
          <motion.div
            animate={{ opacity: snapping ? 0 : 1 }}
            transition={{ duration: reducedMotion ? 0 : snapping ? 2.48 : 0.28, delay: snapping ? .75 : 0, ease: 'easeInOut' }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md"
            onClick={dismiss}
          />

          {/* Keep the card stationary while its visible outline erodes. */}
          <motion.div
            ref={cardRef}
            inert={snapping}
            style={snapping ? { pointerEvents: 'none', overflowY: 'hidden' } : undefined}
            initial={reducedMotion ? false : { opacity: 0, y: 28, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: reducedMotion ? 0 : snapping ? .31 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl bg-[#F7F6F2] dark:bg-[#111114] border border-black/10 dark:border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.45)] p-5 sm:p-8 text-[#111111] dark:text-[#F4F3EF]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-black/10 dark:border-white/10">
              <div>
                <div className="flex items-center gap-2.5 mb-2.5">
                  <FabriLogo className="w-4 h-4 text-[#7B1427] dark:text-[#D4AF6A]" />
                  <span className="text-[11px] font-mono uppercase tracking-[0.18em] font-semibold text-[#7B1427] dark:text-[#D4AF6A]">
                    Make Inquiry
                  </span>
                </div>
                <motion.h2 id="project-enquiry-heading"
                  className="text-3xl sm:text-4xl font-display font-medium tracking-tight"
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.35 }}>
                  Your Vision. Our Craft.
                </motion.h2>
                <p className="text-xs sm:text-sm text-ink-500 dark:text-white/60 mt-1.5">
                  {studioAvailability}
                </p>
              </div>

              <button
                onClick={dismiss}
                ref={closeButton}
                type="button"
                aria-label="Close enquiry form"
                className="w-11 h-11 rounded-full border border-black/10 dark:border-white/15 bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/15 flex items-center justify-center transition flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <EnquiryForm kind="studio" saved={saved} initialDraft={initialDraft} initialService={initialService} services={servicesData.map(item => item.title)} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
