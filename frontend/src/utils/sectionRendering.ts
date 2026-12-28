// Keep the browser's native scroll range and find-in-page behavior. Give it
// an exact placeholder before it can skip rendering a distant section.
export function manageSectionRendering() {
  const mobile=matchMedia('(max-width: 900px)')
  if(!CSS.supports('content-visibility','auto'))return
  const sections=document.querySelectorAll<HTMLElement>(
    '#studio-main > :is(#home,.studio-preview,#services,#work,#about,#process,[data-deck])'
  )
  let frame=0
  const pending=new Map<HTMLElement,number>()
  const clear=()=>{
    cancelAnimationFrame(frame)
    frame=0
    pending.clear()
    sections.forEach(node=>{
      node.style.removeProperty('content-visibility')
      node.style.removeProperty('contain-intrinsic-block-size')
    })
  }
  const sizes=new ResizeObserver(entries=>{
    if(!mobile.matches)return
    for(const entry of entries){
      const node=entry.target as HTMLElement
      const height=entry.contentRect.height
      if(height>0 && !node.style.getPropertyValue('content-visibility'))pending.set(node,height)
    }
    // Containment changes layout. Apply outside ResizeObserver delivery and
    // let the browser remember the actual size on subsequent visits.
    if(pending.size && !frame)frame=requestAnimationFrame(()=>{
      frame=0
      for(const [node,height] of pending){
        sizes.unobserve(node)
        node.style.setProperty('contain-intrinsic-block-size','auto '+height+'px')
        node.style.setProperty('content-visibility','auto')
      }
      pending.clear()
    })
  })
  const sync=()=>{
    sizes.disconnect()
    clear()
    if(mobile.matches)sections.forEach(node=>sizes.observe(node))
  }
  const orientation=matchMedia('(orientation: portrait)')
  orientation.addEventListener('change',sync)
  mobile.addEventListener('change',sync)
  sync()
  return ()=>{
    orientation.removeEventListener('change',sync)
    mobile.removeEventListener('change',sync)
    sizes.disconnect()
    clear()
  }
}
