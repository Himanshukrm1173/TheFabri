import React, { useState, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { servicesData } from '../data/services';
import { ServiceModal } from './ServiceModal';
import { ServiceItem } from '../types';
import { Monitor, Film, Layout, Palette, Cpu, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { LusionText } from './LusionText';
import './fabri-motion-pass.css';

interface ServicesBentoProps {
  isDarkMode: boolean;
  onSelectService: (serviceTitle: string) => void;
}

const iconMap: Record<string, React.ElementType> = {
  Globe: Monitor,
  Film: Film,
  Layout: Layout,
  Palette: Palette,
  Cpu: Cpu,
};

interface LusionServiceCardProps {
  service: ServiceItem;
  index: number;
  isDarkMode: boolean;
  isHighlighted: boolean;
  onSelect: () => void;
  onPreview: () => void;
}

function ServicePrism({ service, animate = false, inline = false }: { service: string; animate?: boolean; inline?: boolean }) {
  return (
    <div className={inline ? 'fm-prism fm-prism-inline' : 'fm-prism fm-prism-shared'} aria-hidden="true">
      <div className="fm-prism-facet" />
      <div
        key={service}
        data-prism-service={service}
        className={'fm-prism-shapes' + (animate ? ' fm-prism-assemble' : '')}
      >
        <span /><span />{service !== 'ai-automation' && <span />}
      </div>
    </div>
  );
}

const LusionServiceCard: React.FC<LusionServiceCardProps> = ({
  service,
  index,
  isDarkMode,
  isHighlighted,
  onSelect,
  onPreview,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 0, y: 0 });

  const Icon = iconMap[service.iconName] || Monitor;

  // Spring physics setup matching Lusion's organic tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 24, stiffness: 220, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), springConfig);
  const scale = useSpring(isHovered ? 1.025 : 1, springConfig);

  const shadowX = useSpring(useTransform(mouseX, [-0.5, 0.5], [10, -10]), springConfig);
  const shadowY = useSpring(useTransform(mouseY, [-0.5, 0.5], [14, 26]), springConfig);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current || !isHovered) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
    setGlarePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    onPreview();
    if (reducedMotion) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={cardRef}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-label={service.id === 'ai-automation' ? 'Try Our Chatbot' : 'Learn about ' + service.title}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(); } }}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) onPreview(); }}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handleMouseLeave}
      className={`${service.colSpan || 'col-span-1'} fm-service-card group relative cursor-pointer select-none`}
      style={{ perspective: 1000 }}
    >
      {/* 1. Lusion Dynamic Perspective Floor Shadow */}
      <motion.div
        aria-hidden="true"
        style={{
          x: shadowX,
          y: shadowY,
        }}
        className={`absolute -bottom-3 sm:-bottom-4 inset-x-6 sm:inset-x-8 h-8 sm:h-10 rounded-[28px] bg-black/40 dark:bg-black/95 blur-xl pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isHovered ? 'opacity-90 blur-2xl scale-110' : 'opacity-20 blur-lg scale-95'
        }`}
      />

      {/* 2. 3D Card Shell with transform-style: preserve-3d */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: 'preserve-3d',
        }}
        className={`apple-glass rounded-3xl p-8 sm:p-10 transition-colors duration-500 relative overflow-hidden flex flex-col justify-between h-full ${
          isHighlighted && !isDarkMode ? 'ring-2 ring-burgundy/30' : ''
        }`}
      >
        {/* Lusion Dynamic Cursor-Tracking Glare Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-[inherit]"
          style={{
            opacity: isHovered ? 0.35 : 0,
            background: `radial-gradient(circle 380px at ${glarePos.x}px ${glarePos.y}px, rgba(255, 255, 255, 0.3), transparent 75%)`,
          }}
        />

        {/* Top Header Row with Category & Starting Price (pops in 3D) */}
        <div style={{ transform: 'translateZ(20px)' }}>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div 
                className="apple-glass-pill w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                style={{ transform: 'translateZ(25px)' }}
              >
                <Icon className={`w-6 h-6 ${isDarkMode ? 'text-fabri-accent' : 'text-burgundy'}`} />
              </div>
              <span className={`text-[12px] font-mono tracking-wider uppercase font-semibold ${
                isDarkMode ? 'text-white/70' : 'text-ink-600'
              }`}>
                {service.category}
              </span>
            </div>

            <span 
              className="apple-glass-pill text-xs font-mono px-3 py-1.5 rounded-full font-medium"
              style={{ transform: 'translateZ(25px)' }}
            >
              {service.startingPrice}
            </span>
          </div>

          <ServicePrism service={service.id} inline />

          {/* Title with Lusion Sliding Arrow Prefix */}
          <div className="flex items-center overflow-hidden mb-4" style={{ transform: 'translateZ(30px)' }}>
            <span className={`inline-block font-mono font-bold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered 
                ? 'w-5 opacity-100 translate-x-0 mr-1.5' 
                : 'w-0 opacity-0 -translate-x-3 mr-0'
            } ${isDarkMode ? 'text-fabri-accent' : 'text-burgundy'}`}>
              →
            </span>
            <h3 className={`text-2xl sm:text-3xl font-display font-medium tracking-tight transition-colors ${
              isDarkMode ? 'text-white group-hover:text-fabri-accent' : 'text-ink-900 group-hover:text-burgundy'
            }`}>
              {service.title}
            </h3>
          </div>
          
          <p className={`text-sm sm:text-base leading-relaxed mb-8 ${
            isDarkMode ? 'text-white/70' : 'text-ink-500'
          }`}>
            {service.shortDesc}
          </p>

          {/* Feature Checklist */}
          <ul className="space-y-2.5 mb-8" style={{ transform: 'translateZ(15px)' }}>
            {service.features.map((feature, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm">
                <CheckCircle2 className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                  isDarkMode ? 'text-fabri-accent' : 'text-burgundy'
                }`} />
                <span className={isDarkMode ? 'text-white/80' : 'text-ink-700'}>
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Action Footer (pops in 3D) */}
        <div 
          style={{ transform: 'translateZ(20px)' }}
          className={`pt-6 border-t flex items-center justify-between mt-auto ${
            isDarkMode ? 'border-white/10' : 'border-black/5'
          }`}
        >
          <div
            className={`inline-flex items-center gap-2 text-xs sm:text-sm font-semibold transition-all group-hover:translate-x-1 ${
              isDarkMode 
                ? 'text-fabri-accent group-hover:text-white'
                : 'text-ink-900 group-hover:text-burgundy'
            }`}
          >
            <span>{service.id === 'ai-automation' ? 'Try Our Chatbot' : 'View Scope & Deliverables'}</span>
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-xs font-mono ${
              isDarkMode ? 'text-white/40' : 'text-ink-400'
            }`}>
              0{index + 1}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export const ServicesBento: React.FC<ServicesBentoProps> = ({ isDarkMode, onSelectService }) => {
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);
  const [prismService, setPrismService] = useState<string | null>(null);
  return (
    <section id="services" className="py-24 px-6 md:px-12 transition-colors duration-700 bg-transparent">
      <div className="max-w-[1400px] mx-auto">
        
        {/* Section Header */}
        <div className="fm-services-intro mb-16">
          <div className="max-w-3xl">
            <h2 className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-6 transition-colors ${
              isDarkMode ? 'text-white' : 'text-ink-900'
            }`}>
              Everything Your Brand Needs to{' '}
              <LusionText
                text="Stand Out."
                className={`font-serif-italic font-bold transition-colors ${
                  isDarkMode ? 'text-fabri-accent' : 'text-[#7B1427]'
                }`}
              />
            </h2>

            <p className={`text-base sm:text-lg font-normal leading-relaxed transition-colors ${
              isDarkMode ? 'text-white/70' : 'text-ink-500'
            }`}>
              We build custom websites, create AI videos, and make chatbots that answer questions and help people get in touch.
            </p>
          </div>
          <ServicePrism key={prismService ?? 'initial'} service={prismService ?? 'web-dev'} animate={prismService !== null} />
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {servicesData.map((service, index) => {
            const isHighlighted = service.id === 'ai-automation';
            return (
              <LusionServiceCard
                key={service.id}
                service={service}
                index={index}
                isDarkMode={isDarkMode}
                isHighlighted={isHighlighted}
                onPreview={() => setPrismService(service.id)}
                onSelect={() => service.id === 'ai-automation' ? onSelectService('Chatbots') : setActiveService(service)}
              />
            );
          })}
        </div>

        {/* Dedicated Service Scope Details Popup Modal */}
        <ServiceModal
          service={activeService}
          isOpen={!!activeService}
          onClose={() => setActiveService(null)}
          onBookService={(serviceTitle) => onSelectService(serviceTitle)}
        />

      </div>
    </section>
  );
};
