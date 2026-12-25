import { useStudioMotion } from '../utils/motion'
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { CardOrnaments } from './CardDecor';
import { KineticText } from './KineticText';
import { ClipReveal, RollingText } from './LandoMotion';
import { LusionHoverSweep, MagneticPull, ScrollWordReveal, VelocitySkew } from './NoomoMotion';
import { videoTimeline, websiteTimelines } from '../data/delivery';

interface PricingSectionProps {
  isDarkMode: boolean;
  onMakeInquiry: () => void;
}

export function PricingSection({ isDarkMode, onMakeInquiry }: PricingSectionProps) {
  const reduced = useStudioMotion();
  const [cardHovered, setCardHovered] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | undefined>(undefined);
  return (
    <section id="pricing" className={`py-14 px-5 md:py-24 md:px-12 transition-colors duration-700 bg-transparent ${
      isDarkMode ? 'text-white' : 'text-[#111111]'
    }`}>
      <div className="max-w-[1400px] mx-auto">

        {/* Section Header */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-10"
        >
          <div className="max-w-4xl">
            <ClipReveal>
              <h2 className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-4 transition-colors ${
                isDarkMode ? 'text-white' : 'text-ink-900'
              }`}>
                Every Project Is Different.<br />
                <KineticText
                  text="So Is Every Quote."
                  className={`font-serif-italic font-bold transition-colors ${
                    isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                  }`}
                />
              </h2>
            </ClipReveal>

            <ScrollWordReveal
              text="Tell us what you have in mind. We’ll prepare a tailored quote detailing what’s included, how much it costs and when it will be delivered."
              className={`max-w-2xl text-base sm:text-lg font-normal leading-relaxed transition-colors ${
                isDarkMode ? 'text-white/75' : 'text-ink-600'
              }`}
            />
            <div className="mt-6">
              <MagneticPull strength={0.22}>
                <LusionHoverSweep>
                  <button type="button" onClick={onMakeInquiry} data-card-sound="true"
                    className={`inline-flex items-center gap-4 rounded-full px-6 py-3.5 text-sm font-medium transition-colors ${
                      isDarkMode ? 'bg-white text-ink-900 hover:bg-cream-100' : 'bg-ink-900 text-white hover:bg-[#7B1427]'
                    }`}>
                    <RollingText text="Make Inquiry" /> <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </LusionHoverSweep>
              </MagneticPull>
            </div>
          </div>

          <VelocitySkew maxSkew={1.0} className="w-full lg:max-w-sm shrink-0">
            <div
              onMouseEnter={() => setCardHovered(true)}
              onMouseLeave={() => setCardHovered(false)}
              onMouseMove={(e) => {
                if (reduced) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setPointerPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
              }}
              className="apple-glass relative overflow-hidden w-full rounded-3xl px-5 py-6 sm:p-8"
            >
              <CardOrnaments
                isDarkMode={isDarkMode}
                isHovered={cardHovered}
                accent={isDarkMode ? 'gold' : 'crimson'}
                pointerPos={pointerPos}
              />
              <h3 className="text-xs font-mono uppercase tracking-wider mb-2 relative z-10">Typical delivery</h3>
            <dl className="divide-y divide-black/10 dark:divide-white/15">
              {[videoTimeline, ...websiteTimelines].map(({ label, duration }) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm">
                  <dt>{label}</dt>
                  <dd className="font-semibold whitespace-nowrap">{duration}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm leading-relaxed opacity-75">
              Timelines start once we receive your advance and all required materials.
            </p>
              <p className="mt-2 text-sm leading-relaxed opacity-75">
                For other services and complex projects, we’ll confirm delivery when you enquire.
              </p>
              <div className="flex flex-wrap gap-4 text-sm mt-3 underline underline-offset-4"><a href="/terms/#payment">Payments</a><a href="/faq/#timeline">Delivery FAQ</a><a href="/terms/#refunds">Refunds</a></div>
            </div>
          </VelocitySkew>
        </motion.div>
      </div>
    </section>
  );
}
