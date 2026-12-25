/**
 * Coordinates the Studio Preloader fragment exit -> 1s pause -> Hero particle
 * ("F." -> "The Fabri" -> text reveal) entrance sequence cleanly across components.
 */
let heroLocked = false;
let releaseTimer = 0;

export function lockHeroForIntro(): void {
  window.clearTimeout(releaseTimer);
  heroLocked = true;
}

export function isHeroLocked(): boolean {
  return heroLocked;
}

export function releaseHeroAfterDelay(delayMs = 1000): void {
  window.clearTimeout(releaseTimer);
  releaseTimer = window.setTimeout(() => {
    heroLocked = false;
    window.dispatchEvent(new Event('fabri-hero-start'));
  }, delayMs);
}

export function clearHeroLock(): void {
  window.clearTimeout(releaseTimer);
  heroLocked = false;
}
