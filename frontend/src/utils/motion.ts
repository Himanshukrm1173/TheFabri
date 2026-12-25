import { useSyncExternalStore } from 'react'

const media = window.matchMedia('(prefers-reduced-motion: reduce)')
const key = 'fabri-minimal-motion'
let minimal = false
try { minimal = localStorage.getItem(key) === '1' } catch { /* storage optional */ }
const subscribers = new Set<() => void>()
export const motionReduced = () => minimal || media.matches
function update() {
  document.documentElement.toggleAttribute('data-minimal-motion', motionReduced())
  subscribers.forEach(notify => notify())
}
media.addEventListener('change', update)
update()
function subscribe(notify: () => void) {
  subscribers.add(notify)
  return () => { subscribers.delete(notify) }
}
export function useStudioMotion() {
  return useSyncExternalStore(subscribe, motionReduced)
}
export function toggleMotion() {
  minimal = !minimal
  try { localStorage.setItem(key, minimal ? '1' : '0') } catch { /* session only */ }
  update()
}
export const systemReduced = () => media.matches
