import React, { useState } from 'react';
import { LusionText } from './LusionText';
import { pricingPlans } from '../data/pricing';
import { Check, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

interface PricingSectionProps {
  isDarkMode: boolean;
  onSelectPlan: (planName: string) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({ isDarkMode, onSelectPlan }) => {
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

  return (
    <section id="pricing" className={`py-24 px-6 md:px-12 border-t transition-colors duration-700 bg-transparent ${
      isDarkMode ? 'border-white/10 text-white' : 'border-black/5 text-[#111111]'
    }`}>
      <div className="max-w-[1400px] mx-auto">
        
        {/* Section Header with Currency Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <h2 className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-4 transition-colors ${
              isDarkMode ? 'text-white' : 'text-ink-900'
            }`}>
              Clear Pricing.{' '}
              <LusionText
                text="Zero Surprises."
                className={`font-serif-italic font-bold transition-colors ${
                  isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                }`}
              />
            </h2>

            <p className={`text-base sm:text-lg font-normal leading-relaxed transition-colors ${
              isDarkMode ? 'text-white/70' : 'text-ink-500'
            }`}>
              We operate with transparent, scoped packages so you know exactly what you get, when it delivers, and what it costs.
            </p>
          </div>

          {/* Currency Toggle */}
          <div className="apple-glass-pill flex items-center gap-2 p-1 rounded-full shadow-sm self-start md:self-end transition-colors">
            <button
              onClick={() => setCurrency('INR')}
              className={`px-4 py-1.5 rounded-full text-xs font-mono font-medium transition ${
                currency === 'INR'
                  ? isDarkMode ? 'bg-white text-black shadow-sm' : 'bg-ink-900 text-white shadow-sm'
                  : isDarkMode ? 'text-white/70 hover:text-white' : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              INR (₹)
            </button>
            <button
              onClick={() => setCurrency('USD')}
              className={`px-4 py-1.5 rounded-full text-xs font-mono font-medium transition ${
                currency === 'USD'
                  ? isDarkMode ? 'bg-white text-black shadow-sm' : 'bg-ink-900 text-white shadow-sm'
                  : isDarkMode ? 'text-white/70 hover:text-white' : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              USD ($)
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pricingPlans.map((plan) => {
            const price = currency === 'INR' ? plan.priceInr : plan.priceUsd;

            return (
              <div
                key={plan.id}
                className={`apple-glass rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 relative ${
                  plan.popular
                    ? isDarkMode 
                      ? 'ring-2 ring-accent-lime/60 lg:-translate-y-2 shadow-2xl'
                      : 'ring-2 ring-burgundy/40 lg:-translate-y-2 shadow-2xl'
                    : 'hover:-translate-y-3.5 hover:shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'
                }`}
              >
                {/* Popular Ribbon */}
                {plan.popular && (
                  <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider shadow-sm flex items-center gap-1 ${
                    isDarkMode 
                      ? 'bg-accent-lime text-ink-900' 
                      : 'bg-[#111111] text-white shadow-md'
                  }`}>
                    <Sparkles className="w-3 h-3" />
                    Most Popular
                  </div>
                )}

                <div>
                  <div className="mb-6">
                    <span className={`text-xs font-mono uppercase tracking-wider block mb-1 ${
                      isDarkMode ? 'text-white/60' : 'text-ink-500'
                    }`}>
                      {plan.tagline}
                    </span>
                    <h3 className={`text-2xl font-display font-medium tracking-tight ${
                      isDarkMode ? 'text-white' : 'text-ink-900'
                    }`}>
                      {plan.name}
                    </h3>
                  </div>

                  {/* Price Tag */}
                  <div className={`mb-6 pb-6 border-b ${isDarkMode ? 'border-white/10' : 'border-black/5'}`}>
                    <div className="flex items-baseline gap-1">
                      <span className={`text-4xl font-display font-medium tracking-tight ${
                        isDarkMode ? 'text-white' : 'text-ink-900'
                      }`}>
                        {price}
                      </span>
                      <span className={`text-xs font-mono ${isDarkMode ? 'text-white/60' : 'text-ink-500'}`}>
                        / scoped
                      </span>
                    </div>
                    <span className={`text-[11px] font-mono block mt-1 ${
                      isDarkMode ? 'text-accent-lime' : 'text-burgundy'
                    }`}>
                      {plan.duration}
                    </span>
                  </div>

                  {/* Ideal For */}
                  <p className={`text-xs leading-relaxed mb-6 ${
                    isDarkMode ? 'text-white/70' : 'text-ink-600'
                  }`}>
                    {plan.idealFor}
                  </p>

                  {/* Features List */}
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs">
                        <Check className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${
                          isDarkMode ? 'text-accent-lime' : 'text-burgundy'
                        }`} />
                        <span className={isDarkMode ? 'text-white/90' : 'text-ink-800'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom CTA Button */}
                <button
                  onClick={() => onSelectPlan(plan.name)}
                  className={`w-full py-3 rounded-full text-xs font-medium transition-all flex items-center justify-center gap-2 ${
                    plan.popular
                      ? isDarkMode
                        ? 'bg-accent-lime text-ink-900 hover:bg-white shadow-md'
                        : 'bg-[#111111] text-white hover:bg-black shadow-md'
                      : isDarkMode 
                        ? 'bg-white/10 hover:bg-white/20 text-white' 
                        : 'bg-black/5 hover:bg-black/10 text-ink-900'
                  }`}
                >
                  <span>Select {plan.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Custom enterprise quote banner */}
        <div className="apple-glass mt-12 p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="apple-glass-pill w-12 h-12 rounded-2xl flex items-center justify-center">
              <ShieldCheck className={`w-6 h-6 ${isDarkMode ? 'text-accent-lime' : 'text-burgundy'}`} />
            </div>
            <div>
              <h4 className={`text-lg font-display font-medium ${isDarkMode ? 'text-white' : 'text-ink-900'}`}>
                Need a Custom or Multi-Channel Scope?
              </h4>
              <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-white/60' : 'text-ink-500'}`}>
                We design custom retainers, high-volume cinematic motion production, and enterprise web applications with tailored SLAs.
              </p>
            </div>
          </div>

          <button
            onClick={() => onSelectPlan('Custom Bespoke Project')}
            className={`apple-glass-pill px-6 py-3 rounded-full text-xs font-medium transition whitespace-nowrap ${
              isDarkMode 
                ? 'hover:bg-white/20 text-white' 
                : 'hover:bg-black/5 text-ink-900'
            }`}
          >
            Request Bespoke Quote →
          </button>
        </div>

      </div>
    </section>
  );
};
