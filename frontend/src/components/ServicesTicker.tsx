import React from 'react';
import { Monitor, Video, Palette } from 'lucide-react';

interface ServicesTickerProps {
  isDarkMode: boolean;
  onSelectService: (serviceId: string) => void;
}

export const ServicesTicker: React.FC<ServicesTickerProps> = ({ isDarkMode, onSelectService }) => {
  return (
    <div className={`w-full py-3.5 sm:py-4 px-5 sm:px-8 md:px-12 transition-colors duration-500 border-t border-b ${
      isDarkMode 
        ? 'bg-[#0D0D0D] border-white/10 text-white/90' 
        : 'bg-[#F4F3EF] border-[#E2E0D8] text-[#222222]'
    }`}>
      {/* 1. Mobile View (< md): Exact 2x2 Grid Layout matching Mobile Mockup */}
      <div className="block md:hidden max-w-[1400px] mx-auto">
        {/* Top: Our Services —— */}
        <div className={`flex items-center gap-2 font-normal mb-3 text-[12px] transition-colors ${
          isDarkMode ? 'text-white/50' : 'text-[#555555]'
        }`}>
          <span>Our Services</span>
          <span className={`w-6 h-[1px] ${isDarkMode ? 'bg-white/20' : 'bg-black/25'}`} />
        </div>

        {/* Center: 2x2 Clean Services Grid */}
        <div className="grid grid-cols-2 gap-y-3 gap-x-4 mb-3">
          {/* 1. Web Development */}
          <button
            onClick={() => onSelectService('web-dev')}
            className={`flex items-center gap-2 text-left transition-colors ${
              isDarkMode ? 'text-white/85 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 opacity-75 shrink-0" strokeWidth={1.8} />
            <span className="font-normal text-[12px] truncate">Web Development</span>
          </button>

          {/* 2. UI/UX Design */}
          <button
            onClick={() => onSelectService('ui-ux')}
            className={`flex items-center gap-2 text-left transition-colors ${
              isDarkMode ? 'text-white/85 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <svg className="w-3.5 h-3.5 fill-current opacity-75 shrink-0" viewBox="0 0 24 24">
              <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
            </svg>
            <span className="font-normal text-[12px] truncate">UI/UX Design</span>
          </button>

          {/* 3. AI & Automation */}
          <button
            onClick={() => onSelectService('ai-automation')}
            className={`flex items-center gap-2 text-left transition-colors ${
              isDarkMode ? 'text-white/85 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <svg className="w-3 h-3 fill-current opacity-75 shrink-0 ml-0.5" viewBox="0 0 24 24">
              <path d="M5 3l14 9-14 9V3z" />
            </svg>
            <span className="font-normal text-[12px] truncate">AI & Automation</span>
          </button>

          {/* 4. Video Production */}
          <button
            onClick={() => onSelectService('ai-video')}
            className={`flex items-center gap-2 text-left transition-colors ${
              isDarkMode ? 'text-white/85 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <Video className="w-3.5 h-3.5 opacity-75 shrink-0" strokeWidth={1.8} />
            <span className="font-normal text-[12px] truncate">Video Production</span>
          </button>
        </div>

        {/* Bottom Right: View All Services → */}
        <div className="flex justify-end">
          <a
            href="#services"
            className={`inline-flex items-center gap-1 font-medium text-[12px] transition-colors ${
              isDarkMode ? 'text-white hover:text-brand-red' : 'text-[#111111] hover:text-[#7B1427]'
            }`}
          >
            <span>View All Services</span>
            <span className="font-sans text-xs">→</span>
          </a>
        </div>
      </div>

      {/* 2. Desktop & Tablet View (>= md): Single-Line Ribbon Bar (Untouched) */}
      <div className="hidden md:flex max-w-[1400px] mx-auto items-center justify-between min-w-[900px] gap-6 text-[13px] overflow-x-auto hide-scrollbar">
        
        {/* Left: Our Services —— */}
        <div className={`flex items-center gap-2 font-normal whitespace-nowrap transition-colors ${
          isDarkMode ? 'text-white/50' : 'text-[#555555]'
        }`}>
          <span>Our Services</span>
          <span className={`w-6 h-[1px] ${isDarkMode ? 'bg-white/20' : 'bg-black/25'}`} />
        </div>

        {/* Center: List of services with icons and vertical dividers */}
        <div className="flex items-center justify-between flex-1 px-4 lg:px-8">
          
          {/* 1. Web Development */}
          <button
            onClick={() => onSelectService('web-dev')}
            className={`flex items-center gap-2 transition-colors whitespace-nowrap ${
              isDarkMode ? 'text-white/80 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <Monitor className="w-4 h-4 opacity-75" strokeWidth={1.8} />
            <span>Web Development</span>
          </button>

          <span className={`h-4 w-[1px] mx-2 ${isDarkMode ? 'bg-white/15' : 'bg-black/15'}`} />

          {/* 2. UI/UX Design */}
          <button
            onClick={() => onSelectService('ui-ux')}
            className={`flex items-center gap-2 transition-colors whitespace-nowrap ${
              isDarkMode ? 'text-white/80 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <svg className="w-3.5 h-3.5 fill-current opacity-75" viewBox="0 0 24 24">
              <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
            </svg>
            <span>UI/UX Design</span>
          </button>

          <span className={`h-4 w-[1px] mx-2 ${isDarkMode ? 'bg-white/15' : 'bg-black/15'}`} />

          {/* 3. AI & Automation */}
          <button
            onClick={() => onSelectService('ai-automation')}
            className={`flex items-center gap-2 transition-colors whitespace-nowrap ${
              isDarkMode ? 'text-white/80 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <svg className="w-3 h-3 fill-current opacity-75 ml-0.5" viewBox="0 0 24 24">
              <path d="M5 3l14 9-14 9V3z" />
            </svg>
            <span>AI & Automation</span>
          </button>

          <span className={`h-4 w-[1px] mx-2 ${isDarkMode ? 'bg-white/15' : 'bg-black/15'}`} />

          {/* 4. Graphics & Design */}
          <button
            onClick={() => onSelectService('graphic-design')}
            className={`flex items-center gap-2 transition-colors whitespace-nowrap ${
              isDarkMode ? 'text-white/80 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <Palette className="w-4 h-4 opacity-75" strokeWidth={1.8} />
            <span>Graphics & Design</span>
          </button>

          <span className={`h-4 w-[1px] mx-2 ${isDarkMode ? 'bg-white/15' : 'bg-black/15'}`} />

          {/* 5. Video Production */}
          <button
            onClick={() => onSelectService('ai-video')}
            className={`flex items-center gap-2 transition-colors whitespace-nowrap ${
              isDarkMode ? 'text-white/80 hover:text-brand-red' : 'text-[#222222] hover:text-[#7B1427]'
            }`}
          >
            <Video className="w-4 h-4 opacity-75" strokeWidth={1.8} />
            <span>Video Production</span>
          </button>

        </div>

        {/* Right: View All Services → */}
        <a
          href="#services"
          className={`inline-flex items-center gap-1 font-medium whitespace-nowrap transition-colors pl-2 ${
            isDarkMode ? 'text-white hover:text-brand-red' : 'text-[#111111] hover:text-[#7B1427]'
          }`}
        >
          <span>View All Services</span>
          <span className="font-sans text-sm">→</span>
        </a>

      </div>
    </div>
  );
};
