import replies from '../../../../backend/src/studio-replies.json'
import { asksForWhatsApp, giftsAvailability, whatsappLink } from '../../data/contact'
import prices from '../../../../backend/src/gift-prices.json'

// Keep gifting separate from professional quotes, even if a chat provider is offline.
export function giftOrImageReply(question: string) {
  if (/\b(gifts?|gifting|birthdays?|anniversar(?:y|ies)|new year|farewell|graduation|valentines?|romantic proposal|propos(?:e|ing)|festive greetings?|friendship day)\b/i.test(question)) {
    if (asksForWhatsApp(question) || /\b(?:e-?mail|response time|reply|respond|working hours|contact|whats\s?app|available|weekends?)\b/i.test(question)) {
      return { text: giftsAvailability, whatsapp: whatsappLink('Hi The Fabri Gifts! Can you help me choose a personalised gift?') }
    }
    let text = `The Fabri Gifts offers a personalised AI image for ₹${prices.image}, an image and a 10–15-second AI video for ₹${prices.video}, or an image and a custom-edited video up to 30 seconds for ₹${prices['custom-video']}. Gift websites start at ₹${prices.greeting}.`
    if (/\b(websites?|sites?)\b/i.test(question)) {
      text = `A simple greeting website is ₹${prices.greeting}, an interactive surprise is ₹${prices.interactive} and a romantic proposal website is ₹${prices['proposal-site']}. Fully customised websites start at ₹${prices['custom-site']}. Hosting is included and a custom domain costs extra.`
    }
    if (/\b(advance|pay|payments?|refunds?|preview)\b/i.test(question)) {
      text = 'Pay the agreed advance. We’ll share a watermarked preview or temporary website link. Approve it and pay the balance before final delivery, or decline it for a full refund of your advance.'
    }
    return { text, action: { label: 'Explore The Fabri Gifts', serviceName: 'The Fabri Gifts' } }
  }
  if (/\b(ai[- ](?:generated[- ])?(?:images?|imagery|photos?|pictures?)|product photography|image generation)\b/i.test(question)) {
    return {
      text: replies.images,
      action: { label: 'Make Inquiry', serviceName: 'AI Images' },
    }
  }
}
