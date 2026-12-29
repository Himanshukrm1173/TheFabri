import { useEffect, useState } from 'react'
import { chooseAnalytics, preference, privacySignal } from '../utils/analytics'
import './AnalyticsChoice.css'

export function AnalyticsChoice() {
  const [open,setOpen] = useState(()=>preference()==='ask')
  useEffect(()=>{
    const show = () => setOpen(true)
    const sync = () => setOpen(preference()==='ask')
    window.addEventListener('fabri:privacy',show)
    window.addEventListener('storage',sync)
    return () => {
      window.removeEventListener('fabri:privacy',show)
      window.removeEventListener('storage',sync)
    }
  },[])
  if (!open) return null
  const decide = (allow:boolean) => { chooseAnalytics(allow); setOpen(false) }
  const current = preference()
  const disabled = privacySignal() || current==='unavailable'
  return <aside className="fa-permission" aria-label="Optional analytics">
    {disabled ? <>Analytics is off because of your browser settings.
      <button onClick={()=>setOpen(false)}>Close</button></> : <>
      <p>{current!=='ask' && <strong>Analytics is {current}. </strong>}May we use a random browser ID for 90 days to measure visits, clicks and enquiries across both sites?</p>
      <div>
        <a href={location.pathname.startsWith('/gifts')?'/gifts/privacy/#analytics':'/privacy/#analytics'}>Privacy</a>
        <button onClick={()=>decide(false)}>{current==='on'?'Turn off':'No thanks'}</button>
        <button onClick={()=>current==='on'?setOpen(false):decide(true)}>{current==='on'?'Keep on':'Allow analytics'}</button>
      </div>
    </>}
  </aside>
}
