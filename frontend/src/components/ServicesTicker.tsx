import { track } from '../utils/events'
import { useStudioMotion } from '../utils/motion'
import React, { useRef, useState } from 'react';
import {
  motion,
  useInView,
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
  const reduced = useStudioMotion();

  const useStaticList = reduced || focused;

  // Scroll-velocity-reactive marquee physics
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  // A distant marquee should not invalidate its transform on every swipe.
  const activeVelocity = useMotionValue(0);
  React.useEffect(() => {
    if (!visible || useStaticList) return;
    activeVelocity.set(scrollVelocity.get());
    return scrollVelocity.on('change', value => activeVelocity.set(value));
  }, [activeVelocity, scrollVelocity, visible, useStaticList]);
  const smoothVel = useSpring(activeVelocity, { damping: 50, stiffness: 300 });
  const skewX = useTransform(smoothVel, [-2500, 2500], [-6, 6]);
  const baseX = useMotionValue(0);

  useAnimationFrame((_, delta) => {
    if (!visible || hovered || useStaticList) return;
    const velBoost = Math.min(2.5, Math.abs(smoothVel.get()) / 900);
    const moveBy = -((Math.min(delta, 48) / 1000) * (3.2 + velBoost * 5.5));
    let next = baseX.get() + moveBy;
    // Loop cleanly across half width (-50%)
    if (next <= -50) next += 50;
    baseX.set(next);
  });

  const marqueePercent = useTransform(baseX, (v) => `${v}%`);

  return (
    <div
      className={`w-full py-1.5 sm:py-2 px-4 sm:px-8 md:px-12 transition-colors duration-500 border-t border-b overflow-hidden ${
        isDarkMode
          ? 'bg-[#0D0D0D] border-white/10 text-white/90'
          : 'bg-white border-black/10 text-[#222222]'
      }`}
    >
      {/* Unified Mobile, Tablet & Desktop Scroll-Velocity Skewed Kinetic Marquee */}
      <div
        className="flex flex-wrap max-w-[1400px] mx-auto items-center justify-between gap-x-3 sm:gap-x-6 text-[12px] sm:text-[13px]"
        onPointerEnter={e => setHovered(e.pointerType === 'mouse')}
        onPointerLeave={() => setHovered(false)}
      >
        <div
          className={`flex items-center gap-2 font-normal whitespace-nowrap shrink-0 transition-colors ${
            isDarkMode ? 'text-white/50' : 'text-[#555555]'
          }`}
        >
          <span>Our Services</span>
          <span className={`hidden sm:inline-block w-6 h-[1px] ${isDarkMode ? 'bg-white/20' : 'bg-black/25'}`} />
        </div>

        {/* Infinite Velocity Marquee */}
        <div className={`relative flex-1 overflow-hidden ${useStaticList ? 'basis-full order-last sm:order-none sm:basis-0' : '[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]'}`}
          onFocus={event => setFocused(event.target.matches(':focus-visible'))}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}>
          <motion.div
            ref={trackRef}
            style={useStaticList ? { transform: 'none' } : { x: marqueePercent, skewX }}
            className={useStaticList ? 'py-1 px-1' : 'flex items-center w-max will-change-transform transform-gpu'}
          >
            {(useStaticList ? [0] : [0, 1]).map((copyIdx) => (
              <div key={copyIdx} aria-hidden={copyIdx === 1} className={`flex items-center ${useStaticList ? 'flex-wrap gap-x-4 gap-y-2 sm:gap-x-5 sm:gap-y-3' : 'gap-6 pr-6 sm:gap-8 sm:pr-8'}`}>
                {items.map((item) => (
                  <React.Fragment key={`${copyIdx}-${item.id}`}>
                    <button
                      tabIndex={copyIdx === 1 ? -1 : 0}
                      aria-label={item.label}
                      onClick={() => {track('service_view',item.id); onSelectService(item.id)}}
                      className={`group flex min-h-11 items-center gap-2 sm:gap-2.5 transition-colors whitespace-nowrap ${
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
          className={`inline-flex min-h-11 items-center gap-1 font-medium whitespace-nowrap shrink-0 transition-colors pl-1 sm:pl-2 ${
            isDarkMode ? 'text-white hover:text-[#D4AF6A]' : 'text-[#111111] hover:text-[#7B1427]'
          }`}
        >
          <span className="sm:hidden">Explore</span>
          <span className="hidden sm:inline">
            {reduced ? 'Explore Our Services' : <RollingText text="Explore Our Services" />}
          </span>
          <span className="font-sans text-sm">→</span>
        </a>
      </div>
    </div>
  );
};
