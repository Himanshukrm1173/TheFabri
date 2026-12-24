import React, { useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { servicesData } from '../data/services';
import type { ServiceItem } from '../types';
import { Monitor, Film, Images, Layout, Palette, Cpu, ArrowUpRight, Minus, Plus } from 'lucide-react';
import { KineticText } from './KineticText';
import { StudioWatchers } from './PlayfulElements';
import { ClipReveal } from './LandoMotion';
import { CardOrnaments } from './CardDecor';

interface ServicesBentoProps {
  isDarkMode: boolean;
  onSelectService: (serviceTitle: string) => void;
}

const iconMap: Record<string, React.ElementType> = {
  Globe: Monitor,
  Film,
  Images,
  Layout,
  Palette,
  Cpu,
};

interface ServiceCardProps {
  service: ServiceItem;
  index: number;
  isDarkMode: boolean;
  onSelect: () => void;
}

const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  index,
  isDarkMode,
  onSelect,
}) => {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const id = `service-${service.id}`;
  // Flip the wide side each row without changing reading or tab order.
  const wide = index % 4 === 0 || index % 4 === 3;
  const span = wide ? 'md:col-span-3 xl:col-span-2' : 'md:col-span-2 xl:col-span-1';
  const [isHovered, setIsHovered] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 0, y: 0 });

  const Icon = iconMap[service.iconName] || Monitor;

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 24, stiffness: 220, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [4, -4]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-4, 4]), springConfig);

  const shadowX = useSpring(useTransform(mouseX, [-0.5, 0.5], [10, -10]), springConfig);
  const shadowY = useSpring(useTransform(mouseY, [-0.5, 0.5], [14, 24]), springConfig);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    setGlarePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const accent = isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]';
  const border = isDarkMode ? 'border-white/15' : 'border-black/15';
  const secondary = isDarkMode ? 'text-white/75' : 'text-ink-700';
  const ToggleIcon = expanded ? Minus : Plus;

  return (
    <motion.article
      id={id}
      aria-labelledby={`${id}-title`}
      initial={reduced ? false : { opacity: 0, y: 36, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduced ? 0 : 0.75, delay: reduced ? 0 : index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={handlePointerMove}
      onPointerEnter={event => setIsHovered(!reduced && event.pointerType === 'mouse')}
      onPointerLeave={handlePointerLeave}
      data-card-sound="true"
      className={`${span} ${reduced ? '' : 'group'} relative scroll-mt-24`}
      style={{ perspective: 1000 }}
    >
      {/* Dynamic Perspective Floor Shadow */}
      <motion.div
        aria-hidden="true"
        style={{ x: shadowX, y: shadowY }}
        className={`absolute -bottom-3 sm:-bottom-4 inset-x-6 sm:inset-x-8 h-8 sm:h-10 rounded-[28px] bg-black/40 dark:bg-black/95 blur-xl pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isHovered ? 'opacity-85 blur-2xl scale-105' : 'opacity-20 blur-lg scale-95'
        }`}
      />

      {/* 3D Card Shell */}
      <motion.div
        style={reduced ? { transform: 'none' } : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="apple-glass h-full rounded-3xl p-5 sm:p-7 md:p-5 lg:p-7 2xl:p-9 transition-colors duration-500 relative overflow-hidden flex flex-col"
      >
        {/* Decorative Corner Registration Marks, Dot Lattice & Glass Sheen */}
        <CardOrnaments
          isDarkMode={isDarkMode}
          isHovered={isHovered}
          accent={index % 2 === 1 ? 'gold' : 'crimson'}
          pointerPos={glarePos}
        />

        {/* Giant Architectural Index Watermark */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-4 right-5 font-display font-bold text-[88px] leading-none select-none transition-all duration-500 ${
            isDarkMode ? 'text-white/[0.03]' : 'text-black/[0.03]'
          } ${isHovered ? 'translate-y-[-4px] opacity-80' : ''}`}
        >
          0{index + 1}
        </span>

        {/* Cursor-Tracking Specular Glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-[inherit]"
          style={{
            opacity: isHovered ? 0.32 : 0,
            background: `radial-gradient(circle 360px at ${glarePos.x}px ${glarePos.y}px, rgba(255, 255, 255, 0.28), transparent 75%)`,
          }}
        />

        {/* Service identity */}
        <div className="relative z-10">
          <div className="flex items-center gap-2.5 min-w-0 mb-6">
            <div
              className={`max-md:bg-[#83142c] max-md:text-white w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${
                isDarkMode
                  ? 'border-white/15 bg-white/5 text-[#D4AF6A]'
                  : 'border-black/10 bg-black/[0.03] text-[#7B1427]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={1.8} />
            </div>
            <span
              className={`font-mono text-xs font-bold tracking-wider ${
                isDarkMode ? 'text-[#D4AF6A]' : 'text-[#7B1427]'
              }`}
            >
              0{index + 1}
            </span>
            <span
              className={`text-[11px] font-mono tracking-[0.16em] md:max-lg:tracking-[0.06em] uppercase font-semibold ${
                isDarkMode ? 'text-white/55' : 'text-ink-500'
              }`}
            >
              / {service.category}
            </span>
          </div>

          <h3
            id={`${id}-title`}
            className={`mb-3 text-2xl sm:text-[28px] font-display font-medium tracking-tight leading-tight ${isDarkMode ? 'text-white' : 'text-ink-900'}`}
          >
            {service.title}
          </h3>
          <p className={`text-[15px] leading-relaxed max-w-xl mb-6 ${secondary}`}>
            {service.shortDesc}
          </p>
        </div>

        <div className={`relative z-10 border-y ${border}`} style={{ perspective: 900 }}>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={`${id}-details`}
            onClick={() => setExpanded(open => !open)}
            className={`flex w-full items-center justify-between gap-3 py-3.5 text-sm font-semibold focus-visible:outline-offset-2 ${accent}`}
          >
            What We Create<span className="sr-only"> for {service.title}</span>
            <ToggleIcon size={18} aria-hidden="true" />
          </button>
          <motion.div
            id={`${id}-details`}
            aria-hidden={!expanded}
            initial={false}
            hidden={!!reduced && !expanded}
            animate={reduced ? undefined : expanded
              ? { height: 'auto', opacity: 1, rotateX: 0 }
              : { height: 0, opacity: 0, rotateX: -12 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden origin-top"
          >
            <div className={`pt-2 pb-5 text-sm ${secondary}`}>
              <ul className={`grid gap-y-2.5 gap-x-5 ${wide ? 'xl:grid-cols-2' : ''}`}>
                {service.features.map(feature => (
                  <li key={feature} className="flex items-start gap-2">
                    <span aria-hidden="true" className={accent}>—</span>
                    {feature}
                  </li>
                ))}
              </ul>
              {service.timelines && (
                <dl className={`mt-4 pt-4 border-t space-y-2 ${border}`}>
                  {service.timelines.map(({ label, duration }) => (
                    <div key={label} className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-between gap-x-3 gap-y-1">
                      <dt className="font-medium">{label}</dt>
                      <dd>{duration}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {service.note && <p className={`mt-4 pt-4 border-t leading-relaxed ${border}`}>{service.note}</p>}
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-4">
          <span className={`text-sm font-medium ${secondary}`}>{service.startingPrice}</span>
          <button
            type="button"
            onClick={onSelect}
            className={`inline-flex min-h-11 items-center gap-1.5 px-3.5 rounded-full text-sm font-semibold transition-colors ${isDarkMode
              ? 'bg-[#D4AF6A]/10 text-[#E5C588] hover:bg-[#D4AF6A]/20'
              : 'bg-[#7B1427]/10 text-[#7B1427] hover:bg-[#7B1427]/15'}`}
          >
            Make Inquiry<span className="sr-only"> for {service.title}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </motion.article>
  );
};

export const ServicesBento: React.FC<ServicesBentoProps> = ({ isDarkMode, onSelectService }) => {
  const reduced = useReducedMotion();
  const Reveal = reduced ? React.Fragment : ClipReveal;

  return (
    <section id="services" className="py-14 px-5 md:py-24 md:px-12 transition-colors duration-700 bg-transparent">
      <div className="max-w-[1400px] mx-auto">
        {/* Section Header + Playful Studio Watchers */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-16"
        >
          <div className="max-w-3xl">
            <Reveal>
              <h2
                className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-6 transition-colors ${
                  isDarkMode ? 'text-white' : 'text-ink-900'
                }`}
              >
                What We{' '}
                {reduced ? (
                  <span className={`font-serif-italic font-bold ${isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'}`}>Build.</span>
                ) : <KineticText
                  text="Build."
                  className={`font-serif-italic font-bold transition-colors ${
                    isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                  }`}
                />}
              </h2>
            </Reveal>

            <p
              className={`text-base sm:text-lg font-normal leading-relaxed transition-colors ${
                isDarkMode ? 'text-white/70' : 'text-ink-500'
              }`}
            >
              What we can create for your brand
            </p>
          </div>

          {!reduced && (
            <div className="self-start lg:self-end">
              <StudioWatchers isDarkMode={isDarkMode} />
            </div>
          )}
        </motion.div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 xl:grid-cols-3 gap-6">
          {servicesData.map((service, index) => (
            <ServiceCard
              key={service.id}
              service={service}
              index={index}
              isDarkMode={isDarkMode}
              onSelect={() => onSelectService(service.title)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
