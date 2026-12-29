import { AppNav } from '../AppNav'
import { InstallApp } from '../InstallApp'
import { track } from '../../utils/events'
import { useStudioMotion } from '../../utils/motion'
import { Links, Reach } from '../../help/Reach'
import { useKnowledge } from '../../utils/assistantKnowledge'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpLeft, Check, Clock3, Globe, Images, MessageCircle, Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion'
import { FabriLogo } from '../FabriLogo'
import { KineticText } from '../KineticText'
import { ClipReveal, RollingText } from '../LandoMotion'
import { LusionHoverSweep, MagneticPull } from '../NoomoMotion'
import { giftsAvailability, instagramUrl, linkedInUrl, whatsappLink } from '../../data/contact'
import { occasions, media, websites, prices, type GiftPackage, type Occasion } from './catalogue'
import GiftPreview from './GiftPreview'
import GiftOrder from './GiftOrder'
import { OccasionButton } from './OccasionButton'
import { playCardSound, preloadCardSound } from '../../utils/audio'
import './gifts.css'
import './page.css'
import './journey.css'
import { useGiftJourney } from './useGiftJourney'

function GiftCard({ item, price, choose }: { item: GiftPackage; price: number; choose: () => void }) {
  const reduced = useStudioMotion()
  return (
    <motion.article
      className={'fg-card fg-card-' + item.id}
      initial={reduced ? false : { y: 16 }}
      animate={{ y: 0 }}
      whileHover={reduced ? undefined : { y: -5 }}
      transition={{ duration: reduced ? 0 : .38, ease: [.16, 1, .3, 1] }}
    >
      <svg className="fg-card-threads" viewBox="0 0 360 160" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({length:22},(_,i)=><path key={i} d={`M-10 ${48+i*3} C125 ${-90+i*8} 211 ${212-i*3} 370 ${48-i*4}`}/>)}
      </svg>
      <div className="fg-card-head">
        <div className="fg-card-mark" aria-hidden="true"><item.icon size={22} strokeWidth={1.6}/></div>
        <span><Clock3 size={14} /> {item.time}</span>
      </div>
      <h4>{item.name}</h4>
      <p className="fg-price">{item.id === 'custom-site' && <small>From </small>}<span>₹</span>{price.toLocaleString('en-IN')}</p>
      <ul>{item.details.map(detail => <li key={detail}><Check size={16} /> {detail}</li>)}</ul>
      <LusionHoverSweep className="mt-auto w-full">
        <button className="fg-button" type="button" onClick={event => { event.currentTarget.focus({ preventScroll: true }); choose() }} aria-label={'Choose ' + item.name}>
          <RollingText text="Choose gift" /> <ArrowRight size={17} />
        </button>
      </LusionHoverSweep>
    </motion.article>
  )
}

// Two overlapping fans of thread carry the selected colour through the scroll.
function RibbonField(){
  return <div className="fg-threads" aria-hidden="true">
    {[0,1].map(side=><svg key={side} viewBox="0 0 1200 800" fill="none">
    <defs>
      <linearGradient id={`fg-filament-${side}`}>
        <stop stopColor="var(--fg-shade)" stopOpacity="0"/>
        <stop offset=".32" stopColor="#d84147"/>
        <stop offset=".54" stopColor="var(--fg-tint)"/>
        <stop offset=".72" stopColor="#ff6861"/>
        <stop offset="1" stopColor="var(--fg-shade)" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <g stroke={`url(#fg-filament-${side})`} transform={side?'rotate(180 600 400)':undefined}>
      {Array.from({length:48},(_,i)=>{
        const t=i/47
        return <path key={i} strokeWidth={i%13===0?1.15:.58} opacity={.12+.42*t*t}
          d={`M0 ${560-360*t} C380 ${990-180*t} 490 ${114+540*t} 740 ${230+180*t} S1050 ${380-290*t} 1200 ${110+200*t}`}/>
      })}
    </g></svg>)}
  </div>
}

