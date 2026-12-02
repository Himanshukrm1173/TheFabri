import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import './fabri-looks.css';

export const looks = [
  { id: 'cinema', label: 'Cinematic Dark', slide: 1, dark: true, swatch: '#291821' },
  { id: 'white', label: 'White Editorial', slide: 0, dark: false, swatch: '#F4F3EF' },
  { id: 'obsidian', label: 'Obsidian 3D', slide: 2, dark: true, swatch: '#252C39' },
  { id: 'paper', label: 'Warm Paper', slide: 0, dark: false, swatch: '#E6D4BD' },
  { id: 'color', label: 'Bold Color', slide: 1, dark: true, swatch: '#643BCB' },
] as const;
export type Look = typeof looks[number]['id'];

export function ThemePicker({ active, onChoose }: { active: Look; onChoose: (look: Look) => void }) {
  const [open, setOpen] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); button.current?.focus(); }
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !area.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', escape); document.removeEventListener('pointerdown', outside); };
  }, [open]);
  return <div ref={area} className="relative">
    <button ref={button} type="button" className="fabri-theme-trigger" aria-expanded={open} aria-controls="fabri-theme-options" onClick={() => setOpen(!open)}>Themes</button>
    <div id="fabri-theme-options" className="fabri-theme-options" hidden={!open} aria-label="Choose a look">
      {looks.map(look => <button type="button" key={look.id} aria-pressed={active === look.id} onClick={() => { onChoose(look.id); setOpen(false); button.current?.focus(); }}>
        <span aria-hidden="true" style={{ backgroundColor: look.swatch }} />{look.label}
      </button>)}
    </div>
  </div>;
}

export function NextLook({ onEnter }: { onEnter: () => void }) {
  const reduce = useReducedMotion();
  return <div className="mx-auto max-w-[1400px] px-6 pb-14 md:px-12">
    <motion.section initial={reduce ? false : { opacity: 0.58, y: 46 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.32 }} transition={{ duration: reduce ? 0 : 0.94, ease: [0.22, 1, 0.36, 1] }}
      className="fabri-paper-preview rounded-[2rem] p-7 sm:p-12" aria-label="Preview another theme">
        <p className="text-xs font-semibold uppercase tracking-[.24em]">Next look</p>
        <h2 className="mb-5 mt-4 font-serif text-4xl italic sm:text-6xl">Warm Paper</h2>
        <p className="mb-7 max-w-sm">The same studio in a softer, warmer light.</p>
        <button className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#7B1427] px-5 py-2.5 font-semibold text-white" type="button" onClick={onEnter}>
          Enter Warm Paper <ArrowUpRight size={16} aria-hidden="true" />
        </button>
    </motion.section>
  </div>;
}
