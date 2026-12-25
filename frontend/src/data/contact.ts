// Public studio and Gifts contact. WhatsApp links require international digits only.
export const whatsappDisplay = '+91 92172 83607';
export const linkedInUrl = 'https://www.linkedin.com/company/143608030/';
export const instagramUrl = 'https://www.instagram.com/itsthefabri/';
export const studioAvailability = 'Reach out anytime. We’ll respond within 24 hours, including weekends.';
export const giftsAvailability = 'We’re available 24/7. Send us a message anytime, and we’ll respond as soon as possible.';
const whatsappNumber = whatsappDisplay.replace(/\D/g, '');

export function whatsappLink(message = 'Hello The Fabri, I would like to discuss a project.') {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function asksForWhatsApp(text: string) {
  return /\b(?:whats\s?app|contact|phone|mobile)\s*(?:no\.?|number|details?)\b|\b(?:reach|contact|message|call) (?:you|the fabri)\b|^(?:your )?whats\s?app[?.!]*$/i.test(text.trim());
}
