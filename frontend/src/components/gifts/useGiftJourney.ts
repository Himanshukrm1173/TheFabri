import { useMotionValue } from 'framer-motion'
import { useLayoutEffect, useRef } from 'react'

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const cubic = (x: number) => 1 - (1 - clamp(x)) ** 3
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function useGiftJourney(reduced: boolean) {
  const reveal = useMotionValue(0)
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const main = ref.current!
    const parcel = main.querySelector<HTMLElement>('.fg-traveller')!
    const slots = Array.from(main.querySelectorAll<HTMLElement>('.fg-stop'))
    const sections = Array.from(main.querySelectorAll<HTMLElement>('.fg-hero, .fg-picker, .fg-catalogue, .fg-guide'))
    const options = Array.from(main.querySelectorAll<HTMLElement>('.fg-options button'))
    const title = main.querySelector<HTMLElement>('.fg-picker h2')!
    let stops: { x:number; y:number; width:number }[] = []
    let tops: number[] = []
    let frame = 0
    let stacked = false
    const threads = parcel.querySelector<HTMLElement>('.fg-threads')!
    let previousA = -1, previousB = -1, lastY = -1
    function paint() {
      const y = window.scrollY
      const [hero, picker, small, finish] = stops
      if (reduced) {
        const slot = y >= tops[1] * .5 ? picker : hero
        parcel.style.transform = `translate(${slot.x-slot.width/2}px,${slot.y-slot.width/2.28}px) scale(${slot.width/hero.width})`
        return
      }
      const a = clamp(y / tops[1])
      const b = clamp((y - tops[1]) / (tops[2] - tops[1]))
      if (lastY === y || (lastY >= tops[3] && y >= tops[3])) return
      lastY = y
      const r = a*a*(3-2*a)
      let x = mix(hero.x, picker.x, r)
      let top = mix(hero.y, picker.y - tops[1], r) + Math.min(y,tops[1])
      let width = mix(hero.width, picker.width, r)
      if (y > tops[1]) {
        x = mix(picker.x, small.x, b)
        top = mix(picker.y, small.y, b) - Math.sin(Math.PI * b) * innerHeight * .09
        width = mix(picker.width, small.width, b)
      }
      // On narrow screens the choices are directly below the model. Let it
      // scroll away before it reappears in the small catalogue slot.
      if(stacked && b>0 && b<1){
        const transition = clamp((b-.25)/.4)
        top=mix(picker.y,small.y,transition)
        width=mix(picker.width,small.width,transition)
        parcel.style.opacity=String(1-clamp((b-.1)/.15)+clamp((b-.65)/.2))
      }else parcel.style.opacity=''
      // Keep the package controls clear while the parcel passes out of view.
      const travel = Math.min(innerHeight * .8, (tops[3] - tops[2]) * .65)
      const end = clamp((y - tops[3] + travel) / travel)
      if (end > 0) {
        x = finish.x
        width = mix(small.width, finish.width, cubic(end))
        top = finish.y + (1 - end) ** 2 * innerHeight * .24
      }
      const scale = width / hero.width
      parcel.style.transform = `translate3d(${x-width/2}px,${top-width/2.28}px,0) scale(${scale})`
      parcel.style.pointerEvents = (a > .12 && a < .88) || (b > .12 && b < 1) ? 'none' : ''
      if (previousB !== b) {
        previousB = b
        const opacity = 1-clamp(b*2.5)
        threads.style.opacity = String(opacity)
        threads.style.visibility = opacity ? '' : 'hidden'
      }
      if (previousA !== a) {
        previousA = a
        // Finish opening before the occasion controls come into focus.
        reveal.set(clamp(a / .96))
        threads.style.transform = 'translate(-50%,-50%) rotate('+(a*48-18)+'deg)'
        const titleReveal = .55 + .45 * a
        title.style.color = `color-mix(in srgb,#978d91, var(--fg-paper) ${clamp((titleReveal-.6)/.16)*100}%)`
        options.forEach((option, i) => {
          const p = cubic((titleReveal - .66 - i * .02) / .18)
          option.style.opacity = String(p)
          option.style.translate = `0 ${14*(1-p)}px`
        })
      }
    }
    function measure() {
      const origin = main.getBoundingClientRect()
      stops = slots.map(slot => {
        const box = slot.getBoundingClientRect()
        return { x: box.left - origin.left + box.width/2, y: box.top - origin.top + box.height/2, width: box.width }
      })
      stacked = title.getBoundingClientRect().top - origin.top > stops[1].y
      tops = sections.map(section => section.getBoundingClientRect().top - origin.top)
      parcel.style.width = stops[0].width + 'px'
      lastY = -Infinity
      if (!frame) paint()
    }
    const observer = new ResizeObserver(measure)
    ;[...sections, ...slots].forEach(node => observer.observe(node))
    measure()

    // Follow native scrolling without trapping wheel, keyboard or touch gestures.
    function scroll(){
      if(frame)return
      frame=requestAnimationFrame(()=>{frame=0;paint()})
    }
    window.addEventListener('scroll',scroll,{passive:true})
    return () => {
      window.removeEventListener('scroll',scroll)
      parcel.style.opacity=''
      parcel.style.pointerEvents=''
      threads.style.visibility = threads.style.opacity = threads.style.transform = ''
      observer.disconnect()
      cancelAnimationFrame(frame)
      title.style.color = ''
      options.forEach(option => { option.style.opacity = option.style.translate = '' })
    }
  }, [reduced, reveal])
  return {ref, reveal}
}