function GiftGuide() {
  const reduced = !!useStudioMotion()
  const steps = [
    { num: '01', title: 'Tell us about them', body: 'Choose a gift and send your idea by form or WhatsApp. We’ll confirm the details and arrange the advance with you.' },
    { num: '02', title: 'See it first', body: 'We’ll send a watermarked image or video, or a temporary website link. If you’re unhappy with the preview, we’ll refund your advance in full.' },
    { num: '03', title: 'Make their day', body: 'Once you approve the preview, pay the balance and we’ll send the finished gift without a watermark or the final website link.' },
  ]
  return (
    <section className="fg-guide" id="how-it-works" aria-labelledby="fg-guide-title">
      <div className="fg-wrap">
        <div className="fg-finale">
          <div className="fg-stop fg-finish" aria-hidden="true" />
          <h2 id="fg-guide-title">How it <em><KineticText text="works" /></em></h2>
        </div>
        <ol>
          {steps.map((step, idx) => (
            <motion.li
              key={step.num}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: .15 }}
              transition={{ duration: .58, delay: idx * .1, ease: [.16, 1, .3, 1] }}
            >
              <span>{step.num}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </motion.li>
          ))}
        </ol>
        <p className="mb-4">{giftsAvailability}</p>
        <MagneticPull strength={0.2}>
          <LusionHoverSweep>
            <a
              className="fg-chat"
              target="_blank"
              rel="noopener noreferrer"
              href={whatsappLink('Hi The Fabri Gifts! Can you help me choose a personalised gift?')}
            >
              <MessageCircle size={18} />
              <span>WhatsApp</span>
            </a>
          </LusionHoverSweep>
        </MagneticPull>
      </div>
    </section>
  )
}

