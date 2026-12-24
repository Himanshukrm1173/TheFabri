import { useId } from 'react'
import type { Occasion } from './catalogue'

const stars = 'M0 -6Q.65 -.7 5 0Q.65 .7 0 6Q-.65 .7 -5 0Q-.65 -.7 0 -6'
const heart = 'M36 59C-17 26 20 1 36 23C52 1 89 26 36 59Z'

// Small illustrated charms share the same finishes as the box and ribbon.
export function OccasionArt({ id }: { id: Occasion['id'] }) {
  const key = useId().replace(/:/g, '')
  const [gold, rose, lilac, blue] = ['g','r','l','b'].map(i => 'url(#' + key + i + ')')
  const milk = '#fff3db'
  const star = (x:number, y:number, size=1) =>
    <path d={stars} transform={`translate(${x} ${y}) scale(${size})`} fill={milk} />
  const smile = (x:number, y:number, angle:number, fill:string) => (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <circle r="17" fill={fill} stroke={milk} strokeWidth="2" />
      <path d="M-5 -5v4m10 -4v4m-11 4q6 9 12 0" fill="none" stroke="#612038" strokeWidth="2.3" />
    </g>
  )
  const firework = (x:number,y:number,r:number,fill:string) => (
    <g transform={`translate(${x} ${y}) scale(${r})`} stroke={fill} strokeWidth="2.5">
      {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${30*i})`}
        d={i % 2 ? 'M0 -6v-7M0 -18v-.1' : 'M0 -7v-11 M0 -23v-.1'} />)}
    </g>
  )
  function motif() {
    switch (id) {
      case 'birthday':
        return <>
          <ellipse cx="36" cy="57" rx="28" ry="5" fill={gold}/>
          <path d="M13 34h46v19c0 8-46 8-46 0Z" fill={rose}/>
          <path d="M13 47q23 7 46 0" fill="none" stroke="#ffe1af" strokeWidth="3"/>
          <path d="M13 33c0-10 46-10 46 0v6q-4 7-8 0q-4-5-7 1t-8 1t-8 0t-7-2t-8 0Z" fill={milk}/>
          {[24,36,48].map((x,i) => <g key={x} transform={`translate(${x} ${i===1?28:30})`}>
            <rect x="-2.5" y="-10" width="5" height="12" rx="1" fill={i===1?rose:lilac}/>
            <path d="M0 -11Q-6 -13 0 -21Q6 -13 0 -11" fill={gold}/>
          </g>)}
          {star(9,22,.75)}{star(61,16)}
        </>
      case 'proposal':
        return <g transform="rotate(-12 36 36)">
          <path d={heart} fill={rose} stroke="#ffb999" strokeWidth="1.4"/>
          <path d="M17 27q1-7 8-7" stroke="#ffe5de" strokeWidth="3" fill="none"/>
          <path d="M7 55 64 18m-10 1 10-1-4 10M14 55l-7 4m4-10-6 4" stroke={gold} strokeWidth="3" fill="none"/>
          {star(49,46,1.1)}{star(12,10,.7)}
        </g>
      case 'anniversary':
        return <>
          <g stroke={gold} strokeWidth="5" fill="none">
            <circle cx="27" cy="40" r="17"/><circle cx="46" cy="36" r="17"/>
          </g>
          <path d="M18 17l5-6h9l5 6-10 9Z" fill={lilac} stroke={milk} strokeWidth="1.5"/>
          <path d="M19 17h17m-12-5 3 13 4-13" stroke={milk} fill="none"/>
          {star(56,13)}{star(49,56,.7)}
        </>
      case 'new-year':
        return <>{firework(27,29,1.04,'#ffd486')}{firework(51,46,.78,'#ffa3bf')}{star(55,13)}{star(18,56,.8)}</>
      case 'friendship':
        return <>{smile(25,39,-18,gold)}{smile(48,32,16,rose)}{star(22,12)}{star(52,57,.7)}</>
      case 'farewell':
        return <g transform="rotate(-10 36 36)">
          <path d="M17 29v17q18 14 38 0V29Z" fill={blue}/>
          <path d="m5 26 31-14 31 14-31 14Z" fill={lilac} stroke={milk} strokeWidth="1.4"/>
          <path d="m36 26 23 6v17" fill="none" stroke="#ffd695" strokeWidth="2.5"/>
          <path d="m55 55 4-11 4 11Z" fill={gold}/>{star(10,44)}{star(55,12,.75)}
        </g>
      case 'festival':
        return <>
          <path d="M36 39Q17 32 37 6Q55 32 36 39" fill={gold}/>
          <path d="M36 39Q28 34 36 21Q44 34 36 39" fill={milk}/>
          <path d="M7 37Q36 45 65 37C57 67 15 67 7 37Z" fill={rose} stroke="#ffd17a" strokeWidth="2"/>
          <path d="M12 42q5 9 11 2q5 12 13 1q8 11 13-1q6 7 11-2" stroke="#ffcf85" fill="none" strokeWidth="2"/>
          {star(12,24)}{star(57,19)}
        </>
      case 'just-because':
        return <g transform="rotate(-10 36 36)">
          <path d="M10 28 36 9 62 28v28H10Z" fill={lilac}/>
          <path d={heart} transform="translate(14 3) scale(.61)" fill={rose} stroke="#ffd7b3" strokeWidth="2"/>
          <path d="M10 28 36 44 62 28v28H10Z" fill={milk}/>
          <path d="m10 56 23-16q3-2 6 0l23 16" fill="#ffc8bf" stroke="#dfa0a3"/>
          {star(58,14)}{star(8,13,.7)}
        </g>
    }
  }
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        {[
          ['g','#fff5cc','#ffc259','#b4561c'],
          ['r','#ffb7bf','#ff506e','#b30749'],
          ['l','#fff6ff','#c8b1ff','#8356d6'],
          ['b','#b6e3ff','#8172cf','#342157'],
        ].map(([id,a,b,c]) => <linearGradient key={id} id={key+id} x1="0" x2=".55" y1="0" y2="1">
          <stop stopColor={a}/><stop offset=".5" stopColor={b}/><stop offset="1" stopColor={c}/>
        </linearGradient>)}
      </defs>
      {motif()}
    </svg>
  )
}
