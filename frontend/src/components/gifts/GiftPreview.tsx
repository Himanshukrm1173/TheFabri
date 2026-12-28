import type { MotionValue } from 'framer-motion'
import { useCallback, useEffect, useState, type ComponentType } from 'react'
import { occasionPreview, type Occasion } from './catalogue'
import poster from './closed-gift.webp'

export type Preview = {reveal:MotionValue<number>; occasion:Occasion; revision:number; reduced:boolean}
export type StageProps = Preview & {onFailure:()=>void}

export default function GiftPreview(props:Preview) {
  const [Stage, mount] = useState<ComponentType<StageProps>>()
  const [failed, fail] = useState(false)
  const onFailure = useCallback(() => fail(true), [])
  useEffect(() => {
    if (!window.WebGL2RenderingContext) { fail(true); return }
    let active = true
    // Paint the lightweight first frame before fetching the renderer.
    const frame = requestAnimationFrame(() => {
      void import('./KeepsakeStage').then(module => {
        if (active) mount(() => module.default)
      }).catch(() => { if (active) fail(true) })
    })
    return () => { active = false; cancelAnimationFrame(frame) }
  }, [])
  return <div className="fg-stage fg-keepsake">
    <div className="fg-photo-fallback">
      {failed || props.reduced ? <>
        <img src="/assets/gifts/base.webp" alt=""/>
        <img src={occasionPreview(props.occasion.id)} alt={props.occasion.name+' keepsake'}/>
        <img src="/assets/gifts/lid.webp" alt=""/>
      </> : <img className="fg-closed" src={poster} alt="Wrapped gift"/>}
    </div>
    {Stage && !failed && <Stage {...props} onFailure={onFailure}/>}
  </div>
}
