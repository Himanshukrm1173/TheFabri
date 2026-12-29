import { useState, useEffect } from 'react'
import { Download } from 'lucide-react'
import { track } from '../utils/events'

interface InstallPrompt extends Event {
  prompt():Promise<unknown>
}
let offer:InstallPrompt | undefined
function update(prompt?:InstallPrompt) {
  offer=prompt
  window.dispatchEvent(new Event('fabri:install-available'))
}
window.addEventListener('beforeinstallprompt',e=>update(e as InstallPrompt))
window.addEventListener('appinstalled',()=>update())

export function InstallApp() {
  const [available,setAvailable]=useState(!!offer)
  useEffect(()=>{
    const refresh=()=>setAvailable(!!offer)
    window.addEventListener('fabri:install-available',refresh)
    refresh()
    return ()=>window.removeEventListener('fabri:install-available',refresh)
  },[])
  if (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?:boolean}).standalone) return null
  if (available) return <button className="inline-flex min-h-11 items-center gap-2" type="button" onClick={()=>{
    if(!offer)return
    track('install_prompt')
    void offer.prompt().catch(()=>{}).finally(()=>update())
  }}><Download size={15} aria-hidden="true"/>Install The Fabri</button>
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)) {
    return <details className="max-w-xs text-sm"><summary className="cursor-pointer py-3">Add to Home Screen</summary>
      In Safari, tap Share, then Add to Home Screen. If you see Open as Web App, turn it on and tap Add.
    </details>
  }
  return null
}
