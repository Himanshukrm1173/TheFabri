import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Gift, X } from 'lucide-react'
import { EnquiryForm } from '../Contact'
import { giftsAvailability } from '../../data/contact'
import { dissolveGift } from './orderDust'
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
  const amount = (packageId === 'custom-site' ? 'From ' : '') + '₹' + price.toLocaleString('en-IN')

  useEffect(() => {
    const modal = dialog.current!
    const trigger = document.activeElement
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    modal.showModal()
    return () => {
      stopDust.current?.()
      modal.close()
      root.style.overflow = overflow
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])

  function dismiss() {
    if (stopDust.current) return
    if (panel.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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

        <h2 id="gift-order-heading">Make it <em>personal.</em></h2>
        <div className="go-summary">
          <div>
            <span>{occasionLabel}</span>
            <strong>{packageLabel}</strong>
            <small>{delivery} after we receive your advance and materials</small>
          </div>
          <b>{amount}</b>
        </div>
        <p className="go-reply">{giftsAvailability}</p>
        <EnquiryForm kind="gift" occasion={occasion} occasionLabel={occasionLabel}
          packageId={packageId} packageLabel={packageLabel} amount={amount} />
      </div>
    </dialog>,
    document.body,
  )
}
