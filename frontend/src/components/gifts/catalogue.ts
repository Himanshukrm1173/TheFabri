import prices from '../../../../backend/src/gift-prices.json'
import { Clapperboard, Film, Globe, Heart, Image, MailOpen, MousePointerClick } from 'lucide-react'

export { prices }

// Shared by the occasion picker, gift cards and the order summary.
export const occasions = [
  { id: 'birthday', name: 'Birthday', short: 'Birthday', shade: '#711738', tint: '#ffbda9',
    idea: 'Turn their favourite photo into a birthday wish, complete with candles, confetti and an inside joke.' },
  { id: 'proposal', name: 'Love & Proposals', short: 'Proposal', shade: '#8b1536', tint: '#ffabbc',
    idea: 'Start with the moment you met and end with the question you’ve been waiting to ask.' },
  { id: 'anniversary', name: 'Anniversary', short: 'Anniversary', shade: '#753524', tint: '#ffd19a',
    idea: 'Bring back your first date, your favourite trip or the little ritual that’s just yours.' },
  { id: 'new-year', name: 'New Year', short: 'New Year', shade: '#31327a', tint: '#cec2ff',
    idea: 'Give the year’s best memories a midnight sky and send a wish for the year ahead.' },
  { id: 'friendship', name: 'Friendship', short: 'Friendship', shade: '#753054', tint: '#ffca8f',
    idea: 'Bring the group chat to life with your funniest photos, nicknames and shared memories.' },
  { id: 'farewell', name: 'Farewell & Graduation', short: 'Farewell', shade: '#194961', tint: '#a7e2ed',
    idea: 'From the first day of class to the last group photo, give them a keepsake from the whole gang.' },
  { id: 'festival', name: 'Festivals', short: 'Festivals', shade: '#8a321b', tint: '#ffd08a',
    idea: 'Send a family greeting for Diwali, Eid, Holi, Christmas or another celebration you love.' },
  { id: 'just-because', name: 'Just Because', short: 'Just Because', shade: '#54276d', tint: '#edbdff',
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
  { id: 'image', name: 'Little Surprise', icon: Image, time: 'Within 6 hours',
    details: ['One personalised AI image', 'Their name and your message'] },
  { id: 'video', name: 'Sweet Memories', icon: Film, time: 'Within 24 hours',
    details: ['One personalised AI image', 'One AI video, 10–15 seconds long'] },
  { id: 'custom-video', name: 'Made Just for You', icon: Clapperboard, time: 'Within 48 hours',
    details: ['One personalised AI image', 'A custom-edited HD video up to 30 seconds', 'AI animation and up to five of your photos', 'Music, transitions, names and messages'] },
]

export const websites: GiftPackage[] = [
  { id: 'greeting', name: 'Simple Greeting', icon: MailOpen, time: 'Within 24 hours',
    details: ['A personal greeting page', 'Your photo and message'] },
  { id: 'interactive', name: 'Interactive Surprise', icon: MousePointerClick, time: 'Within 48 hours',
    details: ['A tap-to-reveal surprise', 'Photos and a personal wish'] },
  { id: 'proposal-site', name: 'Romantic Proposal', icon: Heart, time: 'Within 48 hours',
    details: ['Your story in photos', 'A special reveal for your question'] },
  { id: 'custom-site', name: 'Fully Customised', icon: Globe, time: '3–5 days',
    details: ['A site designed around your idea', 'We agree on the details and price with you first'] },
]
