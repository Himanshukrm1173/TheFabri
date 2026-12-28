import { lazy, Suspense, useState, type ComponentProps } from 'react'
import type { WebGLClothCard } from './WebGLClothCard'

const Cloth = lazy(() => import('./WebGLClothCard').then(module => ({default:module.WebGLClothCard})))

export function AdaptiveCloth(props:ComponentProps<typeof WebGLClothCard>) {
  const {project, framed, reduced} = props
  const [active, setActive] = useState(false)
  const capable = !reduced && matchMedia('(min-width: 960px) and (hover: hover) and (pointer: fine)').matches
    && (navigator.hardwareConcurrency || 4) >= 4
  const image = <img loading={framed?'lazy':'eager'} draggable={false} src={project.thumbnail}
    alt={framed?'':project.alt || project.name}
    className={framed?'block w-full h-full object-cover':'max-h-[70dvh] w-full object-contain'} />
  if (!capable) return image
  // A scroll past the preview should never allocate three WebGL contexts.
  const interactive = <Suspense fallback={image}><Cloth {...props} /></Suspense>
  if (!framed) return interactive
  return <div className="w-full h-full" onPointerEnter={e => {
    if (e.pointerType === 'mouse') setActive(true)
  }}>{active ? interactive : image}</div>
}
