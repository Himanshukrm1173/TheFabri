import { motionReduced, useStudioMotion, toggleMotion, systemReduced } from '../utils/motion'
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, X, ArrowUpRight, Gift } from 'lucide-react';
import { FabriLogo } from './FabriLogo';
import { RollingText } from './LandoMotion';
import { MagneticPull } from './NoomoMotion';
import { isAmbientAudioEnabled, subscribeAmbientAudio, toggleAmbientAudio } from '../utils/audio';

const navItems = [
  { label: 'Home', href: '#home', image: '06.webp' },
  { label: 'Services', href: '#services', image: 'perfume.webp' },
  { label: 'Work', href: '#work', image: 'peblo.webp' },
  { label: 'Process', href: '#process', image: '04.webp' },
  { label: 'About', href: '#about', image: 'reel-cover.jpg' },
  { label: 'Pricing', href: '#pricing', image: '01.webp' },
  { label: 'The Fabri Gifts', href: '/gifts', image: '03.webp' },
  { label: 'Contact', href: '#contact', image: '05.webp' },
];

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
  const reduced = useStudioMotion();
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const [activeHref, setActiveHref] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<number | null>(null);
  const [overProcess, setOverProcess] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [ambientOn, setAmbientOn] = useState(() => isAmbientAudioEnabled());

  useEffect(() => {
    return subscribeAmbientAudio(setAmbientOn);
  }, []);

  useEffect(() => {
    const processEl = document.getElementById('process');
    let top = Infinity, bottom = -Infinity;
    let scrolled = false, over = false;
    const checkSection = () => {
      const y = window.scrollY;
      const nextOver = y >= top && y <= bottom;
      if (over !== nextOver) setOverProcess(over = nextOver);
      if (scrolled !== (y > 40)) setScrolled(scrolled = y > 40);
    };
    const measure = () => {
      if (!processEl) return;
      const rect = processEl.getBoundingClientRect();
      top = window.scrollY + rect.top - 48;
      bottom = window.scrollY + rect.bottom - Math.max(window.innerHeight * .55, 220);
      checkSection();
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    if (processEl) sizes.observe(processEl);
    measure();
    window.addEventListener('scroll', checkSection, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkSection);
      window.removeEventListener('resize', measure);
      sizes.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) { setHoveredNav(null); return; }
    const current = [...document.querySelectorAll('main section[id], footer[id]')]
      .find(section => {
        const rect = section.getBoundingClientRect();
        const line = Math.min(window.innerHeight * .35, 280);
        return rect.top <= line && rect.bottom >= line;
      });
    setActiveHref(current ? '#' + current.id : '');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = drawer.current?.querySelectorAll<HTMLElement>('a[href], button');
    const first = controls?.[0];
    const last = controls?.[controls.length - 1];
    const currentLink = drawer.current?.querySelector<HTMLElement>(`a[href="#${current?.id}"]`);
    (currentLink ?? first)?.focus({ preventScroll: true });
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

  const activeIndex = Math.max(0, navItems.findIndex(item => item.href === activeHref));
  const selected = hoveredNav ?? activeIndex;
  const preview = navItems[selected];

  return (
    <>
        {!systemReduced() && <button type="button" onClick={toggleMotion}
          aria-label="Reduce motion" aria-pressed={reduced} title={reduced ? 'Restore motion' : 'Reduce motion'}
          className="studio-motion">
          {reduced ? <Play size={14} /> : <Pause size={14} />}
        </button>}
      <header data-light-ink={useLightNav || undefined} data-scrolled={scrolled || undefined} data-menu-open={menuOpen || undefined}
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
                !motionReduced()) {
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
          <a href="/gifts/" data-card-sound="true" aria-label="The Fabri Gifts" className={`inline-flex items-center justify-center gap-1.5 min-w-11 min-h-11 sm:px-3 text-[13px] font-medium rounded-full transition-colors ${useLightNav ? 'text-white hover:bg-white/10' : 'text-[#7B1427] hover:bg-black/5'}`}>
            <Gift size={17} strokeWidth={1.8} /><span className="hidden sm:inline">Gifts</span>
          </a>
          <button
            type="button"
            onClick={() => toggleAmbientAudio()}
            aria-label={ambientOn ? 'Mute studio hover audio' : 'Enable studio hover audio'}
            aria-pressed={ambientOn}
            title={ambientOn ? 'Sound: On' : 'Sound: Off'}
            className={`inline-flex items-center justify-center gap-[2.5px] w-11 h-11 rounded-full transition-colors ${
              useLightNav ? 'text-white/80 hover:bg-white/10 hover:text-white' : 'text-[#111111]/75 hover:bg-black/5 hover:text-[#111111]'
            }`}
          >
            {[0, 1, 2].map((bar) => (
              <motion.span
                key={bar}
                aria-hidden="true"
                animate={ambientOn && !reduced ? { scaleY: [0.35, 1, 0.45, 0.9, 0.35] } : { scaleY: 0.3 }}
                transition={
                  ambientOn
                    ? { duration: 0.85, delay: bar * 0.16, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.2 }
                }
                className={`w-[2px] h-3.5 rounded-full origin-bottom will-change-transform ${
                  ambientOn
                    ? useLightNav ? 'bg-[#D4AF6A]' : 'bg-[#7B1427]'
                    : 'bg-current opacity-55'
                }`}
              />
            ))}
          </button>
          <MagneticPull strength={0.22}>
            <motion.button
              onClick={() => { setMenuOpen(false); onOpenTalk(); }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`group relative overflow-hidden inline-flex items-center min-h-[44px] gap-2 text-[12px] sm:text-[13px] font-medium rounded-full px-3 py-2.5 sm:px-5 transition-colors duration-300 shadow-sm ${
                useLightNav
                  ? 'bg-white hover:bg-cream-100 text-[#111111] shadow-white/10'
                  : 'bg-[#111111] hover:bg-black text-white shadow-black/15'
              }`}
            >
              {/* Restrained periodic sheen */}
              <motion.span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 will-change-transform -translate-x-full bg-gradient-to-r from-transparent ${
                  useLightNav ? 'via-black/10' : 'via-white/20'
                } to-transparent`}
                animate={reduced ? { opacity: 0 } : { opacity: 1, x: ['-120%', '220%'] }}
                transition={{ duration: 3.4, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' }}
              />
              <span className="relative flex h-1.5 w-1.5 items-center justify-center">
                <span
                  className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                    useLightNav ? 'bg-[#7B1427]' : 'bg-[#D92638]'
                  }`}
                />
              </span>
              <span className="relative">
                <RollingText text="Let's Talk" />
              </span>
              <span className="relative font-sans text-xs sm:text-sm inline-block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-focus-visible:translate-x-1">
                →
              </span>
            </motion.button>
          </MagneticPull>

          {/* Three-strip menu toggle (always visible on desktop & mobile) */}
          <MagneticPull strength={0.3}>
            <button
              onClick={() => setMenuOpen(prev => !prev)}
              className={`group w-11 h-11 lg:w-10 lg:h-10 rounded-full transition-all duration-300 flex items-center justify-center border ${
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
                <X className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90" />
              ) : (
                <div className="w-[18px] h-[13px] flex flex-col justify-between items-end">
                  <span
                    className={`block w-[18px] group-hover:w-[13px] h-[1.5px] rounded-full transition-all duration-300 ${
                      useLightNav ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                  <span
                    className={`block w-[18px] h-[1.5px] rounded-full transition-all duration-300 ${
                      useLightNav ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                  <span
                    className={`block w-[14px] group-hover:w-[18px] h-[1.5px] rounded-full transition-all duration-300 ${
                      useLightNav ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                </div>
              )}
            </button>
          </MagneticPull>
        </div>
      </header>

      {/* Fullscreen Editorial Menu Drawer with Curtain Drop & Staggered 3D Mask Links */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            ref={drawer}
            id="studio-navigation"
            aria-label="Main navigation"
            initial={{ clipPath: 'inset(1% 3% 94% 90% round 40px)', opacity: 0.9 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 0px)', opacity: 1 }}
            exit={{ clipPath: 'inset(1% 3% 94% 90% round 40px)', opacity: 0.9 }}
            transition={{ duration: reduced ? 0 : 0.5, ease: [0.76, 0, 0.24, 1] }}
            className={`fixed inset-0 z-[45] overflow-y-auto overscroll-contain backdrop-blur-2xl flex flex-col justify-between pt-28 pb-12 px-6 md:px-12 transition-colors duration-500 ${
              isDarkMode ? 'bg-[#0B0B0D]/95 text-white' : 'bg-white/95 text-[#111111]'
            }`}
          >
            <div className="studio-menu-layout">
            <div
              className="nav-links"
              onMouseLeave={event => {
                const focused = event.currentTarget.querySelector('a:focus-visible');
                setHoveredNav(focused ? navItems.findIndex(item => item.href === focused.getAttribute('href')) : null);
              }}
            >
              {navItems.map((item, idx) => {
                return (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    aria-current={item.href === activeHref ? 'location' : undefined}
                    onFocus={() => setHoveredNav(idx)}
                    onBlur={() => setHoveredNav(null)}
                    initial={reduced ? false : { clipPath: "inset(100% 0 0 0)", y: 24 }}
                    animate={{ clipPath: "inset(-6px -6px -6px -6px)", y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.36, delay: reduced ? 0 : 0.16 + idx * 0.033, ease: [0.16, 1, 0.3, 1] }}
                    onMouseEnter={() => setHoveredNav(idx)}
                    onClick={(e) => {
                      if (item.href === '#contact') {
                        e.preventDefault();
                        setMenuOpen(false);
                        onOpenTalk();
                        return;
                      }
                      setMenuOpen(false);
                    }}
                    className="nav-row"
                    data-selected={idx === selected || undefined}
                  >
                    <span aria-hidden="true" className="nav-number">0{idx + 1}</span>
                    <span className="nav-name">{item.label}</span>
                    <span className="nav-arrow"><ArrowUpRight aria-hidden="true" strokeWidth={1.6} /></span>
                  </motion.a>
                );
              })}
            </div>
            <div className="nav-plate" aria-hidden="true">
              <div className="nav-stage">
                <AnimatePresence initial={false}>
                  <motion.div className="nav-frame" key={preview.href}
                    initial={reduced ? false : { clipPath: "inset(0 0 100% 0)", scale: 1.12 }}
                    animate={{ clipPath: "inset(0 0 0% 0)", scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{duration: reduced ? 0 : .36, ease:[.22,1,.36,1]}}>
                    <img className="nav-halo" src={`/studio/${preview.image}`} alt="" />
                    <img className="nav-art" src={`/studio/${preview.image}`} alt="" />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="nav-caption">
                <span>{preview.label}</span>
                <div className="nav-track"><i style={{transform: `translateX(${selected*100}%)`}} /></div>
                <span>0{selected+1} / 0{navItems.length}</span>
              </div>
            </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="nav-bottom w-full mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <p className={`text-xs ${isDarkMode ? 'text-white/75' : 'text-ink-500'}`}>
                <a className="underline underline-offset-4" href="#callback" onClick={()=>setMenuOpen(false)}>Request a callback or WhatsApp reply ↗</a>
              </p>
              <a href="/support/" className="inline-flex items-center min-h-11 text-[13px] hover:underline underline-offset-4">Help</a>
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
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
};
