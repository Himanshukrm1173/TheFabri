/** A frame-based effect can keep its scene mounted without drawing while offscreen. */
export function visibilityBudget(target: Element) {
  let visible = true;
  const observer = typeof IntersectionObserver === 'undefined' ? undefined
    : new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; });
  observer?.observe(target);
  return { shouldDraw: () => visible && !document.hidden, dispose: () => observer?.disconnect() };
}
