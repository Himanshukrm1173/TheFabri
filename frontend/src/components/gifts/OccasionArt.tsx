import { useId } from 'react'
import type { Occasion } from './catalogue'

// Fine-jewelry / editorial atelier SVG emblems matching The Fabri obsidian, crimson, and champagne-gold palette.
export function OccasionArt({ id }: { id: Occasion['id'] }) {
  const uid = useId().replace(/:/g, '') + '-' + id
  const f = (part: string) => `url(#${uid}-${part})`

  return (
    <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden>
      <defs>
        <linearGradient id={uid + '-gold'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FAF0D7"/>
          <stop offset=".35" stopColor="#DFBC74"/>
          <stop offset=".75" stopColor="#A67E36"/>
          <stop offset="1" stopColor="#5D4217"/>
        </linearGradient>
        <linearGradient id={uid + '-crimson'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#D93848"/>
          <stop offset=".45" stopColor="#85152C"/>
          <stop offset="1" stopColor="#320611"/>
        </linearGradient>
        <linearGradient id={uid + '-ivory'} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FAF5EB"/>
          <stop offset="1" stopColor="#CFC2AE"/>
        </linearGradient>
        <radialGradient id={uid + '-halo'} cx="50%" cy="45%" r="50%">
          <stop stopColor="#FFF5D9" stopOpacity=".85"/>
          <stop offset=".45" stopColor="#D4AF6A" stopOpacity=".28"/>
          <stop offset="1" stopColor="#D4AF6A" stopOpacity="0"/>
        </radialGradient>
      </defs>

      {id === 'birthday' && <>
        <circle cx="40" cy="40" r="30" fill={f('halo')} opacity=".55"/>
        <path d="M18 42H62V58Q62 66 40 66Q18 66 18 58Z" fill={f('crimson')}/>
        <ellipse cx="40" cy="42" rx="22" ry="7.2" fill={f('ivory')}/>
        <path d="M18 42Q23 50 30 45T42 46T54 45T62 42V38Q54 42 42 41T18 38Z" fill={f('ivory')} opacity=".9"/>
        <rect x="37.5" y="22" width="5" height="17" rx="2.5" fill={f('gold')}/>
        <path d="M40 10C43.5 14.5 43.5 19.5 40 21C36.5 19.5 36.5 14.5 40 10Z" fill="#FFF4D1"/>
        <path d="M40 12.5C41.8 15 41.8 18 40 19.2C38.2 18 38.2 15 40 12.5Z" fill="#D4AF6A"/>
        <path d="M22 25L23.2 28L26.2 29.2L23.2 30.4L22 33.4L20.8 30.4L17.8 29.2L20.8 28Z" fill="#F2DBA8"/>
        <path d="M58 24L59 26.4L61.4 27.4L59 28.4L58 30.8L57 28.4L54.6 27.4L57 26.4Z" fill="#F2DBA8"/>
      </>}

      {id === 'proposal' && <>
        <circle cx="40" cy="44" r="24" fill={f('halo')} opacity=".5"/>
        <circle cx="40" cy="48" r="18" fill="none" stroke={f('gold')} strokeWidth="5.2"/>
        <circle cx="40" cy="48" r="15.5" fill="none" stroke="#FFF4D6" strokeWidth=".9" opacity=".55"/>
        <path d="M40 13L53 23L40 34L27 23Z" fill={f('ivory')}/>
        <path d="M27 23H53L40 34Z" fill="#E3CE9E" opacity=".75"/>
        <path d="M33 23L40 13L47 23Z" fill="#FFFFFF" opacity=".65"/>
        <path d="M40 13L47 23L40 34Z" fill={f('crimson')} opacity=".22"/>
        <path d="M19 20L20.2 23.2L23.4 24.4L20.2 25.6L19 28.8L17.8 25.6L14.6 24.4L17.8 23.2Z" fill="#FAF0D7"/>
        <path d="M60 22L61 24.5L63.5 25.5L61 26.5L60 29L59 26.5L56.5 25.5L59 24.5Z" fill="#D4AF6A"/>
      </>}

      {id === 'anniversary' && <>
        <circle cx="40" cy="41" r="26" fill={f('halo')} opacity=".5"/>
        <circle cx="32" cy="42" r="15" fill="none" stroke={f('gold')} strokeWidth="4.6"/>
        <circle cx="48" cy="42" r="15" fill="none" stroke={f('crimson')} strokeWidth="4.6"/>
        <path d="M32 27A15 15 0 0 1 44 33" fill="none" stroke="#FFF4D6" strokeWidth="1.2" opacity=".75"/>
        <path d="M40 14L41.8 18.8L46.6 20.6L41.8 22.4L40 27.2L38.2 22.4L33.4 20.6L38.2 18.8Z" fill="#FAF0D7"/>
      </>}

      {id === 'new-year' && <>
        <circle cx="40" cy="39" r="28" fill={f('halo')} opacity=".6"/>
        {[0, 30, 60, 90, 120, 150].map(angle => (
          <line key={angle} x1="40" y1="15" x2="40" y2="63"
            stroke={f('gold')} strokeWidth="1.4" strokeLinecap="round"
            transform={`rotate(${angle} 40 39)`} opacity=".82"/>
        ))}
        <circle cx="40" cy="39" r="6" fill={f('ivory')}/>
        <path d="M40 22L42.5 36.5L57 39L42.5 41.5L40 56L37.5 41.5L23 39L37.5 36.5Z" fill={f('crimson')}/>
        <circle cx="40" cy="39" r="2.6" fill="#FAF0D7"/>
      </>}

      {id === 'friendship' && <>
        <circle cx="40" cy="40" r="26" fill={f('halo')} opacity=".48"/>
        <path d="M22 46C18 39 20 29 28 26C35 23 43 28 45 36" fill="none" stroke={f('gold')} strokeWidth="4.6" strokeLinecap="round"/>
        <path d="M58 34C62 41 60 51 52 54C45 57 37 52 35 44" fill="none" stroke={f('crimson')} strokeWidth="4.6" strokeLinecap="round"/>
        <circle cx="29" cy="42" r="11" fill="none" stroke={f('ivory')} strokeWidth="2.2" opacity=".88"/>
        <circle cx="51" cy="38" r="11" fill="none" stroke={f('gold')} strokeWidth="2.2" opacity=".9"/>
        <path d="M40 16L41.2 19.2L44.4 20.4L41.2 21.6L40 24.8L38.8 21.6L35.6 20.4L38.8 19.2Z" fill="#FAF0D7"/>
      </>}

      {id === 'farewell' && <>
        <circle cx="40" cy="40" r="25" fill={f('halo')} opacity=".45"/>
        <path d="M13 33L40 20L67 33L40 46Z" fill={f('crimson')}/>
        <path d="M13 33L40 20L67 33L40 46Z" fill="none" stroke={f('gold')} strokeWidth="1.2" opacity=".7"/>
        <path d="M24 39V51Q40 60 56 51V39L40 47Z" fill="#2A0710"/>
        <path d="M58 37V57" stroke={f('gold')} strokeWidth="2.2" strokeLinecap="round"/>
        <path d="M55 57L58 53L61 57L59.5 64H56.5Z" fill={f('gold')}/>
      </>}

      {id === 'festival' && <>
        <circle cx="40" cy="42" r="27" fill={f('halo')} opacity=".58"/>
        <path d="M16 47H64C60 59 50 65 40 65C30 65 20 59 16 47Z" fill={f('crimson')}/>
        <ellipse cx="40" cy="47" rx="24" ry="5.2" fill={f('gold')}/>
        <ellipse cx="40" cy="47" rx="18" ry="2.8" fill="#420915"/>
        <path d="M40 16C48 25 48 39 40 45C32 39 32 25 40 16Z" fill={f('gold')}/>
        <path d="M40 22C44 28 44 37 40 42C36 37 36 28 40 22Z" fill="#FFF7DF"/>
      </>}

      {id === 'just-because' && <>
        <circle cx="40" cy="40" r="28" fill={f('halo')} opacity=".62"/>
        <path d="M40 14L44.8 35.2L66 40L44.8 44.8L40 66L35.2 44.8L14 40L35.2 35.2Z" fill={f('gold')}/>
        <path d="M40 22L42.8 37.2L58 40L42.8 42.8L40 58L37.2 42.8L22 40L37.2 37.2Z" fill={f('ivory')}/>
        <circle cx="40" cy="40" r="4.5" fill={f('crimson')}/>
        <circle cx="21" cy="21" r="2" fill="#FAF0D7"/>
        <circle cx="59" cy="58" r="2.4" fill="#D4AF6A"/>
      </>}
    </svg>
  )
}
