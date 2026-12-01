import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface FooterProps {
  isDarkMode?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ isDarkMode }) => {
  return (
    <footer className="bg-[#0A0A0A] text-white pt-20 pb-12 px-6 md:px-12 border-t border-white/10 transition-colors duration-700">
      <div className="max-w-[1400px] mx-auto">
        
        {/* Main Footer Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-white/10">
          
          {/* Brand Col (Span 4) */}
          <div className="lg:col-span-4">
            <a href="#home" className="flex items-center gap-2.5 mb-6 group">
              <svg 
                className="w-6 h-6 text-white group-hover:rotate-45 transition-transform duration-500 ease-out fill-current"
                viewBox="0 0 24 24"
              >
                <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
              </svg>
              <span className="font-display font-medium text-2xl tracking-tight text-white">
                THE FABRI
              </span>
            </a>

            <p className="text-white/60 font-serif-italic text-xl mb-6 max-w-sm">
              "We Don't Just Create. We Make It Matter."
            </p>

            <p className="text-xs text-white/50 leading-relaxed max-w-sm mb-6">
              An independent creative studio engineering digital flagships, cinematic brand films, and unforgettable brand identities for global innovators.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-accent-lime">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-lime animate-pulse" />
              Built on creativity. Powered by innovation.
            </div>
          </div>

          {/* Navigation Links (Span 2) */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-4">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li><a href="#home" className="hover:text-white transition">Home</a></li>
              <li><a href="#services" className="hover:text-white transition">Services</a></li>
              <li><a href="#work" className="hover:text-white transition">Selected Work</a></li>
              <li><a href="#process" className="hover:text-white transition">Creative Process</a></li>
              <li><a href="#about" className="hover:text-white transition">About The Studio</a></li>
              <li><a href="#pricing" className="hover:text-white transition">Pricing & Packages</a></li>
              <li><a href="#contact" className="hover:text-white transition">Contact & Brief</a></li>
            </ul>
          </div>

          {/* Services Links (Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-4">
              Services
            </h4>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li><a href="#services" className="hover:text-white transition">Website Development</a></li>
              <li><a href="#services" className="hover:text-white transition">Cinematic Video Production</a></li>
              <li><a href="#services" className="hover:text-white transition">UI/UX Design Systems</a></li>
              <li><a href="#services" className="hover:text-white transition">Brand Identity & Graphics</a></li>
              <li><a href="#services" className="hover:text-white transition">Interactive Systems & Automation</a></li>
              <li><a href="#pricing" className="hover:text-white transition">Scoped Launch Bundles</a></li>
            </ul>
          </div>

          {/* Connect & Social (Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-4">
              Connect
            </h4>
            <ul className="space-y-2.5 text-xs text-white/70 mb-6">
              <li>
                <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <span>Twitter / X</span>
                  <ArrowUpRight className="w-3 h-3 text-white/40" />
                </a>
              </li>
              <li>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3 h-3 text-white/40" />
                </a>
              </li>
              <li>
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3 text-white/40" />
                </a>
              </li>
              <li>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <span>GitHub</span>
                  <ArrowUpRight className="w-3 h-3 text-white/40" />
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Copyright & Legal */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-white/40 gap-4">
          <p>
            © {new Date().getFullYear()} <span className="text-white font-medium">THE FABRI</span> (<a href="https://thefabri.com" className="hover:text-white transition underline underline-offset-2">thefabri.com</a>). All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span>Crafted with React, TypeScript & Spring Boot</span>
            <a href="#home" className="hover:text-white transition">Back to Top ↑</a>
          </div>
        </div>

      </div>
    </footer>
  );
};
