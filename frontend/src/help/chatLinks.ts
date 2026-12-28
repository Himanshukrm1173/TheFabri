import { pages, pathFor, type Page } from './content'

// Only link to known help pages. A saved conversation never supplies a URL.
export function helpLinkFor(question: string, gift: boolean) {
  const text = question.trim().toLowerCase()
  const link = (page: Page, intro: string, section = '', label = pages[page], direct = false) => ({
    href: pathFor(page, gift) + section, label, intro, direct,
  })
  if (/\brefunds?\b|\bcancell?ations?\b|रिफंड|रद्द/.test(text))
    return link('terms', 'Here’s how cancellations and refunds work.', '#refunds', 'Refunds')
  if (/\bprivacy\b|\bdata protection\b|प्राइवेसी|गोपनीय/.test(text))
    return link('privacy', 'Here’s how we handle your information.', '', pages.privacy, /^privacy( policy)?[?.!]*$/.test(text))
  if (/\bterms\b|\bt\s*&\s*c\b/.test(text))
    return link('terms', 'You can review our terms here.')
  if (/^support\b|\b(?:customer|technical|contact|after.sales|your|team|need|get|offer|for|provide) support\b|\bsupport (?:team|page|number|email)\b|\bhelp desk\b|सपोर्ट/.test(text))
    return link('support', 'You can reach our team here.', '', pages.support, /^(support|customer support|contact support)[?.!]*$/.test(text))
  if (/\bfaqs?\b|frequently asked questions/.test(text))
    return link('faq', 'Here are answers to common questions.')
  if (/\bpayments?\b|\bhow (?:can|do|should) i pay\b|भुगतान/.test(text))
    return link('terms', 'Here are our payment details.', '#payment', 'Payments')
  if (/\bdelivery (?:time|date|timeline)\b|\bhow long (?:will|does) (?:it|this) take\b/.test(text))
    return link('faq', 'Here’s how we estimate delivery.', '#timeline', 'Delivery FAQ')
}
