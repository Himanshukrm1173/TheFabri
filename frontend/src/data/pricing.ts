import { PricingPlan } from '../types';

export const pricingPlans: PricingPlan[] = [
  {
    id: 'plan-bot',
    name: 'Interactive Studio Concierge',
    tagline: 'Lead capture & smart inquiry routing',
    priceInr: '₹5,000',
    priceUsd: '$65',
    duration: 'One-time setup (3-5 Days)',
    popular: false,
    idealFor: 'Businesses receiving repetitive questions and seeking automated qualification.',
    features: [
      'Approved business knowledge & FAQs',
      'Lead capture form with instant email alerts',
      'Human handoff triggers & contact routing',
      'Custom styling matching your website palette',
      'Zero recurring SaaS fee architecture'
    ],
    deliverables: [
      'Embeddable concierge widget script',
      'Trained knowledge base configuration',
      'Team notification routing setup',
      '30 days post-launch support'
    ]
  },
  {
    id: 'plan-film',
    name: 'Scoped Brand Film & Motion',
    tagline: 'High-impact 60-second visual',
    priceInr: '₹6,000',
    priceUsd: '$75',
    duration: '5-7 Days Delivery',
    popular: false,
    idealFor: 'Product launches, social media ad campaigns, and brand awareness.',
    features: [
      '60-second high-definition cinematic film',
      'Curated concept script & visual storyboard',
      'Cinematic visual synthesis & photoreal lighting',
      'Bespoke sound design & licensed audio bed',
      'Format delivery in 16:9 and 9:16 vertical'
    ],
    deliverables: [
      '1x 60s 4K Master Video',
      '2x 15s Cutdowns for Instagram / TikTok',
      '5x High-resolution 4K keyframe stills',
      'Commercial usage rights'
    ]
  },
  {
    id: 'plan-web',
    name: 'Scoped Business Website',
    tagline: 'Bespoke design & modern engineering',
    priceInr: '₹20,000',
    priceUsd: '$250',
    duration: '2-3 Weeks Delivery',
    popular: true,
    idealFor: 'Founders and businesses ready to launch a standout digital presence.',
    features: [
      'Art-directed custom design (No generic templates)',
      'High-speed modern code (React / TypeScript / Tailwind)',
      'Up to 5 custom-crafted pages & sections',
      'Interactive project inquiry forms & lead capture',
      'Complete SEO metadata & OpenGraph social sharing',
      'Mobile, tablet & desktop perfection'
    ],
    deliverables: [
      'Production-ready codebase & hosting deployment',
      'Domain & DNS setup assistance',
      'Responsive interactive UI components',
      'Google Analytics / Search Console integration',
      '60 days guarantee & warranty'
    ]
  },
  {
    id: 'plan-launch',
    name: 'Launch + Enquiries Suite',
    tagline: 'Complete flagship website + concierge system',
    priceInr: '₹23,000',
    priceUsd: '$290',
    duration: '3 Weeks Delivery',
    popular: false,
    idealFor: 'Brands that want a unified digital flagship with 24/7 lead capture built in.',
    features: [
      'Everything in Scoped Business Website',
      'Integrated interactive concierge & lead capture',
      'Unified brand styling across web and chat',
      'Priority delivery schedule',
      'Savings of ₹2,000 over separate booking'
    ],
    deliverables: [
      'Full website deployment',
      'Interactive client concierge widget',
      'Integrated CRM / notification webhook',
      'Quarterly performance check-in'
    ]
  }
];
