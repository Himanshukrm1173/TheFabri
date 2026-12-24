// Keep exactly one frame pending while the effect is on screen.
export function animateWhileVisible(element: Element, draw: FrameRequestCallback) {
  let frame: number | undefined;
  let visible = false;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    draw(now);
  }
  function sync() {
    if (visible && !document.hidden) {
      if (frame === undefined) frame = requestAnimationFrame(tick);
    } else if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', sync);
  return () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', sync);
    visible = false;
    sync();
  };
}
