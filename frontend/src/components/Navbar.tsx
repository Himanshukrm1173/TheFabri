import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, ArrowUpRight, Gift, MessageCircle } from 'lucide-react';
import { FabriLogo } from './FabriLogo';
import { RollingText } from './LandoMotion';
import { MagneticPull } from './NoomoMotion';

interface NavbarProps {
  isDarkMode: boolean;
  onOpenTalk: () => void;
  onOpenAssistant?: () => void;
  onLogoClick?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  isDarkMode,
  onOpenTalk,
  onOpenAssistant,
  onLogoClick,
}) => {
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overProcess, setOverProcess] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const checkSection = () => {
      setScrolled(window.scrollY > 40);
      const processEl = document.getElementById('process');
      if (!processEl) {
        setOverProcess(false);
        return;
      }
      const rect = processEl.getBoundingClientRect();
      // Active over the dark train/landscape portion of Process; switch back to dark ink before the bright cloud outro reaches the navbar
      setOverProcess(rect.top <= 48 && rect.bottom >= Math.max(window.innerHeight * 0.55, 220));
    };

    checkSection();
    window.addEventListener('scroll', checkSection, { passive: true });
    window.addEventListener('resize', checkSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkSection);
      window.removeEventListener('resize', checkSection);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = drawer.current?.querySelectorAll<HTMLElement>('a[href], button');
    const first = controls?.[0];
    const last = controls?.[controls.length - 1];
    first?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggle.current?.focus({ preventScroll: true });
      }
      if (e.key !== 'Tab' || !first || !last) return;
      if (document.activeElement === toggle.current) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        toggle.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const useLightNav = isDarkMode || (overProcess && !menuOpen);

  const navItems = [
    { label: 'Home', href: '#home' },
    { label: 'Services', href: '#services' },
    { label: 'Work', href: '#work' },
    { label: 'Process', href: '#process' },
    { label: 'About', href: '#about' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'The Fabri Gifts', href: '/gifts' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,box-shadow] duration-500 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top))] px-4 max-[399px]:px-3 max-[359px]:!px-2 sm:px-6 md:px-12 flex justify-between items-center ${
          scrolled && !overProcess && !menuOpen
            ? isDarkMode
              ? 'bg-[#0B0B0D]/40 backdrop-blur-md border-b border-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
              : 'bg-white/40 backdrop-blur-md border-b border-black/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
            : 'bg-transparent'
        }`}
      >
        {/* Left: Brand Logo + Name (clicking triggers Gravity easter egg) */}
        <a
          href="#home"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
            setMenuOpen(false);
            // Keep the original Cinema interaction at the top. Elsewhere the logo is a home link.
            if (onLogoClick && !menuOpen && window.scrollY <= 1 &&
                !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              e.preventDefault();
              onLogoClick();
            }
          }}
          className="flex items-center gap-2.5 max-[399px]:gap-1 whitespace-nowrap min-w-11 min-h-11 group cursor-pointer"
          title="The Fabri"
          aria-label="The Fabri"
        >
          <FabriLogo
            className={`w-6 h-6 transition-all duration-500 group-hover:scale-105 ${
              useLightNav ? 'text-white' : 'text-[#111111]'
            }`}
          />
          <span
            className={`max-[369px]:hidden font-sans font-medium text-[17px] max-[399px]:text-[15px] tracking-tight transition-colors duration-500 ${
              useLightNav ? 'text-white' : 'text-[#111111]'
            }`}
          >
            The Fabri
          </span>
        </a>

        {/* Right: "Let's Talk →" + Three-Strip Menu Button */}
        <div className="flex items-center gap-1 sm:gap-3">
          {onOpenAssistant && (
            <button type="button" aria-label="Open The Fabri Assistant" title="The Fabri Assistant"
              onClick={() => { setMenuOpen(false); onOpenAssistant(); }}
              className={`md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full ${useLightNav ? 'text-white' : 'text-[#7B1427]'}`}>
              <MessageCircle size={19} aria-hidden="true" />
            </button>
          )}
          <a href="/gifts" data-card-sound="true" aria-label="The Fabri Gifts" className={`inline-flex items-center justify-center gap-1.5 min-w-10 min-h-10 sm:px-3 text-[13px] font-medium rounded-full transition-colors ${useLightNav ? 'text-white hover:bg-white/10' : 'text-[#7B1427] hover:bg-black/5'}`}>
            <Gift size={17} strokeWidth={1.8} /><span className="hidden sm:inline">Gifts</span>
          </a>
          <MagneticPull strength={0.22}>
            <motion.button
              onClick={() => { setMenuOpen(false); onOpenTalk(); }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`group relative overflow-hidden inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-medium rounded-full px-3 py-3 sm:px-5 sm:py-2.5 transition-colors duration-300 shadow-sm ${
                useLightNav
                  ? 'bg-white hover:bg-cream-100 text-[#111111] shadow-white/10'
                  : 'bg-[#111111] hover:bg-black text-white shadow-black/15'
              }`}
            >
              {/* Animated kinetic sheen */}
              <motion.span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent ${
                  useLightNav ? 'via-black/10' : 'via-white/20'
                } to-transparent`}
                animate={{ x: ['-120%', '220%'] }}
                transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
              />
              <span className="relative flex h-1.5 w-1.5 items-center justify-center">
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                    useLightNav ? 'bg-[#7B1427]' : 'bg-[#D92638]'
                  }`}
                />
                <span
                  className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                    useLightNav ? 'bg-[#7B1427]' : 'bg-[#D92638]'
                  }`}
                />
              </span>
              <span className="relative">
                <RollingText text="Let's Talk" />
              </span>
              <motion.span
                className="relative font-sans text-xs sm:text-sm inline-block"
                animate={{ x: [0, 3, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                →
              </motion.span>
            </motion.button>
          </MagneticPull>

          {/* Three-strip menu toggle (always visible on desktop & mobile) */}
          <MagneticPull strength={0.3}>
            <button
              onClick={() => setMenuOpen(prev => !prev)}
              className={`w-11 h-11 sm:w-10 sm:h-10 rounded-full transition-all duration-300 flex items-center justify-center border ${
                useLightNav
                  ? 'text-white border-white/20 bg-white/10 hover:bg-white/20'
                  : 'text-[#111111] border-black/10 bg-black/5 hover:bg-black/10'
              }`}
              ref={toggle}
              aria-controls={menuOpen ? 'studio-navigation' : undefined}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <div className="w-[18px] h-[13px] flex flex-col justify-between items-center">
                  <span
                    className={`block w-[18px] h-[1.5px] rounded-full transition-colors ${
                      useLightNav ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                  <span
                    className={`block w-[18px] h-[1.5px] rounded-full transition-colors ${
                      useLightNav ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                  <span
                    className={`block w-[18px] h-[1.5px] rounded-full transition-colors ${
                      useLightNav ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                </div>
              )}
            </button>
          </MagneticPull>
        </div>
      </header>

      {/* Fullscreen Editorial Menu Drawer */}
      {menuOpen && (
        <nav ref={drawer} id="studio-navigation" aria-label="Main navigation"
          className={`fixed inset-0 z-[45] overflow-y-auto overscroll-contain backdrop-blur-2xl flex flex-col justify-between pt-28 pb-12 px-6 md:px-12 transition-colors duration-500 ${
            isDarkMode ? 'bg-[#0B0B0D]/95 text-white' : 'bg-white/95 text-[#111111]'
          }`}
        >
          <div className="max-w-4xl w-full mx-auto flex flex-col">
            {navItems.map((item, idx) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => {
                  if (item.href === '#contact') {
                    e.preventDefault();
                    setMenuOpen(false);
                    onOpenTalk();
                    return;
                  }
                  setMenuOpen(false);
                }}
                className={`group flex items-center justify-between py-4 sm:py-5 border-b transition-colors ${
                  isDarkMode
                    ? 'border-white/10 hover:border-white/30'
                    : 'border-black/10 hover:border-black/30'
                }`}
              >
                <div className="flex items-baseline gap-4">
                  <span
                    className={`font-mono text-xs ${
                      isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  <span className="text-2xl sm:text-4xl font-display font-medium tracking-tight group-hover:translate-x-2 transition-transform duration-300">
                    <RollingText text={item.label} />
                  </span>
                </div>
                <ArrowUpRight className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </a>
            ))}
          </div>

          <div className="max-w-4xl w-full mx-auto pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className={`text-xs ${isDarkMode ? 'text-white/50' : 'text-ink-500'}`}>
              Ordinary Ideas. Extraordinary Experiences.
            </p>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {onOpenAssistant && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAssistant();
                  }}
                  className={`px-5 py-3 rounded-full font-medium inline-flex items-center justify-center gap-2 text-xs sm:text-sm border transition hover:scale-[1.02] ${
                    isDarkMode
                      ? 'border-white/20 text-white hover:bg-white/10'
                      : 'border-black/15 text-[#111111] hover:bg-black/5'
                  }`}
                >
                  <span>The Fabri Assistant</span>
                </button>
              )}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onOpenTalk();
                }}
                className={`px-6 py-3 rounded-full font-medium inline-flex items-center justify-center gap-2 text-sm transition hover:scale-[1.02] ${
                  isDarkMode ? 'bg-white text-black' : 'bg-[#111111] text-white'
                }`}
              >
                <RollingText text="Let's Talk" />
                <span>→</span>
              </button>
            </div>
          </div>
        </nav>
      )}
    </>
  );
};
