import { useStudioMotion } from '../utils/motion';
import React from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { MagneticPull, LusionHoverSweep } from './NoomoMotion';
import { RollingText } from './LandoMotion';
import { KineticText } from './KineticText';
import type { Project } from '../data/projects';
import { AdaptiveCloth } from './AdaptiveCloth';

interface WorkPreviewProps {
  projects: Project[];
  isDarkMode: boolean;
  onViewPortfolio: () => void;
}

export const WorkPreview: React.FC<WorkPreviewProps> = ({
  isDarkMode,
  projects,
  onViewPortfolio,
}) => {
  const cards = projects.filter(p => p.category === 'websites' && p.featured && p.liveUrl).slice(0, 3);
  if (!cards.length) return null;

  return <PreviewCards cards={cards} isDarkMode={isDarkMode} onViewPortfolio={onViewPortfolio} />;
};

// Projects arrive asynchronously. Attach the observer only once the grid exists.
function PreviewCards({ cards, isDarkMode, onViewPortfolio }: Omit<WorkPreviewProps, 'projects'> & { cards: Project[] }) {
  const reduced = useStudioMotion();
  // The 8:5 frame reserves its space while the original images wait offscreen.
  const pairs = React.useRef<HTMLDivElement>(null);
  const nearby = useInView(pairs, { once: true, margin: '280px 0px' });
  return (
    <section
      aria-labelledby="preview-heading"
      className={`studio-preview relative ${isDarkMode ? 'text-white' : 'text-[#111111]'}`}
    >
      <div className="preview-layout mx-auto">
        <div className="preview-intro">
          <div>
            <div className="flex items-center gap-3 mb-4 text-xs uppercase tracking-[0.18em] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4053]" aria-hidden="true" />
              Selected Work
            </div>
            <h2 id="preview-heading">
              <span className="inline-block">Their Vision.</span>{' '}
              <KineticText
                text="Our Craft."
                className="font-serif-italic font-bold text-[1.12em] text-[#7B1427] dark:text-[#EF4053]"
              />
            </h2>
            <p className="text-base leading-relaxed opacity-75">
              Explore how we transformed our clients’ ideas into working websites.
            </p>
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          >
            <MagneticPull strength={0.22}>
              <LusionHoverSweep>
                <button
                  onClick={onViewPortfolio}
                  className={`group inline-flex items-center gap-2.5 min-h-[44px] pl-4 pr-2 py-1.5 rounded-full text-[13px] font-semibold transition-all duration-300 shadow-sm hover:scale-[1.02] active:scale-[0.98] ${
                    isDarkMode
                      ? 'bg-white hover:bg-neutral-100 text-[#09090C]'
                      : 'bg-[#09090C] hover:bg-black text-white'
                  }`}
                >
                  <RollingText text="View Portfolio" />
                  <span
                    aria-hidden="true"
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-sans text-sm transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 ${
                      isDarkMode
                        ? 'bg-[#09090C] text-white group-hover:bg-[#7B1427]'
                        : 'bg-white text-[#09090C] group-hover:bg-[#D92638] group-hover:text-white'
                    }`}
                  >
                    →
                  </span>
                </button>
              </LusionHoverSweep>
            </MagneticPull>
          </motion.div>
        </div>

        <div ref={pairs} className="preview-pairs">
          {cards.map((card, index) => (
            <motion.article
              key={card.id}
              className="preview-project min-w-0"
              data-card-sound="true"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '60px' }}
              transition={{ duration: reduced ? 0 : 0.55, delay: reduced ? 0 : index * 0.06 }}
            >
              <a
                href={card.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${card.name} (opens in a new tab)`}
                draggable={false}
                className="preview-link"
              >
                <div className="preview-image">
                  {nearby && <AdaptiveCloth
                    project={card}
                    index={index}
                    reduced={reduced}
                    framed
                    aspect={1.6}
                    className="w-full h-full"
                  />}
                </div>
                <div className="preview-caption">
                  <div>
                    <div className="preview-category">
                      <span>0{index + 1}</span> {card.categoryLabel}
                    </div>
                    <h3>{card.name}</h3>
                  </div>
                  <span className="preview-arrow" aria-hidden="true">
                    <ArrowUpRight size={17} />
                  </span>
                </div>
              </a>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};
