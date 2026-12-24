interface GravityBody {
  el: HTMLElement;
  baseCx: number;
  baseCy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  va: number;
  gravity: number;
  restitution: number;
  floorY: number;
  settled: boolean;
  startRestoreX: number;
  startRestoreY: number;
  startRestoreAngle: number;
}

let activeCleanup: (() => void) | null = null;

export function cleanupPageGravity(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

function dispatchGravityEvent(active: boolean, restoring: boolean) {
  window.dispatchEvent(
    new CustomEvent('fabri-gravity', { detail: { active, restoring } })
  );
}

/**
 * Creates non-React overlay character spans at exact screen coordinates using Range
 * so React's own DOM nodes are NEVER mutated or replaced (zero reconciliation errors).
 */
function spawnLetterClones(
  container: HTMLElement,
  overlay: HTMLElement,
  hiddenContainers: Array<{ el: HTMLElement; prevOpacity: string }>,
  maxLettersRemaining: () => number
): HTMLElement[] {
  const letters: HTMLElement[] = [];
  if (maxLettersRemaining() <= 0) return letters;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
  const textNodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.trim().length > 0) {
      textNodes.push(node as Text);
    }
  }

  if (textNodes.length === 0) return letters;

  hiddenContainers.push({ el: container, prevOpacity: container.style.opacity });

  const range = document.createRange();
  for (const textNode of textNodes) {
    if (maxLettersRemaining() <= 0) break;
    const text = textNode.nodeValue || '';
    const parentEl = textNode.parentElement || container;
    const cs = window.getComputedStyle(parentEl);

    for (let i = 0; i < text.length; i++) {
      if (maxLettersRemaining() <= 0) break;
      const ch = text[i];
      if (/\s/.test(ch)) continue;

      range.setStart(textNode, i);
      range.setEnd(textNode, i + 1);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const span = document.createElement('span');
      span.textContent = ch;
      span.style.position = 'fixed';
      span.style.left = `${rect.left}px`;
      span.style.top = `${rect.top}px`;
      span.style.width = `${rect.width}px`;
      span.style.height = `${rect.height}px`;
      span.style.fontFamily = cs.fontFamily;
      span.style.fontSize = cs.fontSize;
      span.style.fontWeight = cs.fontWeight;
      span.style.fontStyle = cs.fontStyle;
      span.style.lineHeight = cs.lineHeight;
      span.style.letterSpacing = cs.letterSpacing;
      span.style.color = cs.color;
      span.style.display = 'inline-block';
      span.style.pointerEvents = 'none';
      span.style.willChange = 'transform';
      span.style.margin = '0';
      span.style.padding = '0';
      overlay.appendChild(span);
      letters.push(span);
    }
  }

  container.style.opacity = '0';
  return letters;
}

/**
 * Triggers a 60fps gravity effect on foreground elements & individual letters
 * (without mutating React's DOM or dropping the page itself), while Cinema’s
 * sparkles fall. Hovering over fallen letters/elements pushes them away!
 * Scrolling smoothly restores everything over ~6.5 seconds.
 */
