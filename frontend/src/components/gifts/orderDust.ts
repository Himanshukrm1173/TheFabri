import { dissolve } from '../../utils/inquiryDust'

export function dissolveGift(panel: HTMLElement, done: () => void) {
  // Escape may be pressed while the card is still tilting into place.
  panel.getAnimations().forEach(animation => animation.finish())
  const dialog = panel.parentElement!
  const stop = dissolve(panel, dialog, false, done, { cornerRadius: 26 })
  if (stop) {
    dialog.classList.add('go-dissolving')
    panel.inert = true
  }
  return stop
}
