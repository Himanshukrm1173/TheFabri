import { analyticsVisitor } from '../utils/analytics'
import { requestUuid } from '../utils/requestUuid'
import { useStudioMotion } from '../utils/motion'
import { CardOrnaments, moveRim } from '../components/CardDecor'
import { ClipReveal, RollingText } from '../components/LandoMotion'
import { KineticText } from '../components/KineticText'
import { LusionHoverSweep, MagneticPull } from '../components/NoomoMotion'
import { track } from '../utils/events'
import { History } from './History'
import { PhoneField } from './PhoneField'
import { useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, CheckCircle2, Send, Smartphone } from 'lucide-react'
import { brand, pages, pathFor, type Page } from './content'
import { whatsappLink } from '../data/contact'
import './reach.css'

export function Links({gift=false}:{gift?:boolean}) {
  return <div className="help-links">{(Object.keys(pages) as Page[]).map(p=><a key={p} href={pathFor(p,gift)}>{pages[p]}</a>)}
    <button type="button" className="fa-settings" onClick={()=>window.dispatchEvent(new Event('fabri:privacy'))}>Analytics choices</button>
  </div>
}

export function Reach({compact=false, gift=false, support=false, source='Home'}:{compact?:boolean;gift?:boolean;support?:boolean;source?:string}) {
  const uid = useId()
  const sectionRef = useRef<HTMLElement>(null)
  const reduced = !!useStudioMotion()
  const id = useRef('')
  const [busy,setBusy] = useState(false)
  const [result,setResult] = useState('')
  const [error,setError] = useState('')
  const [method,setMethod] = useState('WhatsApp')
  const [question,ask]=useState(false)
  const [hovered, setHovered] = useState(false)
  const ref=location.hash.startsWith('#request-')?location.hash.slice('#request-'.length):''
  const kind = support?'Support':question?'Enquiry':'Callback'
  function edit(){id.current='';setError('')}
  async function submit(e: FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy) return
    const data = new FormData(e.currentTarget)
    const get=(name:string)=>String(data.get(name)||'').trim()
    const phone=get('phone')
    if(!/^\+?[\d ().-]+$/.test(phone)|| !/^\d{7,15}$/.test(phone.replace(/\D/g,''))) return setError('Check your phone number and the selected country.')
    if((support||question)&&!get('message')) return setError('Tell us what you need help with.')
    setBusy(true); setError('')
    try {
      id.current ||= requestUuid()
      const res=await fetch(gift?'/api/gift-orders':'/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),
        body:JSON.stringify({requestId:id.current,analyticsVisitor:analyticsVisitor(),name:kind+' request',phone,
          kind, method,
          message:['From '+source, 'Contact by '+method, get('reference')&&'Reference: '+get('reference'), get('message')].filter(Boolean).join('\n')})})
      const body=await res.json()
      if(res.status!==201||!body.success||!(gift?/^FG-[A-F0-9]{16}$/:/^FS-[A-F0-9]{16}$/).test(body.receipt)) throw Error()
      track(support?'support_saved':question?'question_saved':'callback_saved')
      setResult(body.receipt)
    } catch {setError('We couldn’t confirm your request. Please try again or contact us on WhatsApp.')}
    finally {setBusy(false)}
  }
  return <motion.section
    ref={sectionRef}
    id={support?'request':'callback'}
    initial={reduced ? false : { clipPath: 'inset(6% 2% round 28px)', y: 24 }}
    whileInView={{ clipPath: compact ? 'inset(-12px -12px round 0px)' : 'inset(-2% -2% round 24px)', y: 0 }}
    viewport={{ once: true, amount: 0.08 }}
    transition={{ duration: reduced ? 0 : 0.84, ease: [0.16, 1, 0.3, 1] }}
    onPointerEnter={e => !compact && e.pointerType === 'mouse' && setHovered(!reduced)}
    onPointerLeave={() => setHovered(false)}
    onPointerMove={e => {
      if (compact || reduced || e.pointerType !== 'mouse' || !sectionRef.current) return
      const rect = sectionRef.current.getBoundingClientRect()
      const px = e.clientX - rect.left
      const py = e.clientY - rect.top
      sectionRef.current.style.setProperty('--rx', `${px}px`)
      sectionRef.current.style.setProperty('--ry', `${py}px`)
      moveRim(sectionRef.current, px, py)
    }}
    className={'reach '+(compact?'is-compact ':'')+(gift?'is-gift ':'')+(hovered?'is-hovered':'')}
  >
    {!compact && <CardOrnaments isDarkMode={true} isHovered={hovered} accent={gift ? 'gold' : 'crimson'} trackPointer={!reduced} />}
    {!compact && !reduced && <div className="reach-aurora" aria-hidden="true"><span /><span /></div>}

    <div className="reach-lead">
      <span className="reach-tag">
        <span className="reach-beacon" aria-hidden="true" />
        {!compact && (support?<Send size={15}/>:<Smartphone size={16}/>)}
        {brand(gift)} / {support?'Support':'Quick contact'}
      </span>
      <ClipReveal>
        <h2>{support ? <>Send a <em><KineticText text="request" /></em></> : <>Still have <em><KineticText text="questions?" /></em></>}</h2>
      </ClipReveal>
      <p>{support?'Tell us what happened. Leave out passwords and payment details.':'Leave your number and let us reach out to you.'}</p>
      {!support && <div className="reach-meta">
        <MagneticPull strength={0.18}>
          <button className="reach-mode-btn px-5" type="button" aria-pressed={question} onClick={()=>{ask(!question);edit();setResult('')}} disabled={busy}>
            <RollingText text={question?'Request a callback':'Just an enquiry'} />
          </button>
        </MagneticPull>
        <History gift={gift}/>
      </div>}
    </div>

    <div className="reach-pod">
      {result?(
        <motion.div
          role="status"
          className="reach-done"
          initial={reduced ? false : { opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="reach-done-icon" aria-hidden="true"><CheckCircle2 size={28} /></span>
          <strong>Thanks! We’ll reach out as soon as possible.</strong>
          <p>Reference {result}</p>
          <History gift={gift} receipt={result}/>
        </motion.div>
      ):(
        <form onSubmit={submit} onChange={edit}>
          <fieldset disabled={busy}>
            <AnimatePresence initial={false}>
              {question&&(
                <motion.label
                  key="question-box"
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduced ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  Your question<textarea name="message" required rows={3} maxLength={1100}/>
                </motion.label>
              )}
            </AnimatePresence>
            {support&&<><label>What do you need help with?<textarea name="message" rows={3} required maxLength={1100}/></label>
              <label>{gift?'Order':'Project'} reference (optional)<input name="reference" key={ref} defaultValue={(gift?/^FG-[A-F0-9]{16}$/:/^FS-[A-F0-9]{16}$/).test(ref)?ref:''} maxLength={80}/></label></>}
            <PhoneField onEdit={edit}/>
            <fieldset className="reach-options"><legend>How should we contact you?</legend>
              <div className="reach-pills">
                {['WhatsApp','Phone call','Either'].map(m=>{
                  const active = method===m
                  return <label key={m} className={'reach-pill '+(active?'is-active':'')}>
                    <input className="reach-radio" name="method" type="radio" value={m} checked={active} onChange={()=>setMethod(m)}/>
                    {!reduced && active && (
                      <motion.span layoutId={`reach-method-${uid}`} aria-hidden="true" className="reach-pill-bg" transition={{ duration: 0.38, ease: [0.87, 0, 0.13, 1] }} />
                    )}
                    <span className="relative z-10">{m}</span>
                  </label>
                })}
              </div>
            </fieldset>
            <MagneticPull strength={0.18} className="w-full">
              <LusionHoverSweep className="w-full" glowColor={gift ? 'rgba(212, 175, 106, 0.32)' : 'rgba(217, 38, 56, 0.28)'}>
                <button type="submit" className="reach-submit group w-full">
                  <RollingText text={busy?'Sending…':support?'Send request':question?'Send enquiry':'Contact me'} />
                  <ArrowUpRight size={17} className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </LusionHoverSweep>
            </MagneticPull>
          </fieldset>
          {error&&<p role="alert">{error} <a href={whatsappLink('Hi '+brand(gift)+'! I need help with my '+kind+' request from '+source+'.')} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>}
          <small>We’ll use these details to respond. <a href={pathFor('privacy',gift)} target="_blank" rel="noopener">Privacy</a></small>
        </form>
      )}
    </div>
  </motion.section>
}
