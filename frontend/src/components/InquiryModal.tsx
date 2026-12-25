import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { servicesData } from '../data/services';
import { studioAvailability } from '../data/contact';
import { EnquiryForm } from './Contact';
import { FabriLogo } from './FabriLogo';

interface InquiryModalProps {
  isOpen: boolean;
  isDarkMode: boolean;
  initialService?: string;
  initialDraft?: string;
  onClose: () => void;
}

/**
 * Fullscreen-overlay Inquiry Modal with a 60fps Canvas "Thanos Snap" dust
 * disintegration animation when closed.
 */
export const InquiryModal: React.FC<InquiryModalProps> = ({
  isOpen,
  isDarkMode,
  initialService,
  initialDraft,
  onClose,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const snapCanvasRef = useRef<HTMLCanvasElement>(null);
  const [snapping, setSnapping] = useState(false);

  const closeButton = useRef<HTMLButtonElement>(null);
  const frame = useRef(0);
  const reducedMotion = useReducedMotion();

  const handleThanosClose = () => {
    if (snapping || frame.current) return;
    const card = cardRef.current;
    const canvas = snapCanvasRef.current;

    if (reducedMotion || !card || !canvas) {
      onClose();
      return;
    }

    const rect = card.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onClose();
      return;
    }

    setSnapping(true);

    // Avengers-style slow diagonal sweep (top-right -> bottom-left) over 2.6 seconds
    const count = 4200;
    const palette = isDarkMode
      ? ['244,243,239', '217,38,56', '212,175,106', '165,165,175', '90,90,98']
      : ['24,24,27', '123,20,39', '154,123,62', '185,180,172', '120,116,110'];

    const particles = Array.from({ length: count }, () => {
      const normX = Math.random();
      const normY = Math.random();
      const px = rect.left + normX * rect.width;
      const py = rect.top + normY * rect.height;

      // Diagonal wave: top-right (normX=1, normY=0) disintegrates first -> bottom-left last
      const diag = (1 - normX) * 0.65 + normY * 0.35;
      const triggerAt = diag * 1550 + (Math.random() - 0.5) * 140;

      return {
        x: px * dpr,
        y: py * dpr,
        vx: (0.3 + Math.random() * 1.5) * dpr,
        vy: (-0.4 - Math.random() * 1.4) * dpr,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.045 + Math.random() * 0.06,
        size: (0.9 + Math.random() * 2.3) * dpr,
        alpha: 0.78 + Math.random() * 0.22,
        color: palette[Math.floor(Math.random() * palette.length)],
        triggerAt: Math.max(20, triggerAt),
        life: 850 + Math.random() * 750,
      };
    });

    const start = performance.now();
    const sweepDuration = 1650;
    const totalDuration = 2600;

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Erode the actual modal card along the exact same diagonal wave (0% = top-right, 100% = bottom-left)
      const sweepT = Math.min(1, elapsed / sweepDuration);
      const easedSweep = sweepT * sweepT * (3 - 2 * sweepT);
      const feather = 28;
      // Sweep edgePct from -28% (100% visible) to 112% (100% transparent)
      const edgePct = -feather + easedSweep * (112 + feather);
      const mask = `linear-gradient(235deg, transparent ${edgePct}%, rgba(0,0,0,0.4) ${edgePct + feather * 0.45}%, #000 ${edgePct + feather}%)`;
      card.style.maskImage = mask;
      card.style.webkitMaskImage = mask;
      if (sweepT >= 1) {
        card.style.opacity = '0';
      }

      let alive = 0;
      for (const p of particles) {
        if (elapsed < p.triggerAt) {
          alive++;
          continue; // Still part of the solid card before the wave reaches this grain
        }

        const age = elapsed - p.triggerAt;
        const t = age / p.life;
        if (t >= 1) continue;
        alive++;

        p.wobblePhase += p.wobbleSpeed;
        p.x += p.vx + Math.cos(p.wobblePhase) * 0.5 * dpr;
        p.y += p.vy + Math.sin(p.wobblePhase * 0.8) * 0.38 * dpr;
        p.vx += 0.014 * dpr;
        p.vy -= 0.018 * dpr;

        const fadeIn = Math.min(1, age / 110);
        const fadeOut = Math.pow(1 - t, 1.3);
        const a = Math.max(0, p.alpha * fadeIn * fadeOut);
        ctx.fillStyle = `rgba(${p.color}, ${a})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      if (elapsed < totalDuration && alive > 0) {
        frame.current = requestAnimationFrame(tick);
      } else {
        frame.current = 0;
        onClose();
      }
    };

    frame.current = requestAnimationFrame(tick);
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
        closeButton.current?.click();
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
      cancelAnimationFrame(frame.current);
      frame.current = 0;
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
          {/* Thanos Snap Particle Canvas (stays 100% opaque while modal turns to dust) */}
          <canvas
            ref={snapCanvasRef}
            aria-hidden="true"
            className="fixed inset-0 w-full h-full pointer-events-none z-50"
          />

          {/* Backdrop */}
          <motion.div
            animate={{ opacity: snapping ? 0 : 1 }}
            transition={{ duration: reducedMotion ? 0 : snapping ? 2.1 : 0.28, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md"
            onClick={handleThanosClose}
          />

          {/* Modal Card (erodes via diagonal maskImage in sync with dust particles) */}
          <motion.div
            ref={cardRef}
            initial={reducedMotion ? false : { opacity: 0, y: 28, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: snapping ? -6 : 0,
              scale: snapping ? 0.985 : 1,
            }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: reducedMotion ? 0 : snapping ? 2.0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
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
                onClick={handleThanosClose}
                ref={closeButton}
                type="button"
                aria-label="Close enquiry form"
                className="w-9 h-9 rounded-full border border-black/10 dark:border-white/15 bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/15 flex items-center justify-center transition flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <EnquiryForm kind="studio" initialDraft={initialDraft} initialService={initialService} services={servicesData.map(item => item.title)} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
