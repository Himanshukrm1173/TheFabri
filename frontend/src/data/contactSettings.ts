const number = (import.meta.env.VITE_FABRI_WHATSAPP_NUMBER ?? '').replace(/[\s()+-]/g, '');
const message = 'Hi The Fabri, I’d like to tell you about my project.';
export const whatsappUrl = /^[1-9]\d{7,14}$/.test(number) ? 'https://wa.me/' + number + '?text=' + encodeURIComponent(message) : undefined;
export const workLinks = [import.meta.env.VITE_FABRI_SCHOOL_URL, import.meta.env.VITE_FABRI_AGENCY_URL].map((value) => {
  if (!value) return undefined;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : undefined; }
  catch { return undefined; }
});
