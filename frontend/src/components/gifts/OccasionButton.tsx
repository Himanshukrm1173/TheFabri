import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import type { Occasion } from './catalogue'
import { OccasionArt } from './OccasionArt'

// Lift a small cloud off the pressed charm. Local coordinates keep it attached
// to the button, even while the visitor scrolls the gift options into view.
function shimmer(canvas: HTMLCanvasElement, colour: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const palette = [colour, '#ffde94', '#fff5d7', '#ff9168']
  const dust = Array.from({length: 210}, () => {
    const x = (Math.random() - .5) * 58
    const y = (Math.random() - .5) * 46
    const z = Math.random()
    return {
      x, y, z, start: (y - x + 53)*2, angle: Math.random()*6.28,
      dx: (Math.random()-.42)*135, dy: -Math.random()*85 - 12,
      fill: palette[Math.floor(Math.random()*palette.length)],
    }
  })
  const start = performance.now()
  let frame = 0
  const draw = (time:number) => {
    ctx.setTransform(2, 0, 0, 2, 140, 178)
    ctx.clearRect(-140, -178, 280, 250)
    for (const p of dust) {
      const t = (time-start-p.start)/910
      if (t<=0 || t>=1) continue
      const depth = 1 + p.z * t * .6
      const k = .8 + p.z * 1.9
      const x = (p.x + p.dx*t + Math.sin(t*7+p.angle)*8*t)*depth
      const y = (p.y + p.dy*t - 18*Math.sin(t*3))*depth
      ctx.globalAlpha = Math.min(1,t*14) * (1-t*t)
      ctx.fillStyle = p.fill
      ctx.fillRect(x,y,k*depth,k*(.6+Math.abs(Math.cos(t*10+p.angle))))
    }
    if (time-start < 1130) frame = requestAnimationFrame(draw)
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
