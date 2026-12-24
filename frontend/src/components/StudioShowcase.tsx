import React, { useState, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  useVelocity,
} from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { projectsData, type Project } from '../data/projects';
import { KineticText } from './KineticText';
import { MagneticPull, LusionHoverSweep } from './NoomoMotion';

interface StudioShowcaseProps {
  isDarkMode: boolean;
  onDiscussProject: () => void;
}

interface IndexRowProps {
  project: Project;
  index: number;
  isActive: boolean;
  isDarkMode: boolean;
  onHover: () => void;
}

const LusionIndexRow: React.FC<IndexRowProps> = ({
  project,
  index,
  isActive,
  isDarkMode,
  onHover,
}) => {
  return (
    <motion.a
      href={project.liveUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${project.name} (opens in a new tab)`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={onHover}
      data-card-sound="true"
      className={`group block focus-visible:outline-offset-4 relative py-6 sm:py-8 border-b cursor-pointer select-none transition-colors duration-300 ${
        isDarkMode ? 'border-white/10' : 'border-black/10'
      }`}
    >
      {/* Sweeping Laser Underline */}
      <div
        aria-hidden="true"
        className={`absolute bottom-0 left-0 h-[1.5px] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#D92638] via-[#D4AF6A] to-transparent'
            : 'bg-gradient-to-r from-[#7B1427] via-[#9A7B3E] to-transparent'
        } ${isActive ? 'w-full opacity-100' : 'w-0 opacity-0'}`}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-6">
        {/* Left: Index + Sliding Arrow + Project Title */}
        <div className="flex items-center gap-4 sm:gap-8 min-w-0">
          <span
            className={`font-mono text-xs sm:text-sm font-semibold transition-colors duration-300 ${
              isActive
                ? isDarkMode
                  ? 'text-[#D4AF6A]'
                  : 'text-[#7B1427]'
                : isDarkMode
                ? 'text-white/40'
                : 'text-ink-400'
            }`}
          >
            0{index + 1}
          </span>

          <div className="flex items-center min-w-0">
            <span
              className={`inline-block font-mono font-bold text-xl sm:text-3xl transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isActive
                  ? 'w-6 sm:w-8 opacity-100 translate-x-0 mr-2'
                  : 'w-0 opacity-0 -translate-x-4 mr-0'
              } ${isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'}`}
            >
              →
            </span>
            <div className="min-w-0">
              <h3
                className={`text-2xl sm:text-3xl lg:text-[40px] font-display font-medium tracking-tight leading-tight text-balance transition-colors duration-300 ${
                  isActive
                    ? isDarkMode
                      ? 'text-white'
                      : 'text-[#7B1427]'
                    : isDarkMode
                    ? 'text-white/85'
                    : 'text-ink-900'
                }`}
              >
                {project.name}
              </h3>
              <p className="mt-2 max-w-xl text-sm sm:text-base leading-relaxed opacity-75">
                {project.description}
              </p>
            </div>
          </div>
        </div>

        {/* Live website link */}
        <div className="flex items-center justify-between md:justify-end shrink-0 gap-4 pl-8 md:pl-0">
          <span
            className={`text-xs sm:text-sm font-mono tracking-wider uppercase transition-all duration-300 ${
              isActive
                ? isDarkMode
                  ? 'text-[#D4AF6A] -translate-x-1'
                  : 'text-[#7B1427] -translate-x-1'
                : isDarkMode
                ? 'text-white/55'
                : 'text-ink-500'
            }`}
          >
            Visit website
          </span>

          <div
            className={`w-10 h-10 rounded-full border flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
              isActive
                ? isDarkMode
                  ? 'bg-white text-black border-white scale-110'
                  : 'bg-[#111111] text-white border-[#111111] scale-110'
                : isDarkMode
                ? 'border-white/15 text-white/60'
                : 'border-black/15 text-ink-600'
            }`}
          >
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>
      </div>
    </motion.a>
  );
};

