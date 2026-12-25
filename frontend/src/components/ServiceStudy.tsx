import { useId } from 'react'

// A small line drawing beside each service, using its existing icon key.
export function ServiceStudy({ kind }: { kind: string }) {
  const id = useId()
  const scene = (() => {
    switch (kind) {
      case 'Globe': return <>
        <rect x="7" y="5" width="68" height="36" rx="4" />
        <path d="M7 13H75 M13 9h1m4 0h1 M13 20h22v14H13z M41 21h26m-26 6h19m-19 6h11" />
      </>
      case 'Film': return <>
        <path d="M3 8H79V38H3Z M3 14H79M3 32H79M14 14V32M68 14V32" />
        <path d="M6 11H77M6 35H77" strokeDasharray="3 5" />
        <path d="M36 17L48 23L36 29Z" fill="currentColor" />
      </>
      case 'Images': return <>
        <path d="M10 12V41H64 M17 5H72V35H17Z M18 34L34 18L48 32L58 22L71 34" />
        <circle cx="53" cy="14" r="4" />
      </>
      case 'Layout': return <>
        <rect x="10" y="5" width="20" height="36" rx="4" />
        <rect x="36" y="5" width="36" height="16" rx="4" />
        <path d="M36 27H72M36 33H64M36 39H55M18 36H22" />
      </>
      case 'Palette': return <>
        <path d="M7 35C35 35 47 9 75 9M7 35L22 8M75 9L60 36" />
        {[[7,35],[22,8],[60,36],[75,9]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="3" />)}
      </>
      default: return <>
        <path d="M14 23H25Q30 23 30 18V14Q30 9 35 9H42M14 23H25Q30 23 30 28V32Q30 37 35 37H42M52 9H64Q70 9 70 15V18M52 37H64Q70 37 70 31V28" />
        {[[9,23],[47,9],[47,37],[70,23]].map(([x,y]) => <circle key={x+y} cx={x} cy={y} r="5" />)}
      </>
    }
  })()
  return <svg className="service-study" viewBox="0 0 82 46" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
    <defs><g id={id}>{scene}</g></defs>
    <use href={'#' + id} opacity=".4" />
    <use href={'#' + id} className="study-ink" />
  </svg>
}
