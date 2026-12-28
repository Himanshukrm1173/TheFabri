// Both train encodes are 24 fps. Seek to frame centres to avoid rounding
// ambiguity in reverse scrubbing, and never queue up stale scroll positions.
export function trainTime(progress: number, duration: number) {
  const fps = 24
  const frame = Math.floor(Math.max(0, Math.min(1, progress)) * Math.max(0, duration * fps - 1))
  return Math.min(duration, (frame + .5) / fps)
}

export function easeFrame(value: number, target: number, rate: number, ms: number) {
  const blend = 1 - Math.pow(1-rate, Math.min(64, Math.max(0, ms)) * .06)
  const next = value + (target - value) * blend
  return Math.abs(next-target) < .0001 ? target : next
}
