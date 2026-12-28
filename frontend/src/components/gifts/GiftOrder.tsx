import { motionReduced } from '../../utils/motion'
import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Gift, X } from 'lucide-react'
import { EnquiryForm } from '../Contact'
import { giftsAvailability } from '../../data/contact'
import { dissolveGift } from './orderDust'
import { KineticText } from '../KineticText'
import './GiftOrder.css'

interface GiftOrderProps {
  occasion: string
  occasionLabel: string
  packageId: string
  packageLabel: string
  delivery: string
  price: number
  onClose: () => void
}

export default function GiftOrder({
  occasion, occasionLabel, packageId, packageLabel, price, delivery, onClose,
}: GiftOrderProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const stopDust = useRef<(() => void) | undefined>(undefined)
  const deliveryWindow = delivery + ' after we receive your advance and materials'
  const amount = (packageId === 'custom-site' ? 'From ' : '') + '₹' + price.toLocaleString('en-IN')

  useLayoutEffect(() => {
    const modal = dialog.current!
    const trigger = document.activeElement
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    modal.showModal()
    const card = trigger?.closest('.fg-card')
    if (card && panel.current && !motionReduced()) {
      const from = card.getBoundingClientRect()
      const to = panel.current.getBoundingClientRect()
      const dx = from.left + from.width/2 - to.left - to.width/2
      const dy = from.top + from.height/2 - to.top - to.height/2
      panel.current.animate([
        { opacity: .4, transform: `translate(${dx}px,${dy}px) scale(${from.width/to.width},${from.height/to.height})` },
        { opacity: 1, transform: 'none' },
      ], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' })
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !panel.current || panel.current.querySelector("dialog[open]")) return
      const controls = panel.current.querySelectorAll<HTMLElement>(
        'button:enabled, input:enabled, select:enabled, textarea:enabled, a[href], summary'
      )
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (!first || !last) return
      if (!panel.current.contains(document.activeElement) ||
          (e.shiftKey ? document.activeElement === first : document.activeElement === last)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      stopDust.current?.()
      modal.close()
      root.style.overflow = overflow
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])

  function dismiss() {
    if (stopDust.current) return
    if (panel.current && !motionReduced()) {
      stopDust.current = dissolveGift(panel.current, onClose)
    }
    if (!stopDust.current) onClose()
  }

  return createPortal(
    <dialog
      className="gift-order"
      ref={dialog}
      aria-labelledby="gift-order-heading"
      onCancel={event => { event.preventDefault(); dismiss() }}
    >
      <div ref={panel} className="go-panel">
        <div className="go-top">
          <span><Gift size={17} /> The Fabri Gifts</span>
          <button type="button" aria-label="Close gift enquiry" onClick={dismiss}><X size={20} /></button>
        </div>

        <h2 id="gift-order-heading">Make it <em><KineticText text="personal." /></em></h2>
        <div className="go-summary">
          <div>
            <span>{occasionLabel}</span>
            <strong>{packageLabel}</strong>
            <small>{deliveryWindow}</small>
          </div>
          <b>{amount}</b>
        </div>
        <p className="go-reply">{giftsAvailability}</p>
        <EnquiryForm kind="gift" occasion={occasion} occasionLabel={occasionLabel}
          packageId={packageId} packageLabel={packageLabel} amount={amount} delivery={deliveryWindow} />
      </div>
    </dialog>,
    document.body,
  )
}
