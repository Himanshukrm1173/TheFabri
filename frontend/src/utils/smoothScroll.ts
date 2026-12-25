/**
 * Lightweight Lenis-inspired exponential wheel damper.
 * Gives desktop mouse/trackpad scroll weighted momentum while preserving
 * native mobile touch inertia, modal scroll locks, and inner scrollable drawers.
 */
function hasScrollableParent(node: EventTarget | null, deltaY: number): boolean {
  let el = node instanceof Element ? node : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') && el.scrollHeight > el.clientHeight + 2) {
      const atTop = el.scrollTop <= 0 && deltaY < 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && deltaY > 0;
      if (!atTop && !atBottom) return true;
      // Stay contained when overscroll-contain is requested (e.g. menu drawer)
      if (style.overscrollBehaviorY === 'contain') return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function startSmoothScroll(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  let targetY = window.scrollY;
  let currentY = window.scrollY;
  let rafId = 0;
  let lastTime = 0;
  let active = false;
  let lastInput = 0;
  let precise = false;

  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    active = false;
  };

  const tick = (now: number) => {
    const dt = Math.min((now - (lastTime || now)) / 1000, 0.05);
    lastTime = now;

    if (document.body.style.overflow === 'hidden' || document.querySelector('dialog[open]')) {
      stop();
      return;
    }

    targetY = Math.min(targetY, maxScroll());
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.35) {
      currentY = targetY;
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
      stop();
      return;
    }

    const factor = 1 - Math.exp(-dt * 10.5);
    currentY += diff * factor;
    window.scrollTo({ top: currentY, behavior: 'instant' as ScrollBehavior });
    rafId = requestAnimationFrame(tick);
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || !e.cancelable ||
        !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      stop();
      return;
    }
    if (document.body.style.overflow === 'hidden' || document.querySelector('dialog[open]')) return;
    // Preserve native momentum for the entire burst of small or fractional
    // pixel deltas, including its faster middle and its deceleration.
    const now = performance.now();
    if (now-lastInput > 160) precise = false;
    lastInput = now;
    if (e.deltaMode === 0 && (Math.abs(e.deltaY)<24 || !Number.isInteger(e.deltaY))) precise = true;
    if (precise || hasScrollableParent(e.target, e.deltaY)) {
      stop();
      return;
    }
    if (active && Math.sign(targetY-currentY) !== Math.sign(e.deltaY)) stop();

    e.preventDefault();

    const multiplier = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1;
    const rawDelta = e.deltaY * multiplier;
    if (!active) {
      currentY = window.scrollY;
      targetY = window.scrollY;
    }
    targetY = Math.max(0, Math.min(maxScroll(), targetY + rawDelta));

    if (!active) {
      active = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  const onNativeJump = () => {
    if (!active) {
      targetY = window.scrollY;
      currentY = window.scrollY;
    }
  };

  const onAnchorClick = (e: MouseEvent) => {
    const anchor = (e.target as HTMLElement | null)?.closest('a[href^="#"]');
    if (anchor) stop();
  };

  // Leave keys, scrollbar drags and anchor navigation to the browser.
  const onKeyDown = (event: KeyboardEvent) => {
    if ([' ', 'Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Tab'].includes(event.key)) stop();
  };

  window.addEventListener('pointerdown', stop, true);
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('scroll', onNativeJump, { passive: true });
  window.addEventListener('resize', onNativeJump, { passive: true });
  document.addEventListener('click', onAnchorClick, true);

  return () => {
    stop();
    window.removeEventListener('pointerdown', stop, true);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('scroll', onNativeJump);
    window.removeEventListener('resize', onNativeJump);
    document.removeEventListener('click', onAnchorClick, true);
  };
}
