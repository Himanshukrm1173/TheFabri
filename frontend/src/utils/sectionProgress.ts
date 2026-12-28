import { useEffect, type RefObject } from 'react'
import { useMotionValue } from 'framer-motion'

// Read section geometry on layout changes. A swipe only needs the scroll
// offset, even when a spring is already writing to a child transform.
export function useSectionProgress(ref:RefObject<HTMLElement | null>, start=1, end=0) {
  const progress = useMotionValue(0)
  useEffect(()=>{
    const node=ref.current
    if(!node)return
    let origin=0, span=1
    const update=()=>progress.set(Math.max(0,Math.min(1,(scrollY-origin)/span)))
    const measure=()=>{
      let top=0
      for(let el:HTMLElement|null=node;el;el=el.offsetParent as HTMLElement|null)top+=el.offsetTop
      origin=top-innerHeight*start
      span=Math.max(1,node.offsetHeight+innerHeight*(start-end))
      update()
    }
    const sizes=new ResizeObserver(measure)
    sizes.observe(node)
    sizes.observe(document.body)
    const near=new IntersectionObserver(([entry])=>{
      measure()
      if(entry.isIntersecting)window.addEventListener('scroll',update,{passive:true})
      else window.removeEventListener('scroll',update)
    },{rootMargin:'65% 0px'})
    near.observe(node)
    window.addEventListener('resize',measure)
    measure()
    return ()=>{
      sizes.disconnect()
      near.disconnect()
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',measure)
    }
  },[ref,start,end,progress])
  return progress
}