export const StudioShowcase: React.FC<StudioShowcaseProps> = ({
  isDarkMode,
  onDiscussProject,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);

  // Scroll-scrubbed kinetic studio typography band
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });
  const marqueeX = useTransform(smoothScroll, [0, 1], ['4%', '-20%']);

  // Floating cursor-following project cover with 3D velocity tilt physics
  const pointerX = useMotionValue(-300);
  const pointerY = useMotionValue(-300);
  const portalX = useSpring(pointerX, { stiffness: 180, damping: 24, mass: 0.5 });
  const portalY = useSpring(pointerY, { stiffness: 180, damping: 24, mass: 0.5 });
  const velX = useVelocity(portalX);
  const velY = useVelocity(portalY);
  const portalRotateY = useSpring(useTransform(velX, [-900, 900], [-14, 14]), { stiffness: 160, damping: 22 });
  const portalRotateX = useSpring(useTransform(velY, [-900, 900], [12, -12]), { stiffness: 160, damping: 22 });
  const portalSkewZ = useSpring(useTransform(velX, [-900, 900], [-4, 4]), { stiffness: 160, damping: 22 });

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    pointerX.set(e.clientX + 28);
    pointerY.set(e.clientY - 110);
  };

  return (
    <section
      ref={sectionRef}
      id="work"
      onMouseMove={handlePointerMove}
      className={`py-24 sm:py-32 transition-colors duration-700 relative overflow-hidden bg-transparent ${
        isDarkMode ? 'text-white' : 'text-[#111111]'
      }`}
    >
      {/* Subtle Scroll-Scrubbed Kinetic Band */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none mb-10 sm:mb-16 py-3 sm:py-4 overflow-hidden"
      >
        <motion.div
          style={{ x: marqueeX }}
          className="whitespace-nowrap will-change-transform"
        >
          <span
            className={`inline-block text-[48px] sm:text-[78px] lg:text-[104px] font-serif-italic font-bold tracking-tight leading-[1.28] ${
              isDarkMode ? 'text-white/[0.05]' : 'text-black/[0.04]'
            }`}
          >
            The Fabri · Custom Websites · AI Images · AI Videos · Brand Design · The Fabri · Custom Websites ·
          </span>
        </motion.div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 md:px-12">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14 sm:mb-16"
        >
          <div className="max-w-2xl">
            <h2
              className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.08] mb-4 ${
                isDarkMode ? 'text-white' : 'text-ink-900'
              }`}
            >
              Our Work{' '}
              <KineticText
                text="Speaks."
                className={`font-serif-italic font-bold ${
                  isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                }`}
              />
            </h2>

            <p
              className={`text-base sm:text-lg font-normal leading-relaxed ${
                isDarkMode ? 'text-white/70' : 'text-ink-500'
              }`}
            >
              Explore the live websites.
            </p>
          </div>

          <MagneticPull strength={0.22}>
            <LusionHoverSweep>
              <button
                type="button"
                onClick={onDiscussProject}
                className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
              >
                Discuss a Similar Project <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </LusionHoverSweep>
          </MagneticPull>
        </motion.div>

        {/* Interactive Editorial Index List */}
        <div
          className={`border-t ${isDarkMode ? 'border-white/10' : 'border-black/10'}`}
          onMouseLeave={() => setHoveredProject(null)}
        >
          {projectsData.map((project, index) => (
            <LusionIndexRow
              key={project.id}
              project={project}
              index={index}
              isActive={hoveredProject?.id === project.id}
              isDarkMode={isDarkMode}
              onHover={() => setHoveredProject(project)}
            />
          ))}
        </div>
      </div>

      {/* Desktop Floating Cursor-Following project cover */}
      <AnimatePresence>
        {hoveredProject && (
          <motion.div
            key={hoveredProject.id}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.85, rotate: 2 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{
              x: portalX,
              y: portalY,
              rotateX: portalRotateX,
              rotateY: portalRotateY,
              rotateZ: portalSkewZ,
              transformPerspective: 900,
            }}
            className="hidden lg:block fixed top-0 left-0 z-40 pointer-events-none w-[340px] aspect-[16/10] rounded-2xl overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.45)] border border-white/25 bg-black"
          >
            <img
              src={hoveredProject.thumbnail}
              alt=""
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white">
              <span className="text-[11px] font-mono uppercase tracking-wider text-white/80">
                {hoveredProject.categoryLabel}
              </span>
              <span className="text-[11px] font-mono text-[#D4AF6A]">
                Visit website ↗
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
