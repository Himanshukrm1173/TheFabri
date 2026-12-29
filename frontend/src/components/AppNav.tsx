import { useEffect, useState } from 'react'
import { Gift, House, LayoutGrid, Sparkles } from 'lucide-react'
import { track } from '../utils/events'
import './AppNav.css'

type Props = {
  page: 'studio' | 'gifts' | 'help'
  onAssistant: () => void
}

export function AppNav({page, onAssistant}:Props) {
  const [services, setServices] = useState(false)
  useEffect(() => {
    if (page !== 'studio') return
    const section = document.getElementById('services')
    if (!section) return
    // No per-frame scroll handlers. Activate Services near the reading line.
    const observer = new IntersectionObserver(([entry]) => setServices(entry.isIntersecting),
      { rootMargin:'-72px 0px -96px 0px' })
    observer.observe(section)
    return () => observer.disconnect()
  },[page])

  return <nav className="fabri-dock" aria-label="Main shortcuts">
    <a href="/" onClick={()=>track('nav_home')} aria-current={page==='studio' && !services ? 'page' : undefined}>
      <House aria-hidden="true"/>Home
    </a>
    <button type="button" aria-label="Open The Fabri Assistant" aria-haspopup="dialog"
      onClick={()=>{track('nav_ai'); onAssistant()}}>
      <Sparkles aria-hidden="true"/>AI
    </button>
    <a href="/#services" onClick={()=>track('nav_services')} aria-current={services?'location':undefined}>
      <LayoutGrid aria-hidden="true"/>Services
    </a>
    <a href="/gifts/" onClick={()=>track('nav_gifts')} aria-current={page==='gifts'?'page':undefined}>
      <Gift aria-hidden="true"/>Gifts
    </a>
  </nav>
}
