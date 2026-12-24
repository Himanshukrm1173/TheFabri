import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import GiftBox from './GiftBox'
import { OccasionArt } from './OccasionArt'
import type { Occasion } from './catalogue'

function Flourishes({ id }: { id: Occasion['id'] }) {
  return <div className={'fg-flourishes fg-' + id} aria-hidden="true">
    {id === 'birthday' && <>
      <i className="fg-balloon" /><i className="fg-balloon" />
      {Array.from({ length: 16 }, (_, i) => (
        <b key={i} style={{ left: (i % 2 ? 73 : 2) + i * 13 % 24 + '%', top: 12 + i * 37 % 67 + '%',
          background: ['#ffc479', '#ff668a', '#ffd7dd'][i%3], rotate: i * 29 + 'deg' }} />
      ))}
    </>}
    {id === 'proposal' && Array.from({ length: 12 }, (_, i) =>
      <i className="fg-petal" key={i} style={{ left: i*37%100 + '%', top: (i*43%84+6)+'%', rotate: i*42+'deg', animationDelay: -i*.3+'s' }} />)}
    {id === 'farewell' && <><i className="fg-photo" /><i className="fg-photo" /></>}
    {id === 'new-year' && <><i className="fg-salute"/><i className="fg-salute"/></>}
    {id !== 'birthday' && id !== 'farewell' && [0,1].map(i =>
      <div className="fg-charm" key={i}><OccasionArt id={id} /></div>)}
  </div>
}

export default function GiftStage({ id, reduced, teaser = false }: {
  id?: Occasion['id']; reduced: boolean; teaser?: boolean
}) {
  const [unwrapped, setUnwrapped] = useState(reduced)
  const [replay, setReplay] = useState(0)
  useEffect(() => {
    if (reduced) return
    setUnwrapped(false)
    const timer = window.setTimeout(() => setUnwrapped(true), replay ? 1200 : 850)
    return () => window.clearTimeout(timer)
  }, [reduced, replay])
  const open = reduced || unwrapped
  const art = <>
    <div className="fg-orbit" aria-hidden="true" />
    <div className="fg-glints" aria-hidden="true">
      {Array.from({length: 20}, (_, i) => <i key={i}
        style={{ left: i * 37 % 101 + '%', top: 5 + i * 53 % 88 + '%', animationDelay: -i * .34 + 's' }} />)}
    </div>
    {id && open && <Flourishes key={id} id={id} />}
    <GiftBox snapKey={`${id}-${replay}`} open={open} reducedMotion={reduced} />
  </>
  if (teaser || reduced) return <div className="fg-stage" aria-hidden="true">{art}</div>
  return <button type="button" className="fg-stage" onClick={() => setReplay(n => n + 1)}
    aria-label="Replay gift opening">
    {art}
    <span className="fg-replay"><RotateCcw size={13} /> Replay</span>
  </button>
}
