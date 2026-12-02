import React, { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowUpRight, X } from 'lucide-react';
import { whatsappUrl } from '../data/contactSettings';
import { captureContactPanel, createContactDust } from './contactDust';
import './contact-screen.css';

const configuredEmail: string = (import.meta.env.VITE_FABRI_PUBLIC_EMAIL ?? '').trim();
const publicEmail = /^[\w.!+-]+@[\w.-]+\.[a-z]{2,}$/i.test(configuredEmail) ? configuredEmail : '';

export function AnimatedEmail() {
  const label = publicEmail || 'Email us';
  const [notice, setNotice] = useState(false);
  const wave = (e: React.SyntheticEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.currentTarget.querySelectorAll<HTMLElement>('.fc-letter').forEach((letter, index) => {
      letter.getAnimations().forEach(animation => animation.cancel());
      letter.animate([
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(-.19em) scale(1.15, 1.23)', offset: .4 },
        { transform: 'translateY(0) scale(1)' },
      ], { delay: index * 14, duration: 330, easing: 'cubic-bezier(.2,.75,.3,1)' });
    });
  };
  const letters = <span aria-hidden="true">{Array.from(label, (letter, i) =>
    <span key={i} className="fc-letter">{letter === ' ' ? '\u00a0' : letter}</span>
  )} <ArrowUpRight size={13} /></span>;
  const common = { className: 'fc-email', 'aria-label': label, onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') wave(e);
  } };
  if (publicEmail) return <a {...common} href={'mailto:' + publicEmail} onClick={wave}>{letters}</a>;
  if (!import.meta.env.DEV) return null;
  return <>
    <button {...common} type="button" onClick={e => { wave(e); setNotice(true); }}>{letters}</button>
    <span className="fc-email-note" role="status">{notice ? 'Animation preview. Public email isn’t configured.' : ''}</span>
  </>;
}

interface Props {
  open: boolean;
  trigger: HTMLButtonElement | null;
  onClose: () => void;
  onBrief: () => void;
}

const snapshotKey = (panel: HTMLDivElement) =>
  [panel.offsetWidth, panel.offsetHeight, panel.scrollTop, panel.textContent].join('|');

function prepareDust(panel: HTMLDivElement, canvas: HTMLCanvasElement) {
  return {
    key: snapshotKey(panel),
    animation: captureContactPanel(panel).then(source => createContactDust(canvas, source)).catch(() => null),
  };
}

export function ContactScreen({ open, trigger, onClose, onBrief }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const prepared = useRef<ReturnType<typeof prepareDust> | null>(null);
  const effect = useRef<ReturnType<typeof createContactDust> | null>(null);
  const fallback = useRef<Animation | null>(null);
  const closing = useRef(false);
  const generation = useRef(0);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const screen = panel.current;
    const canvas = dust.current;
    if (!open || !dialog || !screen || !canvas) return;
    const previous = trigger ?? (document.activeElement as HTMLElement | null);
    const scroll = { left: window.scrollX, top: window.scrollY };
    dialog.showModal();
    close.current?.focus({ preventScroll: true });
    let idle: number | undefined;
    let warmup: number | undefined;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const warm = () => {
        if (!closing.current) prepared.current = prepareDust(screen, canvas);
      };
      // Let the CSS entrance finish before preparing the exit on the main thread.
      warmup = window.setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(warm, { timeout: 300 });
        else warm();
      }, 600);
    }

    return () => {
      generation.current++;
      window.clearTimeout(warmup);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      prepared.current = null;
      effect.current?.dispose();
      effect.current = null;
      fallback.current?.cancel();
      fallback.current = null;
      closing.current = false;
      dialog.removeAttribute('data-dust-active');
      if (dialog.open) dialog.close();
      const target = previous?.isConnected && previous.getClientRects().length
        ? previous
        : document.querySelector<HTMLElement>('#fabri-main-nav [aria-haspopup="dialog"]');
      target?.focus({ preventScroll: true });
      if (window.scrollX !== scroll.left || window.scrollY !== scroll.top) {
        window.scrollTo({ ...scroll, behavior: 'instant' });
      }
    };
  }, [open, trigger]);

  const dismiss = (afterExit: () => void) => {
    const dialog = ref.current;
    const screen = panel.current;
    const canvas = dust.current;
    if (!dialog || !screen || !canvas || closing.current) return;
    closing.current = true;
    const run = ++generation.current;
    // Close the native dialog before the brief moves focus to the page.
    const finish = () => flushSync(afterExit);
    const fade = () => {
      const animation = screen.animate([{ opacity: getComputedStyle(screen).opacity }, { opacity: 0 }],
        { duration: 120, fill: 'forwards' });
      fallback.current = animation;
      animation.finished.then(finish, () => {});
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fade();
      return;
    }
    const key = snapshotKey(screen);
    const exit = prepared.current?.key === key ? prepared.current : prepareDust(screen, canvas);
    exit.animation.then(animation => {
      if (run !== generation.current) return;
      if (!animation) {
        fade();
        return;
      }
      effect.current = animation;
      dialog.setAttribute('data-dust-active', '');
      animation.play(finish);
    });
  };

  return <dialog ref={ref} className="fc-screen" aria-labelledby="fc-title" onCancel={e => { e.preventDefault(); dismiss(onClose); }}>
    {open && <div ref={panel} className="fc-inner">
      <header className="fc-top">
        <span>The Fabri <span aria-hidden="true">✦</span></span>
        <button ref={close} className="fc-close" type="button" onClick={() => dismiss(onClose)}>Close <X size={17} aria-hidden="true" /></button>
      </header>
      <div className="fc-grid">
        <div>
          <p className="fc-kicker">New projects / 01</p>
          <h2 id="fc-title" className="fc-title" aria-label="Let’s make it matter.">
            {['Let’s make', 'it matter.'].map(line => <span key={line} aria-hidden="true"><span>{line}</span></span>)}
          </h2>
          <div className="fc-details">
            <p>Tell us what you’re building. We’ll talk through what you need and where to start.</p>
            <div className="fc-actions">
              <button type="button" className="fc-brief" onClick={() => dismiss(onBrief)}>Tell Us About Your Project <ArrowUpRight aria-hidden="true" size={17} /></button>
              {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">Chat on WhatsApp <ArrowUpRight aria-hidden="true" size={15} /></a>}
            </div>
            <AnimatedEmail />
          </div>
        </div>
        <div className="fc-art" aria-hidden="true"><div className="fc-frame"><span>✦</span></div><span className="fc-coordinate">THE FABRI / CONTACT</span></div>
      </div>
    </div>}
    {open && <canvas ref={dust} className="fc-dust" aria-hidden="true" />}
  </dialog>;
}
