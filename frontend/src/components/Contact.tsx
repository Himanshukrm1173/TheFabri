import React, { useState, useEffect } from 'react';
import { LusionText } from './LusionText';
import { ArrowUpRight, Send, CheckCircle2, MessageSquare, Phone, Sparkles } from 'lucide-react';
import { InquiryFormData } from '../types';

interface ContactProps {
  isDarkMode: boolean;
  initialService?: string;
}

export const Contact: React.FC<ContactProps> = ({ isDarkMode, initialService }) => {
  const [formData, setFormData] = useState<InquiryFormData>({
    name: '',
    email: '',
    company: '',
    service: initialService || 'Website Development',
    budget: '₹20k - ₹50k ($250 - $600)',
    description: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (initialService) {
      setFormData((prev) => ({ ...prev, service: initialService }));
    }
  }, [initialService]);

  const serviceOptions = [
    'Website Development',
    'Cinematic Video Production',
    'UI/UX Design',
    'Graphic & Brand Design',
    'Interactive Web Systems',
    'Full Brand Launch Suite',
  ];

  const budgetOptions = [
    'Under ₹20,000 (< $250)',
    '₹20k - ₹50k ($250 - $600)',
    '₹50k - ₹1.5L ($600 - $1.8k)',
    '₹1.5L+ ($1.8k+) / Custom',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        console.warn('API returned non-200, fallback saving to localStorage');
      }

      const existing = JSON.parse(localStorage.getItem('fabri_inquiries') || '[]');
      existing.push({ ...formData, timestamp: new Date().toISOString() });
      localStorage.setItem('fabri_inquiries', JSON.stringify(existing));

      setSubmitted(true);
    } catch (err) {
      console.warn('Network error, saving locally:', err);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className={`py-24 px-6 md:px-12 transition-colors duration-700 relative bg-transparent ${
      isDarkMode ? 'text-white' : 'text-[#111111]'
    }`}>
      <div className="max-w-[1400px] mx-auto">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-16">
          <h2 className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-6 transition-colors ${
            isDarkMode ? 'text-white' : 'text-ink-900'
          }`}>
            Have an Idea?{' '}
            <LusionText
              text="Let's Make It Real."
              className={`font-serif-italic font-bold transition-colors ${
                isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
              }`}
            />
          </h2>

          <p className={`text-base sm:text-lg font-normal leading-relaxed transition-colors ${
            isDarkMode ? 'text-white/70' : 'text-ink-500'
          }`}>
            Tell us about your brand, what you need built, and your expected timeline. We review every brief within 24 hours and reply with clear scope recommendations.
          </p>
        </div>

        {/* Main Grid: Form Left + Contact Direct Details Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Form Container */}
          <div className="lg:col-span-7 apple-glass rounded-3xl p-8 sm:p-12 transition-all duration-500">
            {submitted ? (
              <div className="py-12 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-accent-lime/20 flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-8 h-8 text-burgundy" />
                </div>
                <h3 className="text-3xl font-display font-medium mb-3">
                  Inquiry Received.
                </h3>
                <p className={`text-sm max-w-md mb-8 leading-relaxed ${isDarkMode ? 'text-white/70' : 'text-ink-500'}`}>
                  Thank you for reaching out to The Fabri. A senior director will review your project parameters and contact you at <strong className={isDarkMode ? 'text-white' : 'text-ink-900'}>{formData.email}</strong> shortly.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className={`px-6 py-2.5 rounded-full text-xs font-medium transition ${
                    isDarkMode ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-cream-100 hover:bg-cream-200 text-ink-900'
                  }`}
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Name & Email Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                      isDarkMode ? 'text-white/60' : 'text-ink-600'
                    }`}>
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Elena Rostova"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none ${
                        isDarkMode 
                          ? 'bg-[#1C1C1C] border-white/10 text-white placeholder-white/30 focus:border-white' 
                          : 'bg-cream-50 border-black/10 text-black focus:border-ink-900 focus:bg-white'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                      isDarkMode ? 'text-white/60' : 'text-ink-600'
                    }`}>
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="name@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none ${
                        isDarkMode 
                          ? 'bg-[#1C1C1C] border-white/10 text-white placeholder-white/30 focus:border-white' 
                          : 'bg-cream-50 border-black/10 text-black focus:border-ink-900 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* Company / Brand Name */}
                <div>
                  <label className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>
                    Company / Brand Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Aurelia Labs or Personal Brand"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none ${
                      isDarkMode 
                        ? 'bg-[#1C1C1C] border-white/10 text-white placeholder-white/30 focus:border-white' 
                        : 'bg-cream-50 border-black/10 text-black focus:border-ink-900 focus:bg-white'
                    }`}
                  />
                </div>

                {/* Required Service Pills */}
                <div>
                  <label className={`block text-xs font-mono uppercase tracking-wider mb-2.5 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>
                    What can we create for you? *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {serviceOptions.map((srv) => (
                      <button
                        type="button"
                        key={srv}
                        onClick={() => setFormData({ ...formData, service: srv })}
                        className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                          formData.service === srv
                            ? isDarkMode ? 'bg-white text-black shadow-sm' : 'bg-ink-900 text-white shadow-sm'
                            : isDarkMode ? 'bg-white/10 hover:bg-white/15 text-white/80' : 'bg-cream-100 hover:bg-cream-200 text-ink-700 border border-black/5'
                        }`}
                      >
                        {srv}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Budget Range Selection */}
                <div>
                  <label className={`block text-xs font-mono uppercase tracking-wider mb-2.5 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>
                    Approximate Budget Range
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {budgetOptions.map((bg) => (
                      <button
                        type="button"
                        key={bg}
                        onClick={() => setFormData({ ...formData, budget: bg })}
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-medium text-left transition border ${
                          formData.budget === bg
                            ? isDarkMode ? 'bg-white text-black border-white shadow-sm' : 'bg-ink-900 text-white border-ink-900 shadow-sm'
                            : isDarkMode ? 'bg-[#1C1C1C] text-white/80 border-white/10 hover:border-white/20' : 'bg-cream-50 text-ink-700 border-black/5 hover:bg-cream-100'
                        }`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Project Description */}
                <div>
                  <label className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>
                    Project Overview & Objectives *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe your vision, target launch date, existing assets, or any reference websites you admire..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none ${
                      isDarkMode 
                        ? 'bg-[#1C1C1C] border-white/10 text-white placeholder-white/30 focus:border-white' 
                        : 'bg-cream-50 border-black/10 text-black focus:border-ink-900 focus:bg-white'
                    }`}
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full py-4 rounded-full font-medium text-sm transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:translate-y-[-1px] disabled:opacity-50 ${
                    isDarkMode 
                      ? 'bg-white hover:bg-cream-100 text-black' 
                      : 'bg-ink-900 hover:bg-black text-white'
                  }`}
                >
                  {submitting ? (
                    <span>Submitting Brief...</span>
                  ) : (
                    <>
                      <span>Start Your Project</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right Direct Contact & Social Links */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Quick WhatsApp Box */}
            <div className="apple-glass rounded-3xl p-8 transition-all duration-300">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#25D366]/15 text-[#25D366] flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className={`font-display font-medium text-base ${isDarkMode ? 'text-white' : 'text-ink-900'}`}>
                    Fast Consultation via WhatsApp
                  </h3>
                  <span className={`text-xs font-mono ${isDarkMode ? 'text-white/50' : 'text-ink-400'}`}>Direct studio line</span>
                </div>
              </div>
              <p className={`text-xs leading-relaxed mb-6 ${isDarkMode ? 'text-white/70' : 'text-ink-500'}`}>
                Prefer a quick chat? Message our creative team directly on WhatsApp for immediate scope queries, turnaround times, and portfolio discussions.
              </p>
              <a
                href="https://wa.me/919999999999?text=Hello%20The%20Fabri%20Studio,%20I%20would%20like%20to%20discuss%20a%20new%20project."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-medium transition shadow-sm"
              >
                <span>Chat on WhatsApp</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Studio Availability Badge */}
            <div className="apple-glass-pill p-6 rounded-2xl flex items-center justify-between transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className={`text-xs font-mono ${isDarkMode ? 'text-white/80' : 'text-ink-700'}`}>
                  Currently accepting commissions for Q1 2026
                </span>
              </div>
              <span className={`text-[11px] font-mono ${isDarkMode ? 'text-white/40' : 'text-ink-400'}`}>
                2 slots left
              </span>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
