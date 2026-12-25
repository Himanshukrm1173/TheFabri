import { useEffect, useRef } from 'react'
import { useStudioMotion } from '../utils/motion'
import { animateWhileVisible } from '../utils/visibleAnimation'

// Sample the warp of a twisting ribbon. A local spring pulls the weave
// toward the pointer, while scroll position determines the angle of each fold.
export function Silk({ hero = false }: { hero?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useStudioMotion()
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let w = 0, h = 0, phase = 0, last = 0
    let targetX = .5, x = .5, pull = 0, targetPull = 0, speed = 0
    let previous = window.scrollY, travel = 0
    const pointer = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      targetX = (e.clientX - box.left) / w
      const dy = (e.clientY - box.top) / h - .5
      targetPull = Math.abs(dy) < 1 ? Math.sin(dy * Math.PI) * .24 : 0
    }
    const reset = () => { targetPull = 0 }
    const draw = (now: number) => {
      if (now && now - last < 1000 / 36) return
      const dt = Math.min(.05, (now - last) / 1000)
      last = now
      const ease = 1 - Math.exp(-dt * 9)
      const delta = window.scrollY - previous
      previous = window.scrollY
      travel += (Math.max(-1, Math.min(1, delta / 55)) - travel) * ease
      phase += dt * .46
      x += (targetX - x) * ease
      speed += ((targetPull - pull) * 95 - speed * 13) * dt
      pull += speed * dt
      const t = phase + (reduced ? 0 : previous * .002)
      ctx.clearRect(0, 0, w, h)
      const count = w < 640 ? 13 : 25
      const steps = Math.ceil(w / 9)
      const gradient = ctx.createLinearGradient(0, 0, w, 0)
      const glint = .5 + .29 * Math.sin(t * .83)
      gradient.addColorStop(0, '#aa103500')
      gradient.addColorStop(.16, '#cc173c')
      gradient.addColorStop(glint - .04, '#ff344e')
      gradient.addColorStop(glint, '#ffc198')
      gradient.addColorStop(glint + .04, '#ff4456')
      gradient.addColorStop(.84, '#c91039')
      gradient.addColorStop(1, '#b70a3100')
      ctx.strokeStyle = gradient
      for (let i = 0; i < count; i++) {
        const v = i * 2 / (count - 1) - 1
        ctx.beginPath()
        for (let j = 0; j <= steps; j++) {
          const u = j / steps
          const twist = 9 * u + t + .33 * v
          const width = hero ? .16 : .25
          const fold = width * v * Math.cos(twist) * Math.sin(Math.PI * u)
          const bend = .12 * Math.sin(7 * u - t + .24 * v) + .065 * Math.sin(17 * u + t)
          const lift = pull * Math.exp(-55 * (u - x) ** 2)
          const y = .5 + fold + bend + lift + travel * .09 * Math.cos(twist)
          ctx.lineTo(w * u, h * y)
        }
        ctx.globalAlpha = i === 0 || i === count - 1 ? .85 : .19 + .12 * Math.sin(v * 5 + t)
        ctx.lineWidth = i === 0 ? 1.15 : .72
        ctx.stroke()
      }
    }
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(2, devicePixelRatio)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(0)
    })
    resize.observe(canvas)
    const stop = reduced ? undefined : animateWhileVisible(canvas, draw)
    const area = canvas.closest('section') ?? canvas.parentElement
    if (!reduced) {
      area?.addEventListener('pointermove', pointer, { passive: true })
      area?.addEventListener('pointerleave', reset)
    }
    return () => {
      resize.disconnect()
      stop?.()
      area?.removeEventListener('pointermove', pointer)
      area?.removeEventListener('pointerleave', reset)
    }
  }, [reduced, hero])
  return <canvas ref={ref} aria-hidden="true" className={hero ? 'silk silk-hero' : 'silk'} />
}
