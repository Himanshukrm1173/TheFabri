// Extract only known categories and explicit values. Never copy the transcript.
const details = [
  'birthday','anniversary','proposal','farewell','website','landing page','online store','e-commerce',
  'booking','payments','portfolio','restaurant','cafe','fashion','real estate','education','wedding',
  'automation','chatbot','WhatsApp integration','video','AI image','portrait','logo','branding','UI/UX',
  'maintenance','refund','delivery','support','privacy','hosting','domain','mobile app','dashboard',
  'custom design','invitation','photography','reel','subtitles','animation','English','Hindi','Hinglish'
]
const sensitive = /password|passcode|otp|\bpin\b|secret|account|card number|@|https?:|token|aadhaar|cvv/i
export function summary(lines:string[],service?:string,date?:string){
  const text=lines.filter(s=>!sensitive.test(s)).join('\n')
  const features=details.filter(item=>new RegExp('\\b'+item+'s?\\b','i').test(text)).slice(0,8)
  const budget=text.match(/(?:budget|can spend|up to|under|max(?:imum)?|बजट)[ :=-]*(?:is |of |around )?((?:₹|INR|Rs\.?|\$|USD|€|GBP|£|AED)?[ ]?\d{1,6}(?:,\d{2,3}){0,2}(?:\.\d{1,2})?(?: ?(?:k|lakhs?|rupees|INR|USD))?)(?![\d,])/i)?.[1]?.trim()
  const deadline=date || text.match(/\b(?:today|tomorrow|next (?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:within|in) \d{1,2} (?:days?|weeks?)|\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|(?:\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6} \d{1,2}(?:st|nd|rd|th)?)(?:,? 20\d{2})?)\b/i)?.[0]
  return [service,features.length?'Requirements: '+features.join(', '):'',budget&&budget.replace(/\D/g,'').length<=7?'Budget: '+budget:'',deadline?'Requested delivery: '+deadline:'','Please get in touch.'].filter(Boolean).join('\n')
}
