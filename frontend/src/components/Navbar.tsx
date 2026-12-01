import React, { useState, useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';

interface NavbarProps {
  isDarkMode: boolean;
  onOpenTalk: () => void;
  onOpenAssistant?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ isDarkMode, onOpenTalk }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [overProcess, setOverProcess] = useState(false);

  useEffect(() => {
    const checkSection = () => {
      const processEl = document.getElementById('process');
      if (!processEl) {
        setOverProcess(false);
        return;
      }
      const rect = processEl.getBoundingClientRect();
      // Active when the Process section sits behind the top navbar (48px)
      setOverProcess(rect.top <= 48 && rect.bottom >= 48);
    };

    checkSection();
    window.addEventListener('scroll', checkSection, { passive: true });
    window.addEventListener('resize', checkSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkSection);
      window.removeEventListener('resize', checkSection);
    };
  }, []);

  const useLightNav = isDarkMode || (overProcess && !menuOpen);

  const navItems = [
    { label: 'Home', href: '#home' },
    { label: 'Services', href: '#services' },
    { label: 'Work', href: '#work' },
    { label: 'Process', href: '#process' },
    { label: 'About', href: '#about' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-500 py-4 px-6 md:px-12 flex justify-between items-center bg-transparent">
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
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenTalk}
            className={`inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-medium rounded-full px-4 py-2 sm:px-5 sm:py-2.5 transition-all duration-300 shadow-sm hover:scale-[1.02] active:scale-[0.98] ${
              useLightNav
                ? 'bg-white hover:bg-cream-100 text-[#111111] shadow-white/10'
                : 'bg-[#111111] hover:bg-black text-white'
            }`}
          >
            <span>Let&apos;s Talk</span>
            <span className="font-sans text-xs sm:text-sm">→</span>
          </button>

          {/* Three-strip menu toggle (always visible on desktop & mobile) */}
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`w-10 h-10 rounded-full transition-all duration-300 flex items-center justify-center border ${
              useLightNav
                ? 'text-white border-white/20 bg-white/10 hover:bg-white/20'
                : 'text-[#111111] border-black/10 bg-black/5 hover:bg-black/10'
            }`}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <div className="w-4.5 h-3.5 flex flex-col justify-between items-center">
                <span
                  className={`w-4.5 h-[1.5px] rounded-full transition-colors ${
                    useLightNav ? 'bg-white' : 'bg-[#111111]'
                  }`}
                />
                <span
                  className={`w-4.5 h-[1.5px] rounded-full transition-colors ${
                    useLightNav ? 'bg-white' : 'bg-[#111111]'
                  }`}
                />
                <span
                  className={`w-4.5 h-[1.5px] rounded-full transition-colors ${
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
                      isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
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
              onClick={() => {
                setMenuOpen(false);
                onOpenTalk();
              }}
              className={`px-6 py-3 rounded-full font-medium inline-flex items-center justify-center gap-2 text-sm transition hover:scale-[1.02] ${
                isDarkMode ? 'bg-white text-black' : 'bg-[#111111] text-white'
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
