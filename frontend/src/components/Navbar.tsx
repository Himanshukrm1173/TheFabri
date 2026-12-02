import React, { useState, useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { ThemePicker, type Look } from './ThemeControls';

interface NavbarProps {
  isDarkMode: boolean;
  darkHero?: boolean;
  onOpenTalk: (trigger: HTMLButtonElement) => void;
  onOpenAssistant?: () => void;
  activeLook?: Look;
  onSelectLook?: (look: Look) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ isDarkMode, darkHero = false, onOpenTalk, activeLook, onSelectLook }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [overProcess, setOverProcess] = useState(false);
  const [overHero, setOverHero] = useState(false);

  useEffect(() => {
    const checkSection = () => {
      const overlapsNav = (id: string) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return !!rect && rect.top <= 48 && rect.bottom >= 48;
      };
      setOverProcess(overlapsNav('process'));
      setOverHero(darkHero && overlapsNav('home'));
    };

    checkSection();
    window.addEventListener('scroll', checkSection, { passive: true });
    window.addEventListener('resize', checkSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkSection);
      window.removeEventListener('resize', checkSection);
    };
  }, [darkHero]);

  const useHeroContrast = darkHero && overHero && !menuOpen;
  const useLightNav = isDarkMode || useHeroContrast || (overProcess && !menuOpen);

  const navItems = [
    { label: 'Work', href: '#work' },
    { label: 'Services', href: '#services' },
    { label: 'Packages', href: '#pricing' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <>
      <header id="fabri-main-nav" className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 py-4 px-6 md:px-12 flex justify-between items-center bg-transparent${useHeroContrast ? ' text-white' : ''}`}>
        {/* Left: Brand Logo + Name */}
        <a href="#home" className="flex items-center gap-2.5 group">
          <svg
            className={`w-5 h-5 transition-colors duration-500 fill-current ${
              useLightNav ? 'text-white' : 'text-[#111111]'
            }`}
            viewBox="0 0 24 24"
          >
            <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
          </svg>
          <span
            className={`font-sans font-medium text-[17px] tracking-tight transition-colors duration-500 ${
              useLightNav ? 'text-white' : 'text-[#111111]'
            }`}
          >
            The Fabri
          </span>
        </a>

        {/* Right: "Let's Talk →" + Three-Strip Menu Button */}
        <div className="fabri-nav-actions flex items-center gap-3">
          {activeLook && onSelectLook && <ThemePicker active={activeLook} onChoose={(look) => { setMenuOpen(false); onSelectLook(look); }} />}
          <button
            aria-haspopup="dialog"
            onClick={event => { setMenuOpen(false); onOpenTalk(event.currentTarget); }}
            className={`inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-medium rounded-full px-4 py-2 sm:px-5 sm:py-2.5 transition-all duration-300 shadow-sm hover:scale-[1.02] active:scale-[0.98] ${
              useLightNav
                ? 'bg-fabri-paper hover:bg-cream-200 text-fabri-ink shadow-white/10'
                : 'bg-burgundy hover:bg-burgundy-dark text-white'
            }`}
          >
            <span>Let&apos;s Talk</span>
            <span className="font-sans text-xs sm:text-sm">→</span>
          </button>

          {/* Three-strip menu toggle (always visible on desktop & mobile) */}
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold transition-all duration-300 border ${
              useLightNav
                ? 'text-white border-white/25 bg-transparent hover:bg-white/10'
                : 'text-[#111111] border-black/20 bg-transparent hover:bg-black/5'
            }`}
            aria-label={menuOpen ? "Close Explore menu" : "Open Explore menu"}
            aria-expanded={menuOpen}
          >
            <span>Explore</span>
            {menuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <div className="w-[18px] h-3.5 flex flex-col justify-between items-center">
                <span
                  className={`w-[18px] h-[1.5px] rounded-full transition-colors ${
                    useLightNav ? 'bg-white' : 'bg-[#111111]'
                  }`}
                />
                <span
                  className={`w-[18px] h-[1.5px] rounded-full transition-colors ${
                    useLightNav ? 'bg-white' : 'bg-[#111111]'
                  }`}
                />
                <span
                  className={`w-[18px] h-[1.5px] rounded-full transition-colors ${
                    useLightNav ? 'bg-white' : 'bg-[#111111]'
                  }`}
                />
              </div>
            )}
          </button>
        </div>
      </header>

      {/* Fullscreen Editorial Menu Drawer */}
      {menuOpen && (
        <div
          className={`fixed inset-0 z-40 backdrop-blur-2xl flex flex-col justify-between pt-28 pb-12 px-6 md:px-12 transition-colors duration-500 ${
            isDarkMode ? 'bg-[#0D0D0D]/95 text-white' : 'bg-[#F4F3EF]/95 text-[#111111]'
          }`}
        >
          <div className="max-w-4xl w-full mx-auto flex flex-col">
            {navItems.map((item, idx) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`group flex items-center justify-between py-4 sm:py-5 border-b transition-colors ${
                  isDarkMode
                    ? 'border-white/10 hover:border-white/30'
                    : 'border-black/10 hover:border-black/30'
                }`}
              >
                <div className="flex items-baseline gap-4">
                  <span
                    className={`font-mono text-xs ${
                      isDarkMode ? 'text-fabri-accent' : 'text-[#7B1427]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  <span className="text-2xl sm:text-4xl font-display font-medium tracking-tight group-hover:translate-x-2 transition-transform duration-300">
                    {item.label}
                  </span>
                </div>
                <ArrowUpRight className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </a>
            ))}
          </div>

          <div className="max-w-4xl w-full mx-auto pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className={`text-xs ${isDarkMode ? 'text-white/50' : 'text-ink-500'}`}>
              Ideas into Extraordinary.
            </p>
            <button
              aria-haspopup="dialog"
              onClick={event => {
                setMenuOpen(false);
                onOpenTalk(event.currentTarget);
              }}
              className={`px-6 py-3 rounded-full font-medium inline-flex items-center justify-center gap-2 text-sm transition hover:scale-[1.02] ${
                isDarkMode ? 'bg-fabri-paper text-fabri-ink' : 'bg-burgundy text-white'
              }`}
            >
              <span>Let&apos;s Talk</span>
              <span>→</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
