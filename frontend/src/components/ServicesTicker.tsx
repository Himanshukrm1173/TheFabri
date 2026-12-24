import React, { useRef, useState } from 'react';
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useVelocity,
  useTransform,
  useSpring,
  useAnimationFrame,
  useMotionValue,
} from 'framer-motion';
import { Monitor, Video, Palette, Images, Layout, Cpu } from 'lucide-react';
import { servicesData } from '../data/services';
import { RollingText } from './LandoMotion';

interface ServicesTickerProps {
  isDarkMode: boolean;
  onSelectService: (serviceId: string) => void;
}

const icons: Record<string, React.ElementType> = { Globe: Monitor, Film: Video, Images, Layout, Palette, Cpu };
const items = servicesData.map(({ id, title, iconName }) => {
  const Icon = icons[iconName] || Monitor;
  return { id, label: title, icon: <Icon className="w-4 h-4 opacity-75" strokeWidth={1.8} aria-hidden="true" /> };
});

export const ServicesTicker: React.FC<ServicesTickerProps> = ({ isDarkMode, onSelectService }) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const visible = useInView(trackRef);
  const reduced = useReducedMotion();

  const useStaticList = reduced || focused;

  // Scroll-velocity-reactive marquee physics
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVel = useSpring(scrollVelocity, { damping: 50, stiffness: 300 });
  const skewX = useTransform(smoothVel, [-2500, 2500], [-6, 6]);
  const baseX = useMotionValue(0);

  useAnimationFrame((_, delta) => {
    if (!visible || hovered || useStaticList) return;
    const velBoost = Math.min(2.5, Math.abs(smoothVel.get()) / 900);
    const moveBy = -((delta / 1000) * (3.2 + velBoost * 5.5));
    let next = baseX.get() + moveBy;
    // Loop cleanly across half width (-50%)
    if (next <= -50) next += 50;
    baseX.set(next);
  });

  const marqueePercent = useTransform(baseX, (v) => `${v}%`);

  return (
    <div
      className={`w-full py-3.5 sm:py-4 px-5 sm:px-8 md:px-12 transition-colors duration-500 border-t border-b overflow-hidden ${
        isDarkMode
          ? 'bg-[#0D0D0D] border-white/10 text-white/90'
          : 'bg-white border-black/10 text-[#222222]'
      }`}
    >
      {/* 1. Mobile View (< md): Clean 2x3 Grid Layout */}
      <div className="block md:hidden max-w-[1400px] mx-auto">
        <div
          className={`flex items-center gap-2 font-normal mb-3 text-[12px] transition-colors ${
            isDarkMode ? 'text-white/50' : 'text-[#555555]'
          }`}
        >
          <span>Our Services</span>
          <span className={`w-6 h-[1px] ${isDarkMode ? 'bg-white/20' : 'bg-black/25'}`} />
        </div>

        <div className="grid grid-cols-2 gap-2 mb-2">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectService(item.id)}
              className={`flex min-h-12 items-center gap-2 text-left rounded-xl  px-2 [&>svg]:shrink-0 transition-colors ${
                isDarkMode ? 'bg-white/10 text-white/85 hover:text-[#D92638]' : 'bg-[#f8eff1] text-[#541327] hover:text-[#7B1427]'
              }`}
            >
              {item.icon}
              <span className="font-medium text-[13px] leading-tight">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex justify-start">
          <a
            href="#services"
            className={`inline-flex items-center gap-1 min-h-11 font-medium text-[13px] transition-colors ${
              isDarkMode ? 'text-white hover:text-[#D92638]' : 'text-[#111111] hover:text-[#7B1427]'
            }`}
          >
            <span>Explore Our Services</span>
            <span className="font-sans text-xs">→</span>
          </a>
        </div>
      </div>

      {/* 2. Desktop & Tablet View (>= md): Scroll-Velocity Skewed Kinetic Marquee */}
      <div
        className="hidden md:flex max-w-[1400px] mx-auto items-center justify-between gap-6 text-[13px]"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div
          className={`flex items-center gap-2 font-normal whitespace-nowrap shrink-0 transition-colors ${
            isDarkMode ? 'text-white/50' : 'text-[#555555]'
          }`}
        >
          <span>Our Services</span>
          <span className={`w-6 h-[1px] ${isDarkMode ? 'bg-white/20' : 'bg-black/25'}`} />
        </div>

        {/* Infinite Velocity Marquee */}
        <div className={`relative flex-1 overflow-hidden ${useStaticList ? '' : '[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]'}`}
          onFocus={event => setFocused(event.target.matches(':focus-visible'))}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}>
          <motion.div
            ref={trackRef}
            style={useStaticList ? { transform: 'none' } : { x: marqueePercent, skewX }}
            className={useStaticList ? 'py-1 px-1' : 'flex items-center w-max will-change-transform'}
          >
            {(useStaticList ? [0] : [0, 1]).map((copyIdx) => (
              <div key={copyIdx} aria-hidden={copyIdx === 1} className={`flex items-center ${useStaticList ? 'flex-wrap gap-x-5 gap-y-3' : 'gap-8 pr-8'}`}>
                {items.map((item) => (
                  <React.Fragment key={`${copyIdx}-${item.id}`}>
                    <button
                      tabIndex={copyIdx === 1 ? -1 : 0}
                      aria-label={item.label}
                      onClick={() => onSelectService(item.id)}
                      className={`group flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                        isDarkMode
                          ? 'text-white/80 hover:text-[#D4AF6A]'
                          : 'text-[#222222] hover:text-[#7B1427]'
                      }`}
                    >
                      <span className="transition-transform duration-300 group-hover:scale-110">
                        {item.icon}
                      </span>
                      <span className="font-medium tracking-tight">
                        {useStaticList ? item.label : <RollingText text={item.label} />}
                      </span>
                    </button>
                    {!useStaticList && <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isDarkMode ? 'bg-white/20' : 'bg-black/20'
                      }`}
                    />}
                  </React.Fragment>
                ))}
              </div>
            ))}
          </motion.div>
        </div>

        <a
          href="#services"
          className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 transition-colors pl-2 ${
            isDarkMode ? 'text-white hover:text-[#D4AF6A]' : 'text-[#111111] hover:text-[#7B1427]'
          }`}
        >
          {reduced ? 'Explore Our Services' : <RollingText text="Explore Our Services" />}
          <span className="font-sans text-sm">→</span>
        </a>
      </div>
    </div>
  );
};
