import { PhoneField } from './PhoneField'
import { useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, CheckCircle2, Send, Smartphone } from 'lucide-react'
import { brand, pages, pathFor, type Page } from './content'
import { whatsappLink } from '../data/contact'
import './reach.css'

export function Links({gift=false, separate=false}:{gift?:boolean;separate?:boolean}) {
  return <div className="help-links">{(Object.keys(pages) as Page[]).map(p=><a key={p} href={pathFor(p,gift)} target={separate?'_blank':undefined} rel="noopener">{pages[p]}</a>)}</div>
}

export function Reach({gift=false, support=false, source='Home'}:{gift?:boolean;support?:boolean;source?:string}) {
  const id = useRef('')
  const [busy,setBusy] = useState(false)
  const [result,setResult] = useState('')
  const [error,setError] = useState('')
  const [method,setMethod] = useState('WhatsApp')
  const kind = support?'Support':'Callback'
  function edit(){id.current='';setError('')}
  async function submit(e: FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy) return
    const data = new FormData(e.currentTarget)
    const get=(name:string)=>String(data.get(name)||'').trim()
    const phone=get('phone')
    if(!/^\+?[\d ().-]+$/.test(phone)|| !/^\d{7,15}$/.test(phone.replace(/\D/g,''))) return setError('Check your phone number and the selected country.')
    if(support&&!get('message')) return setError('Tell us what you need help with.')
    setBusy(true); setError('')
    try {
      id.current ||= crypto.randomUUID()
      const res=await fetch(gift?'/api/gift-orders':'/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),
        body:JSON.stringify({requestId:id.current,name:kind+' request',phone,
          kind, method,
          message:['From '+source, 'Contact by '+method, get('reference')&&'Reference: '+get('reference'), get('message')].filter(Boolean).join('\n')})})
      const body=await res.json()
      if(res.status!==201||!body.success||!(gift?/^FG-[A-F0-9]{16}$/:/^FS-[A-F0-9]{16}$/).test(body.receipt)) throw Error()
      setResult(body.receipt)
    } catch {setError('We couldn’t confirm your request. Please try again or contact us on WhatsApp.')}
    finally {setBusy(false)}
  }
  return <section id={support?'request':'callback'} className={'reach '+(gift?'is-gift':'')}>
    <div><span className="reach-tag">{support?<Send size={15}/>:<Smartphone size={16}/>} {brand(gift)} / {support?'Support':'Quick contact'}</span>
      <h2>{support?'Send a request':'Still have questions?'}</h2>
      <p>{support?'Tell us what happened. Leave out passwords and payment details.':'Leave your number and let us reach out to you.'}</p>
    </div>
    {result?<div role="status"><CheckCircle2/><strong>Thanks! We’ll reach out as soon as possible.</strong><p>Reference {result}</p></div>:
    <form onSubmit={submit} onChange={edit}>
      <fieldset disabled={busy}>
        {support&&<><label>What do you need help with?<textarea name="message" rows={3} required maxLength={1100}/></label>
          <label>{gift?'Order':'Project'} reference (optional)<input name="reference" maxLength={80}/></label></>}
        <PhoneField onEdit={edit}/>
        <fieldset className="reach-options"><legend>How should we contact you?</legend>
          {['WhatsApp','Phone call','Either'].map(m=><label key={m}><input name="method" type="radio" value={m} checked={method===m} onChange={()=>setMethod(m)}/>{m}</label>)}
        </fieldset>
        <button type="submit">{busy?'Sending…':support?'Send request':'Contact me'} <ArrowUpRight size={17}/></button>
      </fieldset>
      {error&&<p role="alert">{error} <a href={whatsappLink('I need help with my '+kind+' request.')} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>}
      <small>We’ll use these details to respond. <a href={pathFor('privacy',gift)} target="_blank" rel="noopener">Privacy</a> · <a href={pathFor('terms',gift)} target="_blank" rel="noopener">Terms</a></small>
    </form>}
  </section>
}
