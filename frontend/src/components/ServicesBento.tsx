import { track } from '../utils/events'
import { ServiceMotion } from './ServiceMotion'
import { ServiceStudy } from './ServiceStudy'
import { useStudioMotion } from '../utils/motion'
import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import type { Project } from '../data/projects';
import { servicesData } from '../data/services';
import type { ServiceItem } from '../types';
import { Monitor, Film, Images, Layout, Palette, Cpu, ArrowUpRight, Minus, Plus } from 'lucide-react';
import { KineticText } from './KineticText';
import { ClipReveal } from './LandoMotion';
import { CardOrnaments } from './CardDecor';
import { LusionHoverSweep, MagneticPull, ScrollDepthLayer, ScrollWordReveal, VelocitySkew } from './NoomoMotion';

const portfolioCategories: Partial<Record<string, Project['category']>> = {
  'web-dev': 'websites',
  'brand-film': 'videos',
  'ai-images': 'images',
};

interface ServicesBentoProps {
  onShowCategory: (category: Project['category']) => void;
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
  category?: Project['category'];
  onShowCategory: ServicesBentoProps['onShowCategory'];
}

const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  index,
  isDarkMode,
  onSelect,
  category,
  onShowCategory,
}) => {
  const reduced = useStudioMotion();
  const [expanded, setExpanded] = useState(false);
  const id = `service-${service.id}`;
  // Flip the wide side each row without changing reading or tab order.
  const wide = index % 4 === 0 || index % 4 === 3;
  const span = wide ? 'md:col-span-3 xl:col-span-2' : 'md:col-span-2 xl:col-span-1';
  const [isHovered, setIsHovered] = useState(false);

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
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    mouseX.set(px / rect.width - 0.5);
    mouseY.set(py / rect.height - 0.5);
    e.currentTarget.style.setProperty('--mx', `${px}px`);
    e.currentTarget.style.setProperty('--my', `${py}px`);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const accent = isDarkMode ? 'text-[#F2D28B]' : 'text-[#7B1427]';
  const border = isDarkMode ? 'border-white/15' : 'border-black/15';
  const secondary = isDarkMode ? 'text-[#F2F0EA]' : 'text-[#1C1C22]';
  const ToggleIcon = expanded ? Minus : Plus;
  const title = (
    <>
      <span
        aria-hidden="true"
        className={`shrink-0 font-mono text-base font-bold transition-all duration-300 ${
          isHovered || reduced ? 'w-5 opacity-100 mr-1.5' : 'w-0 opacity-0 -translate-x-3'
        } ${isDarkMode ? 'text-[#EF4053]' : 'text-[#7B1427]'}`}
      >
        →
      </span>
      {service.title}
    </>
  );

  return (
    <motion.article
      id={id}
      aria-labelledby={`${id}-title`}
      initial={reduced ? false : { y: 46, rotateX: 9, rotateZ: wide ? -1.25 : 1.25, scale: .955 }}
      whileInView={{ y: 0, rotateX: 0, rotateZ: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduced ? 0 : 0.75, delay: reduced ? 0 : index % 2 * .095, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={handlePointerMove}
      onPointerEnter={event => setIsHovered(!reduced && event.pointerType === 'mouse')}
      onPointerLeave={handlePointerLeave}
      data-card-sound="true"
      className={`${span} ${reduced ? '' : 'group awwwards-card'} relative scroll-mt-24`}
      style={{ perspective: 1000 }}
    >
      {/* Dynamic Perspective Floor Shadow */}
      <motion.div
        aria-hidden="true"
        style={{ x: shadowX, y: shadowY }}
        className={`absolute -bottom-3 sm:-bottom-4 inset-x-6 sm:inset-x-8 h-8 sm:h-10 rounded-[28px] bg-black/40 dark:bg-black/95 blur-xl pointer-events-none transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isHovered ? 'opacity-85 blur-2xl scale-105' : 'opacity-20 blur-lg scale-95'
        }`}
      />

      {/* 3D Card Shell */}
      <motion.div
        style={reduced ? { transform: 'none' } : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="apple-glass awwwards-border-glow awwwards-glare h-full rounded-3xl p-5 sm:p-7 md:p-5 lg:p-7 2xl:p-9 transition-colors duration-500 relative overflow-hidden flex flex-col"
      >
        {/* Decorative Corner Registration Marks, Dot Lattice & Glass Sheen */}
        <CardOrnaments
          isDarkMode={isDarkMode}
          isHovered={isHovered}
          accent={index % 2 === 1 ? 'gold' : 'crimson'}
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

        {/* Service identity */}
        <div className="relative z-10">
          <div className="flex items-center gap-2.5 min-w-0 mb-6">
            <div
              className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${
                isDarkMode
                  ? 'border-white/15 bg-white/5 text-[#D4AF6A]'
                  : 'border-black/10 bg-black/[0.03] text-[#7B1427]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={1.8} />
            </div>
            <span
              className={`font-mono text-xs font-bold tracking-wider ${
                isDarkMode ? 'text-[#F2D28B]' : 'text-[#7B1427]'
              }`}
            >
              0{index + 1}
            </span>
            <span
              className={`text-xs font-mono tracking-[0.14em] md:max-lg:tracking-[0.06em] uppercase font-semibold ${
                isDarkMode ? 'text-white' : 'text-[#1C1C22]'
              }`}
            >
              / {service.category}
            </span>
            <ServiceStudy kind={service.iconName} />
          </div>

          <h3
            id={`${id}-title`}
            className={`mb-3 text-2xl sm:text-[28px] font-display font-medium tracking-tight leading-tight transition-colors duration-300 ${
              isDarkMode ? 'text-white group-hover:text-[#EF4053]' : 'text-ink-900 group-hover:text-[#7B1427]'
            }`}
          >
            {category ? (
              <a
                href={`#work-${category}`}
                className="service-destination"
                onClick={event => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  const hash = event.currentTarget.hash;
                  if (location.hash !== hash) history.pushState(null, '', hash);
                  track('service_view', service.id);
                  onShowCategory(category);
                }}
              >
                {title}
              </a>
            ) : (
              <button
                type="button"
                className="service-destination"
                aria-controls={`${id}-details`}
                aria-expanded={expanded}
                onClick={() => {
                  if (!expanded) track('service_view', service.id);
                  setExpanded(true);
                  const details = document.getElementById(`${id}-details`);
                  requestAnimationFrame(() => {
                    details?.focus({ preventScroll: true });
                    details?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
                  });
                }}
              >
                {title}
              </button>
            )}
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
            onClick={() => {
              if (!expanded) track('service_view', service.id);
              setExpanded(open => !open);
            }}
            className={`flex w-full items-center justify-between gap-3 py-3.5 text-sm font-semibold focus-visible:outline-offset-2 ${accent}`}
          >
            What We Create<span className="sr-only"> for {service.title}</span>
            <ToggleIcon size={18} aria-hidden="true" />
          </button>
          <motion.div
            id={`${id}-details`}
            tabIndex={-1}
            role="region"
            aria-labelledby={`${id}-title`}
            aria-hidden={!expanded}
            initial={false}
            hidden={!!reduced && !expanded}
            animate={reduced ? { height: "auto", opacity: 1, rotateX: 0 } : expanded
              ? { height: 'auto', opacity: 1, rotateX: 0 }
              : { height: 0, opacity: 0, rotateX: -12 }}
            transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden origin-top scroll-mt-40 focus-visible:outline-offset-2"
          >
            <div className={`pt-2 pb-5 text-sm ${secondary}`}>
              {expanded && <ServiceMotion kind={service.iconName} />}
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
              <p className="mt-3 text-[13px] leading-relaxed">{service.timelines
                ? 'Timelines start once we receive your advance and all required materials.'
                : 'We’ll confirm the timeline when you enquire.'}</p>
              {service.note && <p className={`mt-4 pt-4 border-t leading-relaxed ${border}`}>{service.note}</p>}
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-4">
          <span className={`text-sm font-medium ${secondary}`}>{service.startingPrice}</span>
          <MagneticPull strength={0.18}>
            <LusionHoverSweep>
              <button
                type="button"
                onClick={onSelect}
                className={`inline-flex min-h-11 items-center gap-1.5 px-4 rounded-full text-sm font-semibold transition-colors ${isDarkMode
                  ? 'bg-[#D4AF6A]/10 text-[#E5C588] hover:bg-[#D4AF6A]/20'
                  : 'bg-[#7B1427]/10 text-[#7B1427] hover:bg-[#7B1427]/15'}`}
              >
                Make Inquiry<span className="sr-only"> for {service.title}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </LusionHoverSweep>
          </MagneticPull>
        </div>

        {/* Bottom Lusion Sweeping Laser Hairline */}
        <div
          aria-hidden="true"
          className={`pointer-events-none relative z-10 mt-3 h-[1.5px] bg-gradient-to-r transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isDarkMode
              ? 'from-[#D92638] via-[#D4AF6A] to-transparent'
              : 'from-[#7B1427] via-[#9A7B3E] to-transparent'
          } ${isHovered ? 'w-full opacity-100' : 'w-0 opacity-0'}`}
        />
      </motion.div>
    </motion.article>
  );
};

export const ServicesBento: React.FC<ServicesBentoProps> = ({ isDarkMode, onSelectService, onShowCategory }) => {
  const reduced = useStudioMotion();
  const Reveal = reduced ? React.Fragment : ClipReveal;

  return (
    <section id="services" className="py-14 px-5 md:py-24 md:px-12 transition-colors duration-700 bg-transparent">
      <div className="max-w-[1400px] mx-auto">
        {/* Section Header */}
        <div className="mb-14 sm:mb-16">
          <div className="max-w-3xl">
            <Reveal>
              <h2
                className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-5 transition-colors ${
                  isDarkMode ? 'text-white' : 'text-ink-900'
                }`}
              >
                What We{' '}
                {reduced ? (
                  <span className={`font-serif-italic font-bold text-[1.12em] ${isDarkMode ? 'text-[#EF4053]' : 'text-[#7B1427]'}`}>Build.</span>
                ) : <KineticText
                  text="Build."
                  className={`font-serif-italic font-bold text-[1.12em] transition-colors ${
                    isDarkMode ? 'text-[#EF4053]' : 'text-[#7B1427]'
                  }`}
                />}
              </h2>
            </Reveal>

            <ScrollWordReveal
              text="Custom websites, bold motion visuals, and automated systems designed around how your business grows."
              className={`text-base sm:text-lg font-normal leading-relaxed transition-colors ${
                isDarkMode ? 'text-[#F2F0EA]' : 'text-[#202026]'
              }`}
            />
          </div>
        </div>

        {/* Asymmetric Bento Grid with Lusion Multi-Plane Parallax */}
        <VelocitySkew maxSkew={0.9}>
          <div className="awwwards-grid grid grid-cols-1 md:grid-cols-5 xl:grid-cols-3 gap-6">
            {servicesData.map((service, index) => {
              const category = portfolioCategories[service.id];
              return (
                <ScrollDepthLayer
                  key={service.id}
                  offset={reduced ? 0 : index % 2 === 0 ? 10 : -10}
                  className={index % 4 === 0 || index % 4 === 3 ? 'md:col-span-3 xl:col-span-2' : 'md:col-span-2 xl:col-span-1'}
                >
                  <ServiceCard
                    service={service}
                    index={index}
                    isDarkMode={isDarkMode}
                    category={category}
                    onShowCategory={onShowCategory}
                    onSelect={() => {
                      track('service_selected', service.id);
                      onSelectService(service.title);
                    }}
                  />
                </ScrollDepthLayer>
              );
            })}
          </div>
        </VelocitySkew>
      </div>
    </section>
  );
};
