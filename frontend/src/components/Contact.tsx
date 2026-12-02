import React, { useState, useEffect, useRef } from 'react';
import { LusionText } from './LusionText';
import { ArrowUpRight, CheckCircle2, MessageSquare } from 'lucide-react';
import { InquiryFormData } from '../types';
import { packages } from '../data/approvedOffers';
import { whatsappUrl } from '../data/contactSettings';
import type { StudioBrief } from './StudioAssistant';

interface ContactProps {
  isDarkMode: boolean;
  initialService?: string;
  initialBrief?: StudioBrief;
}

const noBudget = 'Prefer not to say';
const budgetOptions = [noBudget, 'Under ₹10,000', '₹10,000–₹25,000', '₹25,000–₹50,000', 'Above ₹50,000'];
const serviceOptions = ['Not sure yet', 'Websites', 'Starter Website', 'AI Videos', 'Chatbots', ...packages.map(p => p.name)];
const receiptPattern = /^FAB-[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/;

const blankForm = (service = 'Not sure yet'): InquiryFormData => ({
  name: '',
  replyContact: '',
  company: '',
  service,
  budget: noBudget,
  description: '',
  timeline: '',
});

interface Review {
  requestId: string;
  brief: InquiryFormData;
}

export const Contact: React.FC<ContactProps> = ({ isDarkMode, initialService, initialBrief }) => {
  const [formData, setFormData] = useState(() => blankForm(initialService));
  const [review, setReview] = useState<Review | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const activeRequest = useRef<AbortController | null>(null);
  const lastReview = useRef<Review | null>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (initialService) {
      setFormData((prev) => ({ ...prev, service: initialService }));
    }
  }, [initialService]);

  useEffect(() => {
    if (!initialBrief) return;
    activeRequest.current?.abort();
    activeRequest.current = null;
    setSubmitting(false);
    setErrorMessage('');
    setReview(null);
    setReceipt(null);
    setFormData(prev => ({
      ...prev,
      replyContact: initialBrief.contact.trim(),
      description: initialBrief.project,
      timeline: initialBrief.timeline,
      budget: initialBrief.budget || noBudget,
    }));
  }, [initialBrief]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    stepHeading.current?.focus();
  }, [review, receipt]);

  const handleReview = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const brief = {
      name: formData.name.trim(),
      replyContact: formData.replyContact.trim(),
      company: formData.company.trim(),
      service: formData.service.trim(),
      budget: formData.budget === noBudget ? '' : formData.budget.trim(),
      description: formData.description.trim(),
      timeline: formData.timeline.trim(),
    };
    const validContact = brief.replyContact.length <= 254 && (
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brief.replyContact)
      || /^\+[1-9]\d{7,14}$/.test(brief.replyContact.replace(/[\s()-]/g, ''))
    );
    if (!brief.name || !brief.description || !brief.timeline || !validContact) {
      setErrorMessage('Enter a name, project, timeline, and an email address or WhatsApp number with country code.');
      return;
    }
    const previous = lastReview.current;
    const next = previous && JSON.stringify(previous.brief) === JSON.stringify(brief)
      ? previous
      : { requestId: crypto.randomUUID(), brief };
    lastReview.current = next;
    setErrorMessage('');
    setReview(next);
  };

  const handleSubmit = async () => {
    if (!review || activeRequest.current) return;
    const request = new AbortController();
    activeRequest.current = request;
    const timeout = window.setTimeout(() => request.abort(), 12000);
    setSubmitting(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: review.requestId, ...review.brief }),
        signal: request.signal,
      });

      if (!response.ok) throw new Error('Enquiry submission failed');
      const result = await response.json();
      if (result.success !== true || typeof result.receipt !== 'string' || !receiptPattern.test(result.receipt)) {
        throw new Error('Missing enquiry receipt');
      }
      if (activeRequest.current === request) {
        lastReview.current = null;
        setReview(null);
        setReceipt(result.receipt);
        setFormData(blankForm());
      }
    } catch {
      if (activeRequest.current === request) {
        setErrorMessage('We couldn’t confirm your enquiry. Your brief is still here. Please try again.');
      }
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setSubmitting(false);
      }
    }
  };

  const actionClass = `w-full py-4 rounded-full font-medium text-sm transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:translate-y-[-1px] disabled:opacity-50 ${
    isDarkMode ? 'bg-fabri-paper hover:bg-cream-200 text-fabri-ink' : 'bg-ink-900 hover:bg-black text-white'
  }`;
  const displayedBudgets = budgetOptions.includes(formData.budget) ? budgetOptions : [formData.budget, ...budgetOptions];
  const displayedServices = serviceOptions.includes(formData.service) ? serviceOptions : [formData.service, ...serviceOptions];

  return (
    <section id="contact" tabIndex={-1} className={`py-24 px-6 md:px-12 transition-colors duration-700 relative bg-transparent ${
      isDarkMode ? 'text-white' : 'text-[#111111]'
    }`}>
      <div className="max-w-[1400px] mx-auto">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-16">
          <h2 className={`text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-6 transition-colors ${
            isDarkMode ? 'text-white' : 'text-ink-900'
          }`}>
            Tell Us About{' '}
            <LusionText
              text="Your Project."
              className={`font-serif-italic font-bold transition-colors ${
                isDarkMode ? 'text-fabri-accent' : 'text-[#7B1427]'
              }`}
            />
          </h2>

          <p className={`text-base sm:text-lg font-normal leading-relaxed transition-colors ${
            isDarkMode ? 'text-white/70' : 'text-ink-500'
          }`}>
            Tell us what you want to make and when you need it. We’ll reply to discuss the scope and next steps.
          </p>
        </div>

        {/* Main Grid: Form Left + Contact Direct Details Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Form Container */}
          <div className="lg:col-span-7 apple-glass rounded-3xl p-8 sm:p-12 transition-all duration-500">
            {receipt ? (
              <div className="py-12 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-fabri-accent/15 flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-8 h-8 text-burgundy" />
                </div>
                <h3 ref={stepHeading} tabIndex={-1} className="text-3xl font-display font-medium mb-3">
                  Enquiry received
                </h3>
                <p className={`text-sm max-w-md mb-2 leading-relaxed ${isDarkMode ? 'text-white/70' : 'text-ink-500'}`}>
                  Your brief is saved. Keep this receipt for your records.
                </p>
                <p className="mb-8 text-sm font-mono [overflow-wrap:anywhere]"><strong>{receipt}</strong></p>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className={`px-6 py-2.5 rounded-full text-xs font-medium transition ${
                    isDarkMode ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-cream-100 hover:bg-cream-200 text-ink-900'
                  }`}
                >
                  Send another enquiry
                </button>
              </div>
            ) : review ? (
              <div className="space-y-6">
                <h3 ref={stepHeading} tabIndex={-1} className="text-3xl font-display font-medium">Review your brief</h3>
                <dl className="grid grid-cols-1 gap-5 text-sm sm:grid-cols-2">
                  {[
                    ['Name', review.brief.name],
                    ['Reply contact', review.brief.replyContact],
                    ['Company / brand', review.brief.company],
                    ['Service', review.brief.service],
                    ['Timeline', review.brief.timeline],
                    ['Budget', review.brief.budget],
                    ['Project', review.brief.description],
                  ].map(([label, value]) => (
                    <div key={label} className={label === 'Project' ? 'sm:col-span-2' : undefined}>
                      <dt className="mb-1 text-xs font-mono uppercase tracking-wider opacity-75">{label}</dt>
                      <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value || 'Not provided'}</dd>
                    </div>
                  ))}
                </dl>
                {errorMessage && <p role="alert" className="text-sm font-medium text-fabri-accent">{errorMessage}</p>}
                <button type="button" onClick={handleSubmit} disabled={submitting} className={actionClass}>
                  {submitting ? 'Saving your brief…' : 'Send Project Brief'}
                  {!submitting && <ArrowUpRight aria-hidden="true" className="w-4 h-4" />}
                </button>
                <button type="button" disabled={submitting} onClick={() => {
                  setReview(null);
                  setErrorMessage('');
                }} className="text-sm underline underline-offset-4 disabled:opacity-50">
                  Edit brief
                </button>
              </div>
            ) : (
              <form onSubmit={handleReview} className="space-y-8">
                {/* Name and reply contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="enquiry-name" className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                      isDarkMode ? 'text-white/60' : 'text-ink-600'
                    }`}>
                      Your Name *
                    </label>
                    <input
                      id="enquiry-name"
                      type="text"
                      required
                      autoComplete="name"
                      maxLength={120}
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
                    <label htmlFor="enquiry-contact" className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                      isDarkMode ? 'text-white/60' : 'text-ink-600'
                    }`}>
                      Reply contact *
                    </label>
                    <input
                      id="enquiry-contact"
                      type="text"
                      required
                      maxLength={254}
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-describedby="enquiry-contact-hint"
                      placeholder="name@company.com"
                      value={formData.replyContact}
                      onChange={(e) => setFormData({ ...formData, replyContact: e.target.value })}
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none ${
                        isDarkMode 
                          ? 'bg-[#1C1C1C] border-white/10 text-white placeholder-white/30 focus:border-white' 
                          : 'bg-cream-50 border-black/10 text-black focus:border-ink-900 focus:bg-white'
                      }`}
                    />
                    <p id="enquiry-contact-hint" className="mt-2 text-xs opacity-75">Email or WhatsApp number with country code</p>
                  </div>
                </div>

                {/* Company / Brand Name */}
                <div>
                  <label htmlFor="enquiry-company" className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>
                    Company / Brand Name
                  </label>
                  <input
                    id="enquiry-company"
                    type="text"
                    autoComplete="organization"
                    maxLength={160}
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
                    {displayedServices.map((srv) => (
                      <button
                        type="button"
                        key={srv}
                        aria-pressed={formData.service === srv}
                        onClick={() => setFormData({ ...formData, service: srv })}
                        className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                          formData.service === srv
                            ? isDarkMode ? 'bg-fabri-paper text-fabri-ink shadow-sm' : 'bg-ink-900 text-white shadow-sm'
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
                    Budget (optional)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {displayedBudgets.map((bg) => (
                      <button
                        type="button"
                        key={bg}
                        aria-pressed={formData.budget === bg}
                        onClick={() => setFormData({ ...formData, budget: bg })}
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-medium text-left transition border ${
                          formData.budget === bg
                            ? isDarkMode ? 'bg-fabri-paper text-fabri-ink border-white shadow-sm' : 'bg-ink-900 text-white border-ink-900 shadow-sm'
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
                  <label htmlFor="enquiry-project" className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>
                    Project Overview & Objectives *
                  </label>
                  <textarea
                    id="enquiry-project"
                    required
                    maxLength={3000}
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

                <div>
                  <label htmlFor="enquiry-timeline" className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                    isDarkMode ? 'text-white/60' : 'text-ink-600'
                  }`}>Timeline *</label>
                  <input
                    id="enquiry-timeline"
                    type="text"
                    required
                      maxLength={500}
                    placeholder="e.g. In four weeks, or not sure yet"
                    value={formData.timeline}
                    onChange={(e) => setFormData({ ...formData, timeline: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition focus:outline-none ${
                      isDarkMode
                        ? 'bg-[#1C1C1C] border-white/10 text-white placeholder-white/30 focus:border-white'
                        : 'bg-cream-50 border-black/10 text-black focus:border-ink-900 focus:bg-white'
                    }`}
                  />
                </div>

                {errorMessage && <p role="alert" className="text-sm font-medium text-fabri-accent">{errorMessage}</p>}
                <button type="submit" className={actionClass}>
                  Review Project Brief
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4" />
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
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-fabri-paper px-5 py-2 text-sm font-semibold text-fabri-ink">
                  Chat on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : <p className="text-xs opacity-70">WhatsApp is not connected in this local preview.</p>}
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
