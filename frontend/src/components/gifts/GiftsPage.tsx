import { Links, Reach } from '../../help/Reach'
import { useKnowledge } from '../../utils/assistantKnowledge'
import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpLeft, Check, Clock3, Globe, Images, MessageCircle, Volume2, VolumeX } from 'lucide-react'
import { motion, useReducedMotion, useSpring } from 'framer-motion'
import { FabriLogo } from '../FabriLogo'
import { CardOrnaments } from '../CardDecor'
import { KineticText } from '../KineticText'
import { ClipReveal, RollingText } from '../LandoMotion'
import { LusionHoverSweep, MagneticPull } from '../NoomoMotion'
import { giftsAvailability, instagramUrl, linkedInUrl, whatsappLink } from '../../data/contact'
import { occasions, media, websites, prices, type GiftPackage, type Occasion } from './catalogue'
import GiftStage from './GiftStage'
import GiftOrder from './GiftOrder'
import { OccasionButton } from './OccasionButton'
import { playCardSound, preloadCardSound } from '../../utils/audio'
import './gifts.css'
import './page.css'

function GiftCard({ item, price, choose, index }: { item: GiftPackage; price: number; choose: () => void; index: number }) {
  const reduced = useReducedMotion()
  const rotateX = useSpring(0, { stiffness: 220, damping: 24 })
  const rotateY = useSpring(0, { stiffness: 220, damping: 24 })
  const [hovered, setHovered] = useState(false)
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | undefined>(undefined)

  return (
    <motion.article
      className={'fg-card fg-card-' + item.id}
      initial={reduced ? false : { opacity: 0, y: 28, scale: .97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: .08 }}
      transition={{ duration: .54, delay: index * .07, ease: [.17, .78, .31, 1] }}
      style={{ transformPerspective: 1100, rotateX, rotateY }}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={event => {
        if (reduced || event.pointerType !== 'mouse') return
        const rect = event.currentTarget.getBoundingClientRect()
        const px = event.clientX - rect.left
        const py = event.clientY - rect.top
        const x = px / rect.width
        const y = py / rect.height
        setPointerPos({ x: px, y: py })
        rotateX.set((.5 - y) * 9)
        rotateY.set((x - .5) * 11)
        event.currentTarget.style.setProperty('--shine-x', x * 100 + '%')
        event.currentTarget.style.setProperty('--shine-y', y * 100 + '%')
      }}
      onPointerLeave={() => { setHovered(false); rotateY.set(0); rotateX.set(0) }}
    >
      <CardOrnaments
        isDarkMode={false}
        isHovered={hovered}
        accent={item.id === 'video' ? 'crimson' : 'gold'}
        pointerPos={pointerPos}
      />
      <div className="fg-card-head">
        <item.icon size={24} strokeWidth={1.6} aria-hidden="true" />
        <span><Clock3 size={14} /> {item.time}</span>
      </div>
      <h3>{item.name}</h3>
      <p className="fg-price">{item.id === 'custom-site' && <small>From </small>}₹{price}</p>
      <ul>{item.details.map(detail => <li key={detail}><Check size={16} /> {detail}</li>)}</ul>
      <LusionHoverSweep className="mt-auto w-full">
        <button className="fg-button" type="button" onClick={choose} aria-label={'Choose ' + item.name}>
          <RollingText text="Choose gift" /> <ArrowRight size={17} />
        </button>
      </LusionHoverSweep>
    </motion.article>
  )
}

