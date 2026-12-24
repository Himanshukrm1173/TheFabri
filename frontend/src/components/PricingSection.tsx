import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { KineticText } from './KineticText';
import { ClipReveal } from './LandoMotion';
import { videoTimeline, websiteTimelines } from '../data/delivery';

interface PricingSectionProps {
  isDarkMode: boolean;
  onMakeInquiry: () => void;
}

export function PricingSection({ isDarkMode, onMakeInquiry }: PricingSectionProps) {
  const reduced = useReducedMotion();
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

            <p className={`max-w-2xl text-base sm:text-lg font-normal leading-relaxed transition-colors ${
              isDarkMode ? 'text-white/70' : 'text-ink-500'
            }`}>
              Tell us what you need, and we’ll prepare a personalised quote with a clear scope and timeline.
            </p>
            <button type="button" onClick={onMakeInquiry} data-card-sound="true"
              className={`mt-6 inline-flex items-center gap-4 rounded-full px-6 py-3.5 text-sm font-medium transition-colors ${
                isDarkMode ? 'bg-white text-ink-900 hover:bg-cream-100' : 'bg-ink-900 text-white hover:bg-[#7B1427]'
              }`}>
              Make Inquiry <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="apple-glass w-full lg:max-w-sm shrink-0 rounded-3xl px-5 py-6 sm:p-8">
            <h3 className="text-xs font-mono uppercase tracking-wider mb-2">Typical delivery</h3>
            <dl className="divide-y divide-black/10 dark:divide-white/15">
              {[videoTimeline, ...websiteTimelines].map(({ label, duration }) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm">
                  <dt>{label}</dt>
                  <dd className="font-semibold whitespace-nowrap">{duration}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm leading-relaxed opacity-75">
              We’ll confirm the timeline for complex projects during enquiry.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
