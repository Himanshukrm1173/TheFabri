import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import type { Occasion } from './catalogue'
import { OccasionArt } from './OccasionArt'

// Lift a fine shimmer from the pressed charm. Local coordinates keep it attached
// to the button, even while the visitor scrolls the gift options into view.
function shimmer(canvas: HTMLCanvasElement, colour: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const palette = [colour, '#D4AF6A', '#FAF5EB', '#B8233C']
  const particles = Array.from({length: 580}, () => {
    const x = (Math.random() - .5) * 58
    const y = (Math.random() - .5) * 46
    const z = Math.random()
    return {
      x, y, z, start: (y - x + 53)*6, angle: y*.083+x*.028+Math.random()*.8,
      dx: 12+Math.random()*42, dy: -Math.random()*54 - 18,
      fill: palette[Math.floor(Math.random()*palette.length)],
    }
  })
  const start = performance.now()
  let frame = 0
  const draw = (time:number) => {
    ctx.setTransform(2, 0, 0, 2, 140, 178)
    ctx.clearRect(-140, -178, 280, 250)
    for (const p of particles) {
      const t = (time-start-p.start)/1620
      if (t<=0 || t>=1) continue
      const drift = t*t*(2-t)
      const x = p.x + p.dx*drift + Math.sin(t*4+p.angle)*14*t
      const y = p.y + p.dy*drift + Math.sin(t*4+p.angle)*10*t
      ctx.globalAlpha = .72*Math.min(1,t*6)*(1-t*t*(3-2*t))
      ctx.fillStyle = p.fill
      ctx.beginPath()
      ctx.arc(x,y,(.4+.75*p.z)*(1-.6*t),0,Math.PI*2)
      ctx.fill()
    }
    if (time-start < 2260) frame = requestAnimationFrame(draw)
    else ctx.clearRect(-140,-178,280,250)
  }
  frame = requestAnimationFrame(draw)
  return () => { cancelAnimationFrame(frame); ctx.clearRect(-140,-178,280,250) }
}

export function OccasionButton({ item, selected, select, reduced }: {
  item: Occasion; selected: boolean; select: () => void; reduced: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stop = useRef<(() => void) | undefined>(undefined)
  useEffect(() => () => stop.current?.(), [reduced])
  return <motion.button type="button" aria-label={item.name} aria-pressed={selected} aria-controls="packages"
    whileHover={reduced ? undefined : { y: -5, rotateX: 8, rotateY: -5 }}
    whileTap={reduced ? undefined : { scale: .93, rotateX: -8 }}
    transition={{ type: 'spring', stiffness: 300, damping: 19 }}
    onClick={() => {
      if (!reduced && canvas.current) {
        stop.current?.()
        stop.current = shimmer(canvas.current, item.tint)
      }
      select()
    }}>
    <div className="fg-icon">
      <OccasionArt id={item.id} />
      {!reduced && <canvas ref={canvas} width="560" height="500" aria-hidden="true" />}
    </div>
    <span>{item.short}</span>
  </motion.button>
}
