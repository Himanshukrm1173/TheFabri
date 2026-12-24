import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpLeft, Check, Clock3, Globe, Images, MessageCircle, Sparkle, Volume2, VolumeX } from 'lucide-react'
import { motion, useReducedMotion, useSpring } from 'framer-motion'
import { FabriLogo } from '../FabriLogo'
import { giftsAvailability, linkedInUrl, whatsappDisplay, whatsappLink } from '../../data/contact'
import { occasions, media, websites, prices, type GiftPackage, type Occasion } from './catalogue'
import GiftStage from './GiftStage'
import GiftOrder from './GiftOrder'
import { OccasionButton } from './OccasionButton'
import { playCardSound, preloadCardSound } from '../../utils/audio'
import './gifts.css'
import './page.css'

function GiftCard({ item, choose }: { item: GiftPackage; choose: () => void }) {
  const reduced = useReducedMotion()
  const rotateX = useSpring(0, { stiffness: 220, damping: 24 })
  const rotateY = useSpring(0, { stiffness: 220, damping: 24 })
  return <motion.article className={'fg-card fg-card-' + item.id}
    initial={reduced ? false : { opacity: 0, y: 26, scale: .97 }}
    whileInView={{ opacity: 1, y: 0, scale: 1 }}
    viewport={{ once: true, amount: .08 }}
    transition={{ duration: .48, ease: [.17, .78, .31, 1] }}
    style={{ transformPerspective: 1100, rotateX, rotateY }}
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return
      const rect = event.currentTarget.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      rotateX.set((.5 - y) * 9)
      rotateY.set((x - .5) * 11)
      event.currentTarget.style.setProperty('--shine-x', x * 100 + '%')
      event.currentTarget.style.setProperty('--shine-y', y * 100 + '%')
    }}
    onPointerLeave={() => { rotateY.set(0); rotateX.set(0) }}>
    <div className="fg-card-head">
      <item.icon size={24} strokeWidth={1.6} aria-hidden="true" />
      <span><Clock3 size={14} /> {item.time}</span>
    </div>
    <h3>{item.name}</h3>
    <p className="fg-price">{item.id === 'custom-site' && <small>From </small>}₹{prices[item.id]}</p>
    <ul>{item.details.map(detail => <li key={detail}><Check size={16} /> {detail}</li>)}</ul>
    <button className="fg-button" type="button" onClick={choose} aria-label={'Choose ' + item.name}>
      Choose gift <ArrowRight size={17} />
    </button>
  </motion.article>
}

function GiftGuide() {
  return <section className="fg-guide" id="how-it-works" aria-labelledby="fg-guide-title">
    <div className="fg-wrap">
      <h2 id="fg-guide-title">How it <em>works</em></h2>
      <ol>
        <li><span>01</span><h3>Tell us about them</h3><p>Choose a gift and send your idea by form or WhatsApp. We’ll confirm the details and arrange the 50% advance with you.</p></li>
        <li><span>02</span><h3>See it first</h3><p>We’ll send a watermarked image or video, or a temporary website link. If you’re unhappy with the preview, we’ll refund your advance in full.</p></li>
        <li><span>03</span><h3>Make their day</h3><p>Once you approve the preview, pay the remaining 50% and we’ll send the finished gift without a watermark or the final website link.</p></li>
      </ol>
      <p className="mb-4">{giftsAvailability}</p>
      <a className="fg-chat" target="_blank" rel="noopener noreferrer"
        href={whatsappLink('Hi The Fabri Gifts! Can you help me choose a personalised gift?')}>
        <MessageCircle size={18} /> <span>Chat on WhatsApp <span className="block sm:inline whitespace-nowrap">{whatsappDisplay}</span></span>
      </a>
    </div>
  </section>
}

export default function GiftsPage() {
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
  const [order, setOrder] = useState<GiftPackage>()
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

  return <div className="fg-page" id="top"
    onClickCapture={event => {
      const control = (event.target as Element).closest('button, a')
      if (sound && control && !control.classList.contains('fg-sound')) playCardSound()
    }}
    style={{ '--fg-shade': occasion.shade, '--fg-tint': occasion.tint } as CSSProperties}>
    <div className="fg-night">
      <header className="fg-nav fg-wrap">
        <a className="fg-logo" href="#top" aria-label="The Fabri Gifts"><FabriLogo />The Fabri <em>Gifts</em></a>
        <nav aria-label="Gifts">
          <a href="#occasions">Occasions</a><a href="#packages">Gift options</a><a href="#how-it-works">How it works</a>
        </nav>
        <div className="fg-tools">
          <button type="button" className="fg-sound" onClick={toggleSound} aria-label="Gift sounds"
            title={sound ? 'Mute sounds' : 'Enable sounds'} aria-pressed={sound}>
            {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <a className="fg-back" href="/"><ArrowUpLeft size={15} /> Back to studio</a>
        </div>
      </header>
      <main>
        <div className="fg-hero fg-wrap">
          <div className="fg-intro">
            <span className="fg-eyebrow"><Sparkle size={14} fill="currentColor"/> Personalised digital gifts</span>
            <h1>Some Gifts Are Made.<br/><em>Some Are Felt.</em></h1>
            <p>Surprise someone you love with a personalised AI image, a heartfelt video or a website made just for them.</p>
            <div className="fg-actions">
              <a className="fg-button" href="#occasions">Create a Surprise <ArrowDown size={17}/></a>
              <span>From <strong>₹{prices.image}</strong></span>
            </div>
          </div>
          <GiftStage reduced={reduced} id={occasion.id} />
        </div>

        <section id="occasions" className="fg-picker fg-wrap" aria-labelledby="fg-occasion-heading">
          <h2 id="fg-occasion-heading">What’s the occasion?</h2>
          <div className="fg-options">
            {occasions.map(o =>
              <OccasionButton key={o.id} item={o} reduced={reduced}
                selected={o.id === occasion.id} select={() => select(o)} />)}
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
            <div className="fg-cards" data-count={packages.length}>
              {packages.map(item => <GiftCard key={item.id} item={item} choose={() => setOrder(item)}/>)}
            </div>
            {sites && <p className="fg-note">Hosting and a shareable link are included. Custom domains cost extra. Ask us for a quote.</p>}
            {sites && occasion.id !== 'proposal' && <button className="fg-link" type="button" onClick={() => {
              select(occasions[1])
              document.getElementById('packages')?.scrollIntoView()
            }}>
              Looking for a romantic proposal website? See the ₹{prices['proposal-site']} option <ArrowRight size={15}/>
            </button>}
            <p className="fg-note">Delivery time starts when we receive your 50% advance and all the photos and details we need.</p>
          </div>
        </section>
        <GiftGuide />
      </main>
    </div>
    <footer className="fg-foot fg-wrap">
      <a href="/" aria-label="The Fabri studio"><FabriLogo /> The Fabri</a>
      <a href={linkedInUrl} target="_blank" rel="noopener noreferrer">LinkedIn</a>
      <a href="#top">Back to top <ArrowUp size={15}/></a>
    </footer>
    {order && <GiftOrder occasion={occasion.id} occasionLabel={occasion.name} packageId={order.id}
      packageLabel={order.name} delivery={order.time} price={prices[order.id]} onClose={() => setOrder(undefined)} />}
  </div>
}