function GiftGuide() {
  const reduced = !!useReducedMotion()
  const steps = [
    { num: '01', title: 'Tell us about them', body: 'Choose a gift and send your idea by form or WhatsApp. We’ll confirm the details and arrange the advance with you.' },
    { num: '02', title: 'See it first', body: 'We’ll send a watermarked image or video, or a temporary website link. If you’re unhappy with the preview, we’ll refund your advance in full.' },
    { num: '03', title: 'Make their day', body: 'Once you approve the preview, pay the balance and we’ll send the finished gift without a watermark or the final website link.' },
  ]
  return (
    <section className="fg-guide" id="how-it-works" aria-labelledby="fg-guide-title">
      <div className="fg-wrap">
        <ClipReveal>
          <h2 id="fg-guide-title">How it <em>works</em></h2>
        </ClipReveal>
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

import { StudioAssistant } from '../StudioAssistant'
export default function GiftsPage() {
  const [chat,setChat] = useState(false)
  const reduced = !!useReducedMotion()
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
  const [sites, setSites] = useState(false)
  const [order, setOrder] = useState<GiftPackage & {price:number}>()
  const entries = useKnowledge()
  const priceFor = (id: GiftPackage['id']) => entries?.[`gift.${id}`]?.price ?? prices[id]
  function currentPackage(item: GiftPackage) {
    const entry = entries?.[`gift.${item.id}`]
    return entry ? {...item, name:entry.name, details:entry.details, time:entry.time} : item
  }
  const packages = sites ? websites.filter(p => p.id !== 'proposal-site' || occasion.id === 'proposal') : media

  function select(next: Occasion) {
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
        <header className="fg-nav fg-wrap">
          <a className="fg-logo" href="/" aria-label="The Fabri Gifts – back to The Fabri home"><FabriLogo />The Fabri <em>Gifts</em></a>
          <nav aria-label="Gifts">
            <a href="#occasions"><RollingText text="Occasions" /></a>
            <a href="#packages"><RollingText text="Gift options" /></a>
            <a href="#how-it-works"><RollingText text="How it works" /></a>
          </nav>
          <div className="fg-tools"><details className="fg-help"><summary>Help ▾</summary><Links gift/></details>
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
              <a className="fg-back" href="/"><ArrowUpLeft size={15} /> Back to studio</a>
            </MagneticPull>
          </div>
        </header>

        <main>
          <div className="fg-hero fg-wrap">
            <div className="fg-intro">
              <ClipReveal>
                <h1>
                  Some Gifts Are Made.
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
            <GiftStage reduced={reduced} id={occasion.id} />
          </div>

          <section id="occasions" className="fg-picker fg-wrap" aria-labelledby="fg-occasion-heading">
            <ClipReveal>
              <h2 id="fg-occasion-heading">What’s the occasion?</h2>
            </ClipReveal>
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
          </section>

          <section id="packages" className="fg-catalogue" aria-labelledby="fg-gift-heading">
            <div className="fg-wrap">
              <div className="fg-catalogue-head">
                <div aria-live="polite" aria-atomic="true">
                  <h2 key={occasion.id} id="fg-gift-heading">{occasion.name} <em>gifts</em></h2>
                  <p>{occasion.idea}</p>
                </div>
                <div className="fg-switch" role="group" aria-label="Gift format">
                  <button type="button" aria-pressed={!sites} onClick={() => setSites(false)}><Images size={16} /> Images &amp; videos</button>
                  <button type="button" aria-pressed={sites} onClick={() => setSites(true)}><Globe size={16} /> Websites</button>
                </div>
              </div>
              <p className="text-sm mb-4 underline underline-offset-4"><a href="/gifts/faq/#timeline">Delivery FAQ</a> · <a href="/gifts/terms/#payment">Payments</a> · <a href="/gifts/terms/#refunds">Refunds</a></p>
              <div className="fg-cards" data-count={packages.length}>
                {packages.map(currentPackage).map((item, idx) => (
                  <GiftCard key={item.id} item={item} index={idx} price={priceFor(item.id)} choose={() => setOrder({...item,price:priceFor(item.id)})} />
                ))}
              </div>
              {sites && <p className="fg-note">Hosting and a shareable link are included. Custom domains cost extra. Ask us for a quote.</p>}
              {sites && occasion.id !== 'proposal' && (
                <button
                  className="fg-link"
                  type="button"
                  onClick={() => {
                    select(occasions[1])
                    document.getElementById('packages')?.scrollIntoView()
                  }}
                >
                  Looking for a romantic proposal website? See the ₹{priceFor('proposal-site')} option <ArrowRight size={15} />
                </button>
              )}
              <p className="fg-note">Delivery time starts when we receive your advance and all the photos and details we need.</p>
            </div>
          </section>


          <GiftGuide />
          <div className="help-home"><Reach gift source="Gift options"/><div className="text-center pt-6"><button onClick={()=>setChat(true)}>Ask our assistant ↗</button></div></div>
        </main>
      </div>

      <footer className="fg-foot fg-wrap">
        <a href="/" aria-label="The Fabri studio"><FabriLogo /> The Fabri</a>
        <a href={linkedInUrl} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href="#top">Back to top <ArrowUp size={15} /></a>
        <Links gift/>
      </footer>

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
