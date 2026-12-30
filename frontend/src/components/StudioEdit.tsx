import { track } from '../utils/events'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ArrowUpRight, Play } from 'lucide-react'
import { useStudioMotion } from '../utils/motion'
import { KineticText } from './KineticText'
import './StudioEdit.css'

const films = ['first-pour','after-the-rain','daybreak-ride','glaze-study','field-notes','a-little-joy']
const filmTitle = (slug:string) => slug.split('-').map(word=>word==='the'?word:word[0].toUpperCase()+word.slice(1)).join(' ')
const goals = [
  {
    label:'Enquiries', lead:'I want more', emphasis:'enquiries.',
    detail:'I want visitors to see what I offer, check my prices and ask for a quote without having to hunt for my number.',
  },
  {
    label:'Trust', lead:'I want to earn', emphasis:'their trust.',
    detail:'My best work is buried in social posts. I want customers to see my projects, read real reviews and feel confident choosing me.',
  },
  {
    label:'Bookings', lead:'I want easier', emphasis:'bookings.',
    detail:'Most of my customers use their phones. I want them to check available times and book a slot without a long WhatsApp exchange.',
  },
]
const ease = [.16,1,.3,1] as const

export function StudioEdit({enquire}:{enquire:(service:string,draft:string)=>void}) {
  const [plan,choose] = useState(0)
  const [index,select] = useState(0)
  const [playing,play] = useState(false)
  const reduced = useStudioMotion()
  const path = '/assets/portfolio/'+films[index]+'/'
  const title = filmTitle(films[index])
  const goal = goals[plan]
  const enter = reduced ? false : {opacity:0,y:22}
  const transition = {duration:reduced?0:.58,ease}
  return <motion.section className="studio-edit" aria-label="Small business websites and film studies"
    initial={enter} whileInView={{opacity:1,y:0}} transition={transition} viewport={{once:true,amount:'some'}}>
    <a className="edit-jump" href="#studio-ideas" aria-label="Explore website ideas and film studies">
      <ArrowDown size={19} strokeWidth={1.7} aria-hidden="true" />
    </a>
    <div className="edit-plan" id="studio-ideas" tabIndex={-1}>
      <small>Websites for small businesses</small>
      <div className="edit-choices" role="group" aria-label="What do you want from your website?">
        {goals.map(({label},i)=>
          <button key={label} aria-pressed={plan===i} onClick={()=>{choose(i);track('plan_selected',label.toLowerCase())}}>
            {label}
            {plan===i && <motion.span aria-hidden="true" layoutId="plan-line" transition={transition}/>}
          </button>)}
      </div>
      <div className="edit-copy" aria-live="polite" aria-atomic="true">
        <motion.div key={plan} initial="start" animate="show">
          <h2>
            {[goal.lead,goal.emphasis].map((line,i)=><span key={line}>
              <motion.span variants={{start:{y:reduced?0:'105%'},show:{y:0}}} transition={{...transition,delay:reduced?0:i*.07}}>
                {i===1?<em><KineticText text={line} /></em>:line}
              </motion.span>{' '}
            </span>)}
          </h2>
          <motion.p variants={{start:{opacity:reduced?1:0,y:reduced?0:10},show:{opacity:1,y:0}}}
            transition={{...transition,delay:reduced?0:.13}}>{goal.detail}</motion.p>
        </motion.div>
      </div>
      <button className="edit-link" onClick={()=>enquire('Websites & Web Apps',goal.lead+' '+goal.emphasis+' '+goal.detail+'\nMy business: ')}>Discuss my website <ArrowUpRight/></button>
    </div>
    <div className="edit-film">
      <div className="edit-film-head">
        <small>AI video · Concept studies</small>
        <span aria-hidden="true">{String(index+1).padStart(2,'0')} / {String(films.length).padStart(2,'0')}</span>
      </div>
      <div className="edit-screen">
        {playing ? <video onPlay={()=>track('film_play')} controls autoPlay muted playsInline poster={path+'frame-a.webp'} src={path+'film.mp4'} onEnded={()=>play(false)}/> :
          <button onClick={()=>play(true)} aria-label={'Play '+title}>
            <AnimatePresence initial={false}>
              <motion.img loading="lazy" decoding="async" key={index} alt="" src={path+'frame-a.webp'}
                initial={reduced?false:{clipPath:'inset(0 100% 0 0)',scale:1.09}}
                animate={{clipPath:'inset(0 0% 0 0)',scale:1}}
                exit={{opacity:0}} transition={transition}/>
            </AnimatePresence>
            <motion.span className="edit-caption" key={title} initial={enter} animate={{opacity:1,y:0}} transition={transition}>{title}</motion.span>
            <span className="edit-play"><Play size={22} fill="currentColor"/></span>
          </button>}
      </div>
      <div className="edit-strip" role="group" aria-label="Choose a film">
        {films.map((film,i)=><button key={film} aria-label={filmTitle(film)} aria-pressed={index===i} onClick={()=>{play(false);select(i)}}>
          <img loading="lazy" alt="" src={'/assets/portfolio/'+film+'/frame-a.webp'}/>
          {index===i && <motion.span aria-hidden="true" layoutId="film-line" transition={transition}/>}
        </button>)}
      </div>
      <button className="edit-link" onClick={()=>enquire('AI Videos','I’d like a video inspired by '+title+'.')}>Discuss my film <ArrowUpRight/></button>
    </div>
  </motion.section>
}
