import { AppNav } from '../components/AppNav'
import { track } from '../utils/events'
import { useKnowledge } from '../utils/assistantKnowledge'
import { useEffect, useState } from 'react'
import { ArrowUpRight, ArrowRight, ArrowLeft, Search, Sparkles, Gift, Link2, Minus, Plus, Mail, MessageCircle, Phone, X, Check } from 'lucide-react'
import { FabriLogo } from '../components/FabriLogo'
import { KineticText } from '../components/KineticText'
import { StudioAssistant } from '../components/StudioAssistant'
import { InquiryModal } from '../components/InquiryModal'
import { whatsappLink } from '../data/contact'
import { articles, brand, email, pages, pathFor, titles, type Page } from './content'
import { Links, Reach } from './Reach'
import './help.css'

function ThreadArt({gift}:{gift:boolean}){
  return <svg className="hc-art" viewBox="0 0 660 420" fill="none" aria-hidden="true">
    <defs><linearGradient id="strand" x1="0%" y1="40%" x2="100%" y2="60%">{(gift?['#5b273f','#ef947b','#ffe5aa','#bd536f','#ffda89']:['#360515','#ff4850','#f7a693','#ba0926','#ff4156']).map((color,i)=><stop key={i} offset={i/4} stopColor={color}/>)}</linearGradient></defs>
    <g stroke="url(#strand)" strokeWidth=".8">{Array.from({length:80},(_,i)=>{
      const n=i/79
      return <path key={i} className="help-strand" pathLength={1} style={{'--delay':n*.28+'s'} as React.CSSProperties} opacity={.43+n*.45} d={'M-50 '+(350-n*52)+' C'+(190+n*110)+' '+(450-n*155)+' '+(152+n*50)+' '+(-120+n*325)+' '+(385+n*100)+' '+(105+n*155)+' S'+(595-n*240)+' '+(420-n*265)+' 314 '+(262-n*190)+' S650 '+(50+n*345)+' 740 '+(20+n*93)}/>
    })}</g>
  </svg>
}
export default function Help(){
  const gift=location.pathname.startsWith('/gifts/')
  const page=location.pathname.replace('/index.html','/').split('/').filter(Boolean).slice(-1)[0] as Page
  const entries=useKnowledge(gift)
  const prices=Object.entries(entries||{}).flatMap(([key,v])=>key.startsWith('gift.')&&'price' in v&&typeof v.price==='number'?[v.price]:[])
  const list=articles(page,gift,prices.length?Math.min(...prices):undefined)
  const name=brand(gift)
  const home=gift?'/gifts/':'/'
  const [search,setSearch]=useState('')
  const [category,setCategory]=useState('All')
  const [open,setOpen]=useState(location.hash.slice(1))
  const [copied,setCopied]=useState('')
  const [chat,setChat]=useState(false)
  const [inquiry,setInquiry]=useState<{service?:string,draft?:string}>()
  const labels=['All',...new Set(list.map(i=>i[1]))]
  const visible=list.filter(row=>(category==='All'||category===row[1])&&search.trim().toLowerCase().split(/\s+/).every(word=>row.slice(0,4).join(' ').toLowerCase().includes(word)))
  useEffect(()=>{
    document.title=pages[page]+' | '+name
    const sync=()=>{
      setSearch('');setCategory('All')
      const hash=location.hash.slice(1).replace(/^request-F[GS]-[A-F0-9]{16}$/,'request')
      setOpen(hash)
      if(hash) requestAnimationFrame(()=>document.getElementById(hash)?.scrollIntoView({block:'start'}))
    }
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[page,name])
  function mark(id:string){
    setOpen(id);setCopied('')
    history.replaceState(null,'',location.pathname+location.search+(id?'#'+id:''))
  }
  function start(){
    if(gift) location.assign('/gifts/#packages')
    else setInquiry({})
  }
  const source=name+' · '+pages[page]
  return <div className={'hc '+(gift?'hc-gift':'')}>
    <header className="hc-top hc-wrap">
      <a href={home} className="hc-brand"><FabriLogo className="w-8 h-8"/>The Fabri {gift&&<em>Gifts</em>}</a>
      <nav aria-label="Information">{(Object.keys(pages) as Page[]).map(p=><a key={p} aria-current={p===page?'page':undefined} href={pathFor(p,gift)}>{pages[p]}</a>)}</nav>
      <a href={home} className="hc-back"><ArrowLeft size={15}/> Back to {gift?'Gifts':'studio'}</a>
    </header>
    <main className="hc-wrap">
      <div className="hc-hero">
        <ThreadArt gift={gift}/>
        <div className="hc-switch" aria-label="Choose a brand">{[false,true].map(g=><a key={String(g)} aria-current={g===gift?'true':undefined} href={pathFor(page,g)+(list.some(i=>i[0]===open)&&articles(page,g).some(i=>i[0]===open)?'#'+open:'')}>{g?<Gift size={15}/>:<FabriLogo/>}{brand(g)}</a>)}</div>
        <h1>{titles[page][0]} <em><KineticText text={titles[page][1]} /></em></h1>
        <div className="hc-search"><Search size={21}/><input type="search" aria-label={'Search '+pages[page]} placeholder={page==='faq'?'Search questions, services, refunds…':'Search '+pages[page].toLowerCase()+'…'} value={search} onChange={e=>{setSearch(e.target.value);setCategory('All');mark('')}}/>
          {search&&<button aria-label="Clear search" onClick={()=>setSearch('')}><X size={18}/></button>}</div>
      </div>
      {page==='support'&&<>
        <div className="hc-actions">
          <a href="#request" onClick={()=>setSearch("")}><ArrowUpRight size={18}/> Send a request</a>
          <a href="#callback"><Phone size={18}/> Call me back</a>
          <a href={whatsappLink('Hi '+name+'! I need help with my '+(gift?'gift order.':'project.')+'\nFrom: '+source)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> WhatsApp</a>
          <a href={'mailto:'+email+'?subject='+encodeURIComponent(source)}><Mail size={18}/>{email}</a>
          <button onClick={()=>{track('nav_ai');setChat(true)}}><Sparkles size={18}/>Ask the assistant</button>
        </div>
        <p className="hc-note">Message us anytime. Our team responds as soon as possible. The assistant is available around the clock.</p>
        <div hidden={!!search.trim()}><Reach support gift={gift} source={source}/></div>
      </>}
      <div className="hc-grid">
        <aside><p className="hc-kicker">Browse topics</p>
          <div className="hc-categories">{labels.map(label=><button key={label} aria-pressed={category===label} onClick={()=>{setCategory(label);setSearch('');mark('')}}>{label==='All'?'All topics':label}{category===label&&<ArrowRight size={16}/>}</button>)}</div>
          <button className="hc-assist" onClick={()=>{track('nav_ai');setChat(true)}}><Sparkles size={17}/>Ask our assistant</button>
        </aside>
        <section aria-label={pages[page]}>
          <div className="hc-caption"><span>{name} / {pages[page]}</span><span aria-live="polite">{visible.length} {page==='faq'?'questions':'topics'}</span></div>
          {visible.map(([id,group,q,a,related])=>{
            const active=open===id
            const [relatedPage,section]=related?.split('#')||[]
            return <article key={id} id={id} className={active?'is-open':''}>
              <h2><button aria-expanded={active} aria-controls={'answer-'+id} onClick={()=>mark(active?'':id)}>{q}{active?<Minus/>:<Plus/>}</button></h2>
              <div id={'answer-'+id} hidden={!active}>
                <p>{a}</p>
                <div className="hc-deep">
                  {relatedPage&&<a href={pathFor(relatedPage as Page,gift)+'#'+section}>{pages[relatedPage as Page]} <ArrowUpRight size={14}/></a>}
                  <a target="_blank" rel="noopener noreferrer" href={whatsappLink('Hi '+name+'! I have a question about '+group+'.\n'+q+'\nFrom: '+source)}>WhatsApp <ArrowUpRight size={14}/></a>
                  <button onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'#'+id);setCopied(id)}catch{setCopied('manual')}}}>{copied===id?<Check size={14}/>:<Link2 size={14}/>}{copied===id?'Link copied':copied==='manual'?'Copy the address above':'Copy link'}</button>
                </div>
              </div>
            </article>
          })}
          {!visible.length&&<div className="hc-empty">No match here. <button onClick={()=>setSearch('')}>Clear search</button> or <button onClick={()=>{track('nav_ai');setChat(true)}}>ask our assistant</button>.</div>}
          <div className="hc-next"><button onClick={start}>{gift?'Choose a gift':'Make an enquiry'} <ArrowUpRight size={17}/></button><a href="#callback">Request a callback</a></div>
        </section>
      </div>
      <Reach gift={gift} source={source}/>
    </main>
    <footer className="hc-wrap"><Links gift={gift}/><p>{name} · Noida, Uttar Pradesh, Delhi NCR, India</p><a href={'mailto:'+email}>{email}</a></footer>
    {!chat && !inquiry && <AppNav page="help" onAssistant={()=>setChat(true)}/>}
    <StudioAssistant isOpen={chat} onClose={()=>setChat(false)} onSelectService={(service,draft)=>gift?start():setInquiry({service,draft})}/>
    <InquiryModal scene="cinema" isOpen={!!inquiry} initialService={inquiry?.service} initialDraft={inquiry?.draft} onClose={()=>setInquiry(undefined)}/>
  </div>
}