import { AssistantLauncher } from '../AssistantLauncher'
import { StudioAssistant } from '../DeferredAssistant'
export default function GiftsPage() {
  const [chat,setChat] = useState(false)
  const reduced = !!useStudioMotion()
  const journey = useGiftJourney(reduced)
  const [unboxing, setUnboxing] = useState(0)
  const [occasion, setOccasion] = useState<Occasion>(() =>
    occasions.find(o => o.id === new URLSearchParams(location.search).get('occasion')) ?? occasions[0])
  const [sound, setSound] = useState(() => {
    try { return localStorage.getItem('fabri-gifts-muted') !== 'true' }
    catch { return true }
  })
  useEffect(() => {
    if (sound) void preloadCardSound()
  }, [sound])
  function toggleSound() {
    if (!sound) playCardSound()
    setSound(!sound)
    try { localStorage.setItem('fabri-gifts-muted', String(sound)) }
    catch { /* Private browsing can disallow storage. */ }
  }
  const showProposal = useRef(false)
  const [order, setOrder] = useState<GiftPackage & {price:number}>()
  const { scrollYProgress } = useScroll()
  const navScaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })
  const entries = useKnowledge()
  const priceFor = (id: GiftPackage['id']) => entries?.[`gift.${id}`]?.price ?? prices[id]
  function currentPackage(item: GiftPackage) {
    const entry = entries?.[`gift.${item.id}`]
    return entry ? {...item, name:entry.name, details:entry.details, time:entry.time} : item
  }
  const formats = [
    { id:'images-videos', title:'Images & videos', icon:Images, items:media },
    { id:'websites', title:'Websites', icon:Globe,
      items:websites.filter(p => p.id !== 'proposal-site' || occasion.id === 'proposal') },
  ]

  function select(next: Occasion) {
    track('occasion_selected', next.id)
    setUnboxing(n => n + 1)
    setOccasion(next)
    const url = new URL(location.href)
    url.searchParams.set('occasion', next.id)
    history.replaceState(null, '', url)
  }

  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <div
      className="fg-page"
      id="top"
      onClickCapture={event => {
        const control = (event.target as Element).closest('button, a')
        if (sound && control && !control.classList.contains('fg-sound')) playCardSound()
      }}
      style={{ '--fg-shade': occasion.shade, '--fg-tint': occasion.tint } as CSSProperties}
    >
      <div className="fg-night">
        <header className="fg-nav-wrap">
          {!reduced && (
            <motion.div
              aria-hidden="true"
              className="fg-nav-progress"
              style={{ scaleX: navScaleX }}
            />
          )}
          <div className="fg-nav fg-wrap">
          <a className="fg-logo" href="/" aria-label="The Fabri Gifts – back to The Fabri home"><FabriLogo />The Fabri <em>Gifts</em></a>
          <nav aria-label="Gifts">
            <a href="#occasions"><RollingText text="Occasions" /></a>
            <a href="#packages"><RollingText text="Gift options" /></a>
            <a href="#how-it-works"><RollingText text="How it works" /></a>
          </nav>
          <div className="fg-tools"><a className="fg-help inline-flex items-center min-h-11 px-2" href="/gifts/support/">Help</a>
            <button
              type="button"
              className="fg-sound"
              onClick={toggleSound}
              aria-label="Gift sounds"
              title={sound ? 'Mute sounds' : 'Enable sounds'}
              aria-pressed={sound}
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <MagneticPull strength={0.18}>
              <a className="fg-back" href="/" aria-label="Back to studio"><ArrowUpLeft size={15} /> Back to studio</a>
            </MagneticPull>
          </div>
          </div>
        </header>

        <main ref={journey.ref} className={reduced ? "fg-journey fg-static" : "fg-journey"}>
          <div className="fg-hero fg-wrap">
            <div className="fg-intro">
              <ClipReveal>
                <h1>
                  Some Gifts<br />Are Made.
                  <br />
                  {reduced ? <em>Some Are Felt.</em> : <em><KineticText text="Some Are Felt." /></em>}
                </h1>
              </ClipReveal>
              <p>Surprise someone you love with a custom-crafted portrait, a heartfelt cinema reel, or a website designed exclusively for them.</p>
              <div className="fg-actions">
                <MagneticPull strength={0.22}>
                  <LusionHoverSweep>
                    <a className="fg-button" href="#occasions">
                      <RollingText text="Create a Surprise" /> <ArrowDown size={17} />
                    </a>
                  </LusionHoverSweep>
                </MagneticPull>
                <span>From <strong>₹{priceFor('image')}</strong></span>
              </div>
            </div>
            <div className="fg-stop fg-launch" aria-hidden="true" />
          </div>
          <div className="fg-traveller">
            <RibbonField />
            <GiftPreview reveal={journey.reveal} reduced={reduced} occasion={occasion} revision={unboxing} />
          </div>

          <section id="occasions" className="fg-picker fg-wrap" aria-labelledby="fg-occasion-heading">
            <div className="fg-stop fg-landing" aria-hidden="true" />
            <div className="fg-selection">
              <h2 id="fg-occasion-heading">What’s the <em><KineticText text="occasion?" /></em></h2>
              <div className="fg-options">
                {occasions.map(o => (
                  <OccasionButton
                    key={o.id}
                    item={o}
                    reduced={reduced}
                    selected={o.id === occasion.id}
                    select={() => select(o)}
                  />
                ))}
              </div>
              <div className="fg-selection-footer">
                <span aria-live="polite">{String(occasions.indexOf(occasion)+1).padStart(2,'0')} / {String(occasions.length).padStart(2,'0')}　{occasion.short}</span>
                <a href="#packages" className="fg-button"><RollingText text="Gift options" /><ArrowDown size={16}/></a>
              </div>
            </div>
          </section>

          <section id="packages" className="fg-catalogue" aria-labelledby="fg-gift-heading">
            <div className="fg-wrap">
              <div className="fg-catalogue-head">
                <div className="fg-stop fg-mini" aria-hidden="true" />
                <div aria-live="polite" aria-atomic="true">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={occasion.id}
                      initial={reduced ? false : { clipPath: 'inset(0% 0% 100% 0%)', y: 18 }}
                      animate={{ clipPath: 'inset(-8% -2% -12% -2%)', y: 0 }}
                      exit={reduced ? undefined : { clipPath: 'inset(100% 0% 0% 0%)', y: -12 }}
                      transition={{ duration: reduced ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <h2 id="fg-gift-heading">{occasion.name} <em><KineticText text="gifts" /></em></h2>
                      <p>{occasion.idea}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
              {formats.map(({id, title, icon:Icon, items}) => (
                <section key={id} id={id} className="fg-package-group" aria-labelledby={id+'-title'}>
                  <h3 id={id+'-title'}><Icon size={21} aria-hidden="true"/>{title}</h3>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={occasion.id}
                      ref={node => {
                        if (!node || !showProposal.current || id !== 'websites') return
                        const card = node.querySelector<HTMLElement>('.fg-card-proposal-site')
                        if (!card) return
                        showProposal.current = false
                        card.scrollIntoView({block:'center', behavior:reduced?'instant':'smooth'})
                        card.querySelector('button')?.focus({preventScroll:true})
                      }}
                      initial={reduced ? false : { clipPath: 'inset(0% 0% 8% 0%)', opacity: 0.92, y: 12 }}
                      whileInView={{ clipPath: 'inset(-2% -2% -4% -2%)', opacity: 1, y: 0 }}
                      viewport={{ once:true, margin:'80px 0px' }}
                      exit={reduced ? undefined : { opacity: 0, y: -10, transition: { duration: 0.18, ease: [0.87, 0, 0.13, 1] } }}
                      transition={{ duration: reduced ? 0 : 0.48, ease: [0.16, 1, 0.3, 1] }}
                      className="fg-cards"
                      data-count={items.length}
                    >
                      {items.map(currentPackage).map(item => (
                        <GiftCard key={item.id} item={item} price={priceFor(item.id)} choose={() => {
                          track('gift_selected', item.id)
                          setOrder({...item,price:priceFor(item.id)})
                        }} />
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </section>
              ))}
              <p className="fg-note">Hosting and a shareable link are included. Custom domains cost extra. Ask us for a quote.</p>
              {occasion.id !== 'proposal' && (
                <button
                  className="fg-link"
                  type="button"
                  onClick={() => {
                    showProposal.current = true
                    select(occasions.find(o => o.id === 'proposal')!)
                  }}
                >
                  Looking for a romantic proposal website? See the ₹{priceFor('proposal-site')} option <ArrowRight size={15} />
                </button>
              )}
              <div className="fg-package-info">
                <p>Delivery time starts when we receive your advance and all the photos and details we need.</p>
              </div>
            </div>
          </section>


          <GiftGuide />
          <div className="help-home"><Reach gift source="Gift options"/><div className="text-center pt-6"><button className="inline-flex items-center justify-center min-h-[44px] px-4" onClick={()=>{track('nav_ai');setChat(true)}}>Ask our assistant ↗</button></div></div>
        </main>
      </div>

      <footer className="fg-foot fg-wrap">
        <a href="/" aria-label="The Fabri studio"><FabriLogo /> The Fabri</a>
        <a href={linkedInUrl} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href="#top">Back to top <ArrowUp size={15} /></a>
        <InstallApp/>
        <Links gift/>
      </footer>

      {!chat && !order && <AppNav page="gifts" onAssistant={()=>setChat(true)}/>}
      {!chat && !order && <AssistantLauncher onOpen={()=>setChat(true)} isDarkMode reduced={reduced}/>}
      <StudioAssistant isOpen={chat} onClose={()=>setChat(false)} onSelectService={()=>{setChat(false);document.getElementById('packages')?.scrollIntoView()}}/>
      {order && (
        <GiftOrder
          occasion={occasion.id}
          occasionLabel={occasion.name}
          packageId={order.id}
          packageLabel={order.name}
          delivery={order.time}
          price={order.price}
          onClose={() => setOrder(undefined)}
        />
      )}
    </div>
  )
}
