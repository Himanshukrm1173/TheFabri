import { useStudioMotion } from '../utils/motion'
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function ShowreelModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const reduced = useStudioMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!isOpen || !node) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  if (!isOpen) return null;
  return createPortal(
    <dialog ref={dialog} aria-labelledby="reel-title"
      onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}
      className="m-auto w-[94vw] max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-black text-white backdrop:bg-black/90">
      <header className="flex items-center justify-between gap-3 px-5 py-2">
        <h3 id="reel-title" className="font-display">Our Work. In Motion.</h3>
        <button type="button" aria-label="Close showreel" onClick={onClose}
          className="grid size-11 place-items-center rounded-full hover:bg-white/15"><X size={20} /></button>
      </header>
      <video className="aspect-video max-h-[calc(94dvh-118px)] w-full object-contain" controls playsInline
        muted autoPlay={!reduced} src="/studio/showreel.mp4" poster="/studio/reel-cover.jpg" aria-describedby="reel-summary" />
      <p id="reel-summary" className="px-5 py-3 text-xs text-white/80">
        Client sites for Shri Krishna High School, Peblo and YEAHCHUTTI, followed by independent AI image and video concepts.
      </p>
    </dialog>, document.body
  );
}
