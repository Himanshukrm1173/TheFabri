import React, { useRef } from 'react';
import { useInView } from 'framer-motion';
import { ArrowRight, Check, Package, Play } from 'lucide-react';
import { LusionText } from './LusionText';
import { packages } from '../data/approvedOffers';
import './fabri-motion-pass.css';

function LaunchAssembly() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: .6 });
  return (
    <div ref={ref} className="fm-launch" data-assembled={inView} aria-hidden="true">
      <span className="fm-launch-page"><i /><i /><i /></span>
      <span className="fm-launch-product"><Package size={23} strokeWidth={1.4} /></span>
      <span className="fm-launch-video"><Play size={16} strokeWidth={1.5} /></span>
    </div>
  );
}

export function PricingSection({ isDarkMode, onSelectPlan }: { isDarkMode: boolean; onSelectPlan: (name: string) => void }) {
  const muted = isDarkMode ? 'text-white/75' : 'text-ink-600';
  return (
    <section id="pricing" aria-labelledby="packages-heading" className="scroll-mt-24 border-t border-current/10 px-6 py-24 md:px-12">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-12 max-w-2xl">
          <p className="mb-3 font-mono text-xs uppercase tracking-[.2em] text-fabri-accent">Packages</p>
          <h2 id="packages-heading" className="font-display text-4xl font-medium tracking-tight sm:text-6xl">Ready for your <LusionText text="next launch?" className="font-serif-italic font-bold text-fabri-accent" /></h2>
          <p className={'mt-5 text-base leading-relaxed sm:text-lg ' + muted}>Choose a starting point. Tell us what you need, and we’ll confirm what’s included and send a written quote.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {packages.map((p, index) => (
            <article key={p.name} className="apple-glass flex h-full flex-col rounded-3xl p-6 sm:p-8">
              <span className="font-mono text-xs tracking-[.2em] text-fabri-accent">0{index + 1}</span>
              <h3 className="mt-4 font-display text-2xl font-medium">{p.name}</h3>
              <p className={'mt-3 text-sm leading-relaxed ' + muted}>{p.summary}</p>
              {p.name === 'Product Launch' && <LaunchAssembly />}
              <ul className="mb-8 mt-5 flex-1 space-y-3 border-t border-current/10 pt-5 text-sm">
                {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 shrink-0 text-fabri-accent" size={15} aria-hidden="true" />{f}</li>)}
              </ul>
              <button type="button" onClick={() => onSelectPlan(p.name)} aria-label={'Enquire about ' + p.name}
                className={'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ' + (isDarkMode ? 'bg-fabri-paper text-fabri-ink hover:bg-cream-200' : 'bg-burgundy text-white hover:bg-burgundy-dark')}>
                Enquire <ArrowRight size={15} aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
