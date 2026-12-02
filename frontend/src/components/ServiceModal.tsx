import React from 'react';
import { X, CheckCircle2, ArrowRight, Sparkles, Layers, Clock, ShieldCheck, DollarSign } from 'lucide-react';
import { ServiceItem } from '../types';

interface ServiceModalProps {
  service: ServiceItem | null;
  isOpen: boolean;
  onClose: () => void;
  onBookService: (serviceTitle: string) => void;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({
  service,
  isOpen,
  onClose,
  onBookService,
}) => {
  if (!isOpen || !service) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      {/* Click Backdrop to close */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Card */}
      <div className="apple-glass relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl flex flex-col p-6 sm:p-10 text-[#111111] dark:text-[#F4F3EF]">
        
        {/* Top Header */}
        <div className="flex items-start justify-between mb-6 pb-6 border-b border-black/10 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-burgundy/10 text-burgundy dark:bg-[#C6FF4D]/20 dark:text-[#C6FF4D] font-bold">
                {service.category}
              </span>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-ink-900 dark:text-white font-semibold">
                {service.accentBadge}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-ink-900 dark:text-white">
              {service.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-ink-900 dark:text-white flex items-center justify-center transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="space-y-6">
          {/* Description */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-ink-600 dark:text-neutral-400 mb-2 font-bold">
              Service Scope & Architecture
            </h4>
            <p className="text-sm sm:text-base leading-relaxed text-ink-800 dark:text-neutral-200 font-normal">
              {service.fullDesc || service.shortDesc}
            </p>
          </div>

          {/* Investment & Timeline Pills */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-burgundy/10 dark:bg-[#C6FF4D]/20 text-burgundy dark:text-[#C6FF4D]">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider block text-ink-500 dark:text-neutral-400 font-semibold">
                  Estimated Timeline
                </span>
                <span className="text-sm font-bold text-ink-900 dark:text-white">
                  {service.id === 'web-dev' ? 'Starter: 1–2 weeks' : 'Agreed with your brief'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-burgundy/10 dark:bg-[#C6FF4D]/20 text-burgundy dark:text-[#C6FF4D]">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider block text-ink-500 dark:text-neutral-400 font-semibold">
                  Pricing
                </span>
                <span className="text-sm font-bold text-ink-900 dark:text-white">
                  {service.startingPrice}
                </span>
              </div>
            </div>
          </div>

          {/* Features and Deliverables Checklist */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-ink-600 dark:text-neutral-400 mb-3 font-bold">
              Guaranteed Deliverables Included
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {service.features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-900 dark:text-white font-medium">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 text-burgundy dark:text-[#C6FF4D] flex-shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Guarantee banner */}
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-950 dark:text-emerald-200 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-[#C6FF4D] flex-shrink-0" />
            <p className="text-xs text-ink-800 dark:text-neutral-200 leading-relaxed font-medium">
              Every commission includes direct senior director collaboration, staging review rounds, and post-launch warranty.
            </p>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="pt-6 mt-6 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-xs font-mono font-semibold text-ink-600 dark:text-neutral-400">
            Transparent Fixed-Scope Engagement
          </span>

          <button
            onClick={() => {
              onClose();
              onBookService(service.title);
            }}
            className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#111111] hover:bg-black text-white dark:bg-white dark:hover:bg-neutral-100 dark:text-black text-xs font-bold transition shadow-md flex items-center justify-center gap-2"
          >
            <span>Book {service.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
};
