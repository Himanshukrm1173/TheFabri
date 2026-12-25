import { useEffect, useRef, type CSSProperties } from 'react'
import { FabriLogo } from './FabriLogo'
import { useStudioMotion } from '../utils/motion'

// Render only when the associated disclosure opens. Decorative studies use
// local portfolio material and never intercept vertical touch scrolling.
export function ServiceMotion({kind}: {kind:string}) {
  const reduced = useStudioMotion()
  const area = useRef<HTMLDivElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const node = area.current
    if (!node || reduced) return
    const video = film.current
    let frame = 0, target = .65
    const seek = () => {
      if (video && video.readyState >= 2 && !video.seeking && Number.isFinite(video.duration)) {
        const time = Math.max(0,video.duration-.05)*target
        if (Math.abs(time-video.currentTime)>.045) video.currentTime = time
      }
    }
    const update = () => {
      frame = 0
      node.style.setProperty('--amount', String(target))
      seek()
    }
    const move = (e: PointerEvent) => {
      const box = node.getBoundingClientRect()
      target = Math.max(0,Math.min(1,(e.clientX-box.left)/box.width))
      if (!frame) frame = requestAnimationFrame(update)
    }
    node.addEventListener('pointermove',move,{passive:true})
    video?.addEventListener('seeked',seek)
    video?.addEventListener('loadeddata',seek)
    return () => {
      node.removeEventListener('pointermove',move)
      video?.removeEventListener('seeked',seek)
      video?.removeEventListener('loadeddata',seek)
      cancelAnimationFrame(frame)
    }
  },[reduced])
  return <div ref={area} aria-hidden="true" className="service-motion" data-kind={kind}>
    {kind === 'Globe' && <div className="study-browser">
      <img src="/studio/peblo-scroll.webp" alt="" decoding="async" />
      <i/>
    </div>}
    {kind === 'Film' && <>
      <video ref={film} muted playsInline preload="auto" poster="/studio/perfume.webp"
        src={reduced ? undefined : '/studio/perfume.mp4'} />
      <i className="study-playhead"/>
    </>}
    {kind === 'Images' && <>
      <img src="/studio/02.webp" alt="" decoding="async" />
      <img src="/studio/02.webp" alt="" className="study-print" decoding="async" />
    </>}
    {kind === 'Layout' && <div className="study-devices">
      <img src="/studio/chutti.webp" alt="" />
      <img src="/studio/chutti-phone.webp" alt="" />
    </div>}
    {kind === 'Palette' && <div className="study-brand">
      <FabriLogo className="studio-monogram"/>
      <div>{['#d92638','#7b1427','#d4af6a','#f4f3ef'].map(color=><i key={color} style={{background:color}} />)}</div>
    </div>}
    {kind === 'Cpu' && <svg viewBox="0 0 320 120" fill="none" stroke="currentColor">
      {[-1,0,1].map((sign,i)=><g key={sign} style={{'--order':i} as CSSProperties}>
        <path d={`M32 60 C100 60 78 ${60+sign*40} 160 ${60+sign*40} S220 60 288 60`} opacity=".3"/>
        <path className="study-signal" pathLength="100" d={`M32 60 C100 60 78 ${60+sign*40} 160 ${60+sign*40} S220 60 288 60`}/>
        <rect x="152" y={52+sign*40} width="16" height="16" rx="5" fill="#101014"/>
      </g>)}
      <circle cx="32" cy="60" r="7" fill="#d92638"/><circle cx="288" cy="60" r="7" fill="#d92638"/>
    </svg>}
  </div>
}
