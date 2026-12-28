import packages from '../../../../backend/src/gift-packages.json'
import prices from '../../../../backend/src/gift-prices.json'
import { Clapperboard, Film, Globe, Heart, Image, MailOpen, MousePointerClick } from 'lucide-react'

export { prices }

// Shared by the occasion picker, gift cards and the order summary.
export const occasions = [
  { id: 'birthday', name: 'Birthday', short: 'Birthday', shade: '#7B1427', tint: '#D4AF6A',
    idea: 'Turn their favourite photo into a birthday wish, complete with candles, confetti and an inside joke.' },
  { id: 'proposal', name: 'Love & Proposals', short: 'Proposal', shade: '#8A152E', tint: '#E6C37A',
    idea: 'Start with the moment you met and end with the question you’ve been waiting to ask.' },
  { id: 'anniversary', name: 'Anniversary', short: 'Anniversary', shade: '#6B2420', tint: '#DFBA78',
    idea: 'Bring back your first date, your favourite trip or the little ritual that’s just yours.' },
  { id: 'new-year', name: 'New Year', short: 'New Year', shade: '#242946', tint: '#E8CF96',
    idea: 'Give the year’s best memories a midnight sky and send a wish for the year ahead.' },
  { id: 'friendship', name: 'Friendship', short: 'Friendship', shade: '#5A1B2E', tint: '#E2BE79',
    idea: 'Bring the group chat to life with your funniest photos, nicknames and shared memories.' },
  { id: 'farewell', name: 'Farewell & Graduation', short: 'Farewell', shade: '#182D3B', tint: '#D7C192',
    idea: 'From the first day of class to the last group photo, give them a keepsake from the whole gang.' },
  { id: 'festival', name: 'Festivals', short: 'Festivals', shade: '#6E2618', tint: '#E6C174',
    idea: 'Send a family greeting for Diwali, Eid, Holi, Christmas or another celebration you love.' },
  { id: 'just-because', name: 'Just Because', short: 'Just Because', shade: '#3F172B', tint: '#D4AF6A',
    idea: 'Send a little “thinking of you” on an ordinary day. No special date needed.' },
] as const

export type Occasion = typeof occasions[number]
export type GiftPackage = {
  id: keyof typeof prices
  name: string
  icon: typeof Image
  time: string
  details: string[]
}

export const media: GiftPackage[] = [
  { id: 'image', icon: Image, ...packages['image'] },
  { id: 'video', icon: Film, ...packages['video'] },
  { id: 'custom-video', icon: Clapperboard, ...packages['custom-video'] },
]

export const websites: GiftPackage[] = [
  { id: 'greeting', icon: MailOpen, ...packages['greeting'] },
  { id: 'interactive', icon: MousePointerClick, ...packages['interactive'] },
  { id: 'proposal-site', icon: Heart, ...packages['proposal-site'] },
  { id: 'custom-site', icon: Globe, ...packages['custom-site'] },
]

// Use the original Blender renders for the two selected previews.
export function occasionPreview(id: Occasion['id']) {
  const format = id === 'birthday' || id === 'proposal' ? 'png' : 'webp'
  return `/assets/gifts/${id}.${format}`
}
