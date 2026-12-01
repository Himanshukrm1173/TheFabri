import React from 'react';
import { X, ArrowUpRight, CheckCircle2, Play, Calendar, Layers, Clock, Tag } from 'lucide-react';
import { Project } from '../types';

interface CaseStudyModalProps {
  project: Project | null;
  onClose: () => void;
  onCommission: (projectName: string) => void;
}

export const CaseStudyModal: React.FC<CaseStudyModalProps> = ({
  project,
  onClose,
  onCommission,
}) => {
  if (!project) return null;

  const caseStudy = project.fullCaseStudy;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Window */}
      <div className="apple-glass relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl flex flex-col text-[#111111] dark:text-[#F4F3EF]">
        
        {/* Modal Sticky Header */}
        <div className="sticky top-0 z-20 px-6 py-4 apple-glass rounded-t-3xl border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-burgundy/10 text-burgundy dark:bg-[#C6FF4D]/20 dark:text-[#C6FF4D]">
              {project.categoryLabel}
            </span>
            <span className="text-xs font-mono font-semibold text-ink-600 dark:text-neutral-400">
              Case Study
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-ink-900 dark:text-white flex items-center justify-center transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-10 space-y-8">
          
          {/* Headline & Tagline */}
          <div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink-900 dark:text-white mb-2">
              {project.name}
            </h2>
            <p className="text-sm font-mono text-burgundy dark:text-[#C6FF4D] uppercase tracking-wider font-bold">
              {project.tagline}
            </p>
          </div>

          {/* Media Showcase (Video or High-Res Image) */}
          <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-ink-900 shadow-md border border-black/10 dark:border-white/10">
            {project.videoSrc ? (
              <video
                src={project.videoSrc}
                controls
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={project.thumbnail}
                alt={project.name}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Meta Info Bar */}
          {caseStudy && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink-500 dark:text-neutral-400 block mb-1 font-semibold">Client</span>
                <span className="text-sm font-bold text-ink-900 dark:text-white">{caseStudy.client}</span>
              </div>
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink-500 dark:text-neutral-400 block mb-1 font-semibold">Timeline</span>
                <span className="text-sm font-bold text-ink-900 dark:text-white">{caseStudy.timeline}</span>
              </div>
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink-500 dark:text-neutral-400 block mb-1 font-semibold">Year</span>
                <span className="text-sm font-bold text-ink-900 dark:text-white">{caseStudy.year}</span>
              </div>
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink-500 dark:text-neutral-400 block mb-1 font-semibold">Role</span>
                <span className="text-sm font-bold text-burgundy dark:text-[#C6FF4D]">Full Creative Studio</span>
              </div>
            </div>
          )}

          {/* Challenge & Solution */}
          {caseStudy && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10">
                <h4 className="text-xs font-mono uppercase tracking-wider text-burgundy dark:text-[#C6FF4D] mb-3 font-bold flex items-center gap-2">
                  <span>The Challenge</span>
                </h4>
                <p className="text-sm sm:text-[15px] text-ink-800 dark:text-neutral-200 leading-relaxed font-normal">
                  {caseStudy.challenge}
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10">
                <h4 className="text-xs font-mono uppercase tracking-wider text-burgundy dark:text-[#C6FF4D] mb-3 font-bold flex items-center gap-2">
                  <span>The Solution</span>
                </h4>
                <p className="text-sm sm:text-[15px] text-ink-800 dark:text-neutral-200 leading-relaxed font-normal">
                  {caseStudy.solution}
                </p>
              </div>
            </div>
          )}

          {/* Measurable Results */}
          {caseStudy?.results && (
            <div className="p-6 sm:p-8 rounded-2xl bg-[#111111] dark:bg-black text-white border border-black/10 dark:border-white/15 shadow-xl">
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#C6FF4D] mb-4 font-bold flex items-center gap-2">
                <span>Proven Impact & Results</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {caseStudy.results.map((res, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#C6FF4D] mt-0.5 flex-shrink-0" />
                    <span className="text-xs sm:text-sm text-white font-medium leading-snug">{res}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tech Stack & Deliverables */}
          {caseStudy && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-ink-600 dark:text-neutral-400 mb-3 font-bold">
                  Deliverables
                </h4>
                <div className="flex flex-wrap gap-2">
                  {caseStudy.deliverables.map((item, i) => (
                    <span key={i} className="px-3.5 py-1.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-xs font-semibold text-ink-900 dark:text-white">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-ink-600 dark:text-neutral-400 mb-3 font-bold">
                  Technology Architecture
                </h4>
                <div className="flex flex-wrap gap-2">
                  {caseStudy.techStack.map((tech, i) => (
                    <span key={i} className="px-3.5 py-1.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-xs font-mono font-semibold text-ink-900 dark:text-neutral-100">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Commission CTA */}
          <div className="p-6 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-base font-bold text-ink-900 dark:text-white mb-1">
                Inspired by this project?
              </h4>
              <p className="text-xs text-ink-600 dark:text-neutral-300">
                Let's discuss how we can apply a similar caliber of craft to your brand.
              </p>
            </div>

            <button
              onClick={() => {
                onClose();
                onCommission(`Similar to ${project.name}`);
              }}
              className="px-6 py-3 rounded-full bg-[#111111] hover:bg-black text-white dark:bg-white dark:hover:bg-neutral-100 dark:text-black text-xs font-bold transition flex items-center gap-2 whitespace-nowrap shadow-md"
            >
              <span>Commission Similar Project</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