export function triggerPageGravity(): void {
  if (typeof window === 'undefined') return;
  if (activeCleanup) {
    activeCleanup();
  }

  const root = document.querySelector('main');
  if (!root) return;

  const vh = window.innerHeight;
  const hiddenContainers: Array<{ el: HTMLElement; prevOpacity: string }> = [];
  const rawTargets: HTMLElement[] = [];

  const overlay = document.createElement('div');
  overlay.setAttribute('data-gravity-overlay', 'true');
  overlay.style.position = 'fixed';
  overlay.style.inset = '0';
  overlay.style.zIndex = '45';
  overlay.style.pointerEvents = 'none';
  overlay.style.overflow = 'hidden';
  document.body.appendChild(overlay);

  // 1. Capture visible glass cards & pills (never drop background canvases/page)
  const cardCandidates = Array.from(
    root.querySelectorAll<HTMLElement>('.apple-glass, .apple-glass-pill')
  );
  for (const el of cardCandidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) continue;
    if (rect.bottom < -40 || rect.top > vh + 120) continue;
    if (!rawTargets.some((t) => t.contains(el) || el.contains(t))) {
      rawTargets.push(el);
    }
  }

  // 2. Clone visible headings, paragraphs, buttons & links into individual falling letters
  const textContainers = Array.from(
    root.querySelectorAll<HTMLElement>('h1, h2, h3, p, button:not(.scene-switch button), a')
  );

  const MAX_LETTERS = 260;
  let letterCount = 0;

  for (const el of textContainers) {
    if (letterCount >= MAX_LETTERS) break;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) continue;
    if (rect.bottom < -40 || rect.top > vh + 120) continue;
    if (hiddenContainers.some((s) => s.el.contains(el))) continue;

    if (!el.textContent || el.textContent.trim().length === 0) {
      if (!rawTargets.some((t) => t.contains(el) || el.contains(t))) {
        rawTargets.push(el);
      }
      continue;
    }

    const letters = spawnLetterClones(
      el,
      overlay,
      hiddenContainers,
      () => MAX_LETTERS - letterCount
    );
    letterCount += letters.length;
    rawTargets.push(...letters);
  }

  // Batch-read all bounding rects before writing any styles
  const rects = rawTargets.map((el) => el.getBoundingClientRect());
  const bodies: GravityBody[] = [];

  for (let i = 0; i < rawTargets.length; i++) {
    const el = rawTargets[i];
    const rect = rects[i];
    if (rect.width === 0 && rect.height === 0) continue;

    el.style.willChange = 'transform';
    el.style.transition = 'none';

    bodies.push({
      el,
      baseCx: rect.left + rect.width / 2,
      baseCy: rect.top + rect.height / 2,
      x: 0,
      y: 0,
      vx: (Math.random() - 0.5) * 5.2,
      vy: -1.2 - Math.random() * 3.0,
      angle: 0,
      va: (Math.random() - 0.5) * 6.5,
      gravity: 0.58 + Math.random() * 0.34,
      restitution: 0.36 + Math.random() * 0.24,
      floorY: Math.max(16, vh - rect.bottom - 8),
      settled: false,
      startRestoreX: 0,
      startRestoreY: 0,
      startRestoreAngle: 0,
    });
  }

  if (bodies.length === 0) {
    overlay.remove();
    return;
  }

  dispatchGravityEvent(true, false);

  let mode: 'falling' | 'restoring' = 'falling';
  let restoreStartTime = 0;
  const startTime = performance.now();
  const restoreDurationMs = 6500;
  let rafId = 0;
  let lastScrollY = window.scrollY;
  let touchStartY: number | null = null;
  let pointerX = -9999;
  let pointerY = -9999;

  const startRestore = () => {
    if (mode === 'restoring') return;
    mode = 'restoring';
    restoreStartTime = performance.now();
    dispatchGravityEvent(true, true);
    for (const b of bodies) {
      b.startRestoreX = b.x;
      b.startRestoreY = b.y;
      b.startRestoreAngle = b.angle;
    }
  };

  const autoRestoreTimer = window.setTimeout(startRestore, 9000);
  const canScrollRestore = () => performance.now() - startTime > 300;

  const onMouseMove = (e: MouseEvent) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
  };

  const onWheel = (e: WheelEvent) => {
    if (mode === 'falling' && canScrollRestore() && Math.abs(e.deltaY) > 2) {
      startRestore();
    }
  };

  const onScroll = () => {
    const curY = window.scrollY;
    if (mode === 'falling' && canScrollRestore() && Math.abs(curY - lastScrollY) > 1) {
      startRestore();
    }
    lastScrollY = curY;
  };

  const onTouchStart = (e: TouchEvent) => {
    touchStartY = e.touches[0]?.clientY ?? null;
  };

  const onTouchMove = (e: TouchEvent) => {
    if (touchStartY === null || mode !== 'falling' || !canScrollRestore()) return;
    const curY = e.touches[0]?.clientY ?? touchStartY;
    if (Math.abs(curY - touchStartY) > 12) {
      startRestore();
    }
  };

  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const cleanup = () => {
    cancelAnimationFrame(rafId);
    window.clearTimeout(autoRestoreTimer);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    for (const b of bodies) {
      b.el.style.transform = '';
      b.el.style.willChange = '';
      b.el.style.transition = '';
    }
    for (const item of hiddenContainers) {
      item.el.style.opacity = item.prevOpacity;
    }
    overlay.remove();
    dispatchGravityEvent(false, false);
    activeCleanup = null;
  };

  activeCleanup = cleanup;

  const PUSH_RADIUS = 105;

  const tick = (now: number) => {
    if (mode === 'falling') {
      for (const b of bodies) {
        // Cursor hover repulsion: push fallen letters/elements away when hovered
        const curCx = b.baseCx + b.x;
        const curCy = b.baseCy + b.y;
        const dx = curCx - pointerX;
        const dy = curCy - pointerY;
        const dist = Math.hypot(dx, dy);

        if (dist < PUSH_RADIUS && dist > 0.01) {
          const force = (1 - dist / PUSH_RADIUS) * 3.8;
          b.vx += (dx / dist) * force;
          b.vy += (dy / dist) * force - 1.1;
          b.va += (dx > 0 ? 1 : -1) * force * 0.8;
          b.settled = false;
        }

        if (!b.settled) {
          b.vy += b.gravity;
          b.x += b.vx;
          b.y += b.vy;
          b.angle += b.va;

          if (b.y >= b.floorY) {
            b.y = b.floorY;
            if (Math.abs(b.vy) > 1.8) {
              b.vy = -b.vy * b.restitution;
              b.vx *= 0.84;
              b.va *= 0.72;
            } else {
              b.vy = 0;
              b.vx *= 0.88;
              b.va *= 0.78;
              if (Math.abs(b.vx) < 0.05 && Math.abs(b.va) < 0.05) {
                b.settled = true;
              }
            }
          }

          b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.angle.toFixed(1)}deg)`;
        }
      }
      rafId = requestAnimationFrame(tick);
      return;
    }

    const elapsed = now - restoreStartTime;
    const progress = Math.min(1, elapsed / restoreDurationMs);
    const eased = easeInOutCubic(progress);
    const inv = 1 - eased;

    for (const b of bodies) {
      const cx = b.startRestoreX * inv;
      const cy = b.startRestoreY * inv;
      const ca = b.startRestoreAngle * inv;
      b.el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(${ca.toFixed(1)}deg)`;
    }

    if (progress < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      cleanup();
    }
  };

  rafId = requestAnimationFrame(tick);
}
