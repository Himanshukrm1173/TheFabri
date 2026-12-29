// Fixed vocabulary only. No visitor identifiers, URLs or form contents.
type Action = 'film_play' | 'plan_selected' | 'gift_style' | 'chat_question' |
  'enquiry_saved' | 'question_saved' | 'callback_saved' | 'support_saved' |
  'nav_home' | 'nav_ai' | 'nav_services' | 'nav_gifts' | 'install_prompt' |
  'service_view' | 'service_selected' | 'occasion_selected' | 'gift_selected' | 'whatsapp_open' | 'callback_open' | 'enquiry_open' | 'section_open'

const options = new Set([
  'web-dev', 'brand-film', 'ai-images', 'ui-ux', 'graphic-design', 'interactive-systems',
  'birthday', 'proposal', 'anniversary', 'new-year', 'friendship', 'farewell', 'festival', 'just-because',
  'occasions', 'packages', 'how-it-works', 'work', 'pricing',
  'enquiries', 'trust', 'bookings', 'romantic', 'playful', 'minimal', 'cinematic',
  'image', 'video', 'custom-video', 'greeting', 'interactive', 'proposal-site', 'custom-site',
])

export function track(action:Action, option?:string) {
  if (navigator.doNotTrack==='1' || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl) return
  const event = {
    event:'fabri_'+action,
    section:location.pathname.startsWith('/gifts')?'gifts':'studio',
    ...(option && options.has(option) ? {option} : {}),
  }
  window.dispatchEvent(new CustomEvent('fabri:event',{detail:event}))
  const host = window as Window & {dataLayer?:typeof event[]}
  try {host.dataLayer?.push(event)} catch { /* A tag manager must never interrupt checkout. */ }
}
