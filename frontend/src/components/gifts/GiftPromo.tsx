import { lazy, Suspense, useRef } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { Gift, ArrowUpRight } from 'lucide-react'
import prices from '../../../../backend/src/gift-prices.json'
import './gifts.css'

const GiftStage = lazy(() => import('./GiftStage'))

export function GiftPromo() {
  const promo = useRef<HTMLElement>(null)
  const visible = useInView(promo, { once: true, amount: .15 })
  const reduced = !!useReducedMotion()
  const space = <div className="fg-stage" aria-hidden="true" />
  return <section ref={promo} id="gifts" className="fg-promo" aria-labelledby="fg-promo-title">
    <div className="fg-hero fg-wrap">
      <div className="fg-intro">
        <span className="fg-eyebrow"><Gift size={17} /> The Fabri Gifts</span>
        <h2 id="fg-promo-title">Some Gifts Are Made.<br/><em>Some Are Felt.</em></h2>
        <p>Surprise someone you love with a personalised AI image, a heartfelt video or a website made just for them.</p>
        <div className="fg-actions">
          <a data-card-sound="true" href="/gifts" className="fg-button">Create a Surprise <ArrowUpRight size={17} /></a>
          <span>From <strong>₹{prices.image}</strong></span>
        </div>
      </div>
      <Suspense fallback={space}>{visible ? <GiftStage reduced={reduced} teaser /> : space}</Suspense>
    </div>
  </section>
}
