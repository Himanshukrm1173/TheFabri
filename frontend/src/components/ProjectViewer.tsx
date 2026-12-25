import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import type { Project } from '../data/projects';

interface ProjectViewerProps {
  projects: Project[];
  selected: Project;
  close: () => void;
  discuss: (service: string) => void;
}

const serviceNames = { websites: 'Websites & Web Apps', videos: 'AI Videos', images: 'AI Images' };

export function ProjectViewer({ projects, selected, close, discuss }: ProjectViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(selected);
  const [phone, setPhone] = useState(false);
  const websites = current.category === 'websites';
  const index = projects.indexOf(current);

  useEffect(() => {
    const viewer = dialog.current!;
    const previous = document.body.style.overflow;
    const trigger = document.activeElement;
    viewer.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      viewer.close();
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);

  const move = (by: number) => {
    setCurrent(projects[(index + by + projects.length) % projects.length]);
    dialog.current?.scrollTo(0, 0);
  };

  return createPortal(
    <dialog
      ref={dialog}
      className="studio-viewer"
      data-website={websites || undefined}
      aria-labelledby="studio-viewer-title"
      aria-describedby="studio-viewer-description"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}
      onKeyDown={event => {
        if (event.target instanceof HTMLVideoElement) return;
        if (event.key === 'ArrowRight') move(1);
        if (event.key === 'ArrowLeft') move(-1);
      }}
    >
      <div className="studio-viewer-inner">
        <div className="studio-viewer-header">
          <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[.08em]">
            {websites ? 'Client website' : 'Concept Project'} · {index + 1} / {projects.length}
          </span>
          <div className="flex items-center gap-1">
            {projects.length > 1 && <>
              <button type="button" aria-label="Previous project" onClick={() => move(-1)}><ArrowLeft size={19} /></button>
              <button type="button" aria-label="Next project" onClick={() => move(1)}><ArrowRight size={19} /></button>
            </>}
            <button type="button" aria-label="Close project" onClick={close} autoFocus><X size={21} /></button>
          </div>
        </div>
        <div className="studio-viewer-content">
          <div className="studio-viewer-media" key={current.id}>
            {current.video ? (
              <video
                controls playsInline autoPlay muted
                aria-label={current.name + ' — independent AI video concept'}
                poster={current.thumbnail} src={current.video}
              />
            ) : (
              <img
                src={phone && current.phone ? current.phone : current.thumbnail}
                alt={current.alt || current.name + (phone && current.phone ? ' mobile website' : ' desktop website')}
              />
            )}
          </div>
          <div className="studio-viewer-details">
            <div aria-live="polite" aria-atomic="true">
              <p className="text-xs text-champagne uppercase tracking-widest">{current.categoryLabel}</p>
              <h3 id="studio-viewer-title" className="mt-3 font-display text-2xl sm:text-3xl tracking-tight leading-tight">{current.name}</h3>
              {websites ? (
                <dl id="studio-viewer-description" className="mt-5 grid gap-4">
                  {[
                    ['Client Vision', current.vision],
                    ['Our Approach', current.approach],
                    ['Final Website', current.description],
                  ].map(([title, text]) => text && (
                    <div key={title}>
                      <dt className="text-xs font-medium uppercase tracking-widest text-champagne">{title}</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-white/80">{text}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p id="studio-viewer-description" className="mt-3 text-sm leading-relaxed text-white/75">{current.description}</p>
              )}
            </div>
            {websites && current.phone && (
              <div className="flex gap-1 mt-5" role="group" aria-label="Website view">
                {['Desktop', 'Mobile'].map((view, i) => (
                  <button key={view} type="button" aria-pressed={phone === Boolean(i)}
                    onClick={() => setPhone(Boolean(i))}
                    className="px-4 py-2.5 rounded-full text-sm border border-white/20 aria-pressed:bg-white aria-pressed:text-black">
                    {view}
                  </button>
                ))}
              </div>
            )}
            {websites && current.liveUrl && (
              <a href={current.liveUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex gap-1.5 items-center text-sm pt-5 underline underline-offset-4">
                Visit website <ArrowUpRight size={16} />
              </a>
            )}
            <button className="mt-6 flex items-center text-sm font-medium gap-2 text-champagne"
              onClick={() => { close(); discuss(serviceNames[current.category]); }}>
              Discuss a Similar Project <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
