import { requestUuid } from './requestUuid'

const key = 'fabri.analytics.v1'
const life = 90 * 86400000
const clicks = new Set([
  'nav_home','nav_ai','nav_services','nav_gifts','install_prompt','plan_selected',
  'service_view','service_selected','occasion_selected','gift_selected','gift_style',
  'whatsapp_open','callback_open','enquiry_open','section_open',
])
type Signal = {id:string, channel:'FS'|'FG', action:string, choice?:string}
let queue:Signal[] = []
let owner:string | undefined
let timer:number | undefined
let viewed = ''
let currentPath = ''

export function privacySignal() {
  return navigator.doNotTrack === '1' || !!(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl
}
export function preference(): 'on'|'off'|'ask'|'unavailable' {
  if (privacySignal()) return 'off'
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return 'ask'
    const {id,until} = JSON.parse(raw)
    if (!Number.isFinite(until) || until <= Date.now()) {
      localStorage.removeItem(key)
      return 'ask'
    }
    return id ? 'on' : 'off'
  } catch { return 'unavailable' }
}
export function analyticsVisitor():string|undefined {
  if (preference() !== 'on') return
  try {
    const id = JSON.parse(localStorage.getItem(key) || '{}').id
    if (typeof id==='string' && /^[a-f0-9-]{36}$/.test(id)) return id
  } catch { /* Contact forms also work without storage. */ }
}
function discard() {
  clearTimeout(timer)
  timer = undefined
  queue = []
  owner = undefined
}
function flush() {
  const visitor = analyticsVisitor()
  const events = queue
  const allowed = visitor && visitor === owner
  discard()
  if (!allowed || !events.length) return
  // Separate from form and chat submissions. Only fixed catalogue keys leave the page.
  void fetch('/api/analytics',{
    method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit',
    referrerPolicy:'no-referrer', keepalive:true, body:JSON.stringify({visitor,events}),
  }).catch(()=>{})
}
function enqueue(action:string, choice?:string) {
  const visitor = analyticsVisitor()
  if (!visitor) return
  if (owner !== visitor) discard()
  owner = visitor
  queue.push({id:requestUuid(), channel:currentPath.startsWith('/gifts')?'FG':'FS', action, choice})
  if (queue.length >= 16) flush()
  else timer ??= window.setTimeout(flush,750)
}
export function pageView(path:string) {
  currentPath = path
  const visitor = analyticsVisitor()
  const page = path.split('/').find(k=>['faq','privacy','terms','support'].includes(k)) || 'home'
  const view = visitor+'|'+path
  if (!visitor || viewed === view) return
  viewed = view
  enqueue('view',page)
}
export function chooseAnalytics(allow:boolean) {
  discard()
  const id = allow && !privacySignal() ? analyticsVisitor() || requestUuid() : undefined
  try {
    localStorage.setItem(key,JSON.stringify({id,until:Date.now()+life}))
  } catch { return }
  if (!id) viewed = ''
  else pageView(currentPath)
}
export function listen() {
  const activity = (event:Event) => {
    const detail = (event as CustomEvent).detail
    const action = detail?.event?.slice(6)
    if (clicks.has(action)) enqueue(action,detail.option)
  }
  const hidden = () => { if (document.visibilityState === 'hidden') flush() }
  const changed = (e:StorageEvent) => {
    if (e.key && e.key !== key) return
    discard()
    viewed = ''
    pageView(currentPath)
  }
  window.addEventListener('fabri:event',activity)
  window.addEventListener('pagehide',flush)
  document.addEventListener('visibilitychange',hidden)
  window.addEventListener('storage',changed)
  return () => {
    window.removeEventListener('fabri:event',activity)
    window.removeEventListener('pagehide',flush)
    document.removeEventListener('visibilitychange',hidden)
    window.removeEventListener('storage',changed)
  }
}
