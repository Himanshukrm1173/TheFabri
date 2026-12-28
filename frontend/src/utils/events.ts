// Fixed vocabulary only. No visitor identifiers, URLs or form contents.
type Action = 'film_play' | 'plan_selected' | 'gift_style' | 'chat_question' |
  'enquiry_saved' | 'question_saved' | 'callback_saved' | 'support_saved'

export function track(action:Action) {
  if (navigator.doNotTrack==='1') return
  const event = {event:'fabri_'+action, section:location.pathname.startsWith('/gifts')?'gifts':'studio'}
  window.dispatchEvent(new CustomEvent('fabri:event',{detail:event}))
  const host = window as Window & {dataLayer?:typeof event[]}
  try {host.dataLayer?.push(event)} catch { /* A tag manager must never interrupt checkout. */ }
}
