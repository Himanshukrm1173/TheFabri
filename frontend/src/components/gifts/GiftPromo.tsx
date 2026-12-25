import { useStudioMotion } from '../../utils/motion'
import { useKnowledge } from '../../utils/assistantKnowledge'
import { lazy, Suspense, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { ArrowUpRight, Film, Gift, Globe, Sparkles } from 'lucide-react'
import prices from '../../../../backend/src/gift-prices.json'
import { CardOrnaments } from '../CardDecor'
import { KineticText } from '../KineticText'
import { ClipReveal, RollingText } from '../LandoMotion'
import { LusionHoverSweep, MagneticPull } from '../NoomoMotion'
import './gifts.css'

const GiftStage = lazy(() => import('./GiftStage'))

const GIFT_HIGHLIGHTS = [
  { label: 'Custom Portraits', icon: Sparkles },
  { label: 'Cinema Reels', icon: Film },
  { label: 'Bespoke Gift Sites', icon: Globe },
]

export function GiftPromo({ isDarkMode = true }: { isDarkMode?: boolean }) {
  const entries = useKnowledge()
  const promo = useRef<HTMLElement>(null)
  const visible = useInView(promo, { once: true, amount: .15 })
  const reduced = !!useStudioMotion()
  const [hovered, setHovered] = useState(false)
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | undefined>(undefined)

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduced) return
    const rect = e.currentTarget.getBoundingClientRect()
    setPointerPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  const space = <div className="fg-stage" aria-hidden="true" />

  return (
    <section
      ref={promo}
      id="gifts"
      aria-labelledby="fg-promo-title"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handlePointerMove}
      className={`fg-promo ${isDarkMode ? 'is-dark' : 'is-light'}`}
    >
      <CardOrnaments
        isDarkMode={isDarkMode}
        isHovered={hovered}
        accent={isDarkMode ? 'gold' : 'crimson'}
        pointerPos={pointerPos}
      />

      <div className="fg-hero fg-wrap">
        <div className="fg-intro">
          <motion.span
            initial={reduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: .2 }}
            transition={{ duration: .5, ease: [.16, 1, .3, 1] }}
            className="fg-eyebrow"
          >
            <Gift size={15} /> The Fabri Gifts
          </motion.span>

          <ClipReveal delay={.06}>
            <h2 id="fg-promo-title">
              Some Gifts Are Made.
              <br />
              {reduced ? (
                <em>Some Are Felt.</em>
              ) : (
                <em>
                  <KineticText text="Some Are Felt." />
                </em>
              )}
            </h2>
          </ClipReveal>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: .2 }}
            transition={{ duration: .6, delay: .14, ease: [.16, 1, .3, 1] }}
          >
            Surprise someone you love with a custom-crafted portrait, a heartfelt cinema reel, or a bespoke digital world made exclusively for them.
          </motion.p>

          <div className="fg-pills">
            {GIFT_HIGHLIGHTS.map(({ label, icon: Icon }, i) => (
              <motion.span
                key={label}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: .2 }}
                transition={{ duration: .45, delay: .18 + i * .06, ease: [.16, 1, .3, 1] }}
                className="fg-pill"
              >
                <Icon size={13} className="opacity-80" />
                {label}
              </motion.span>
            ))}
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: .2 }}
            transition={{ duration: .6, delay: .24, ease: [.16, 1, .3, 1] }}
            className="fg-actions"
          >
            <MagneticPull strength={0.24}>
              <LusionHoverSweep>
                <a data-card-sound="true" href="/gifts/" className="fg-button">
                  <RollingText text="Create a Surprise" />
                  <ArrowUpRight size={17} />
                </a>
              </LusionHoverSweep>
            </MagneticPull>
            <span>From <strong>₹{entries?.['gift.image']?.price ?? prices.image}</strong></span>
          </motion.div>
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, scale: .94, y: 18 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: .15 }}
          transition={{ duration: .85, delay: .1, ease: [.16, 1, .3, 1] }}
          className="w-full flex justify-end"
        >
          <Suspense fallback={space}>{visible ? <GiftStage reduced={reduced} teaser /> : space}</Suspense>
        </motion.div>
      </div>
    </section>
  )
}
