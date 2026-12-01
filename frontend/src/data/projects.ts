import { Project } from '../types';

export const projectsData: Project[] = [
  {
    id: 'courtyard-form',
    name: 'Courtyard Form',
    category: 'websites',
    categoryLabel: 'Website Development',
    tagline: 'Sculptural Minimalist Architecture Portfolio',
    description: 'An editorial digital portfolio for an avant-garde architectural practice, celebrating negative space, natural light, and structural rhythm.',
    thumbnail: '/assets/work.webp',
    videoSrc: '/assets/opening-reel.mp4',
    featured: true,
    accentColor: '#1A1A1A',
    fullCaseStudy: {
      client: 'Courtyard Form Architects',
      timeline: '3 Weeks',
      year: '2026',
      challenge: 'Create a web experience that reflects the studio’s purist architectural philosophy without overshadowing photographic documentation of buildings.',
      solution: 'Developed a bespoke React interface with horizontal gallery shifts, micro-typography, and seamless image-to-fullscreen transitions.',
      deliverables: ['Custom Web Application', 'Content Architecture', 'Responsive Design', 'Interactive Floorplans'],
      results: ['340% increase in international commission enquiries', 'Featured on Awwwards Site of the Day', 'Sub-second load times worldwide'],
      techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion']
    }
  },
  {
    id: 'first-pour',
    name: 'First Pour Coffee',
    category: 'video',
    categoryLabel: 'Cinematic Video Production',
    tagline: 'Sensory Micro-Film for Artisanal Roasters',
    description: 'A cinematic brand campaign capturing the sacred morning coffee ritual—from espresso bloom to warm ambient sunlight.',
    thumbnail: '/assets/card-mountain-new.jpg',
    videoSrc: '/assets/portfolio/first-pour/film.mp4',
    featured: true,
    accentColor: '#881A22',
    fullCaseStudy: {
      client: 'Third Wave Artisanal Coffee',
      timeline: '10 Days',
      year: '2026',
      challenge: 'Produce a high-concept commercial on an accelerated schedule with zero on-location physical production crew.',
      solution: 'Engineered cinematic visual motion pipelines combined with precision color grading, macro sound design, and custom typography.',
      deliverables: ['60-second Brand Film', 'Three 15-second Vertical Reels', '4K High-Res Print Key Visuals'],
      results: ['1.2M organic Instagram impressions in 48 hours', '42% conversion spike on single-origin beans', '85% production cost savings vs live-action set'],
      techStack: ['Digital Cinematography', 'Sound Design Studio', 'DaVinci Resolve', 'Editorial Motion']
    }
  },
  {
    id: 'the-interval',
    name: 'The Interval',
    category: 'branding',
    categoryLabel: 'Brand Identity',
    tagline: 'Kinetic Identity for Spatial Sound Studio',
    description: 'A responsive visual identity system built around acoustic vibrations, resonant frequencies, and fluid typographic geometry.',
    thumbnail: '/assets/card-laptop-new.jpg',
    videoSrc: '/assets/portfolio/the-interval/film.mp4',
    featured: true,
    accentColor: '#C6FF4D',
    fullCaseStudy: {
      client: 'The Interval Sound Lab',
      timeline: '4 Weeks',
      year: '2026',
      challenge: 'Give shape to invisible sonic energy through a distinctive visual language that works across vinyl sleeves, spatial UI, and physical signage.',
      solution: 'Designed a parametric brand mark and interactive sound-reactive web identity that morphs according to ambient audio frequencies.',
      deliverables: ['Identity System & Guidelines', 'Custom Display Font & Mark', 'Spatial UI Components', 'Physical Merchandising'],
      results: ['Red Dot Design Concept Award nomination', 'Sold-out premiere launch event', 'Unanimous acclaim across design press'],
      techStack: ['Vector Geometry', 'SVG Motion', 'Interactive Audio API', 'Print Spec Automation']
    }
  },
  {
    id: 'good-to-go',
    name: 'Good to Go',
    category: 'uiux',
    categoryLabel: 'UI/UX Design',
    tagline: 'Modern Nutrition Product Experience',
    description: 'A vibrant e-commerce interface and interactive ingredient explorer for high-performance organic snacks and daily nutrition.',
    thumbnail: '/assets/portfolio/good-to-go/thumbnail.webp',
    videoSrc: '/assets/portfolio/good-to-go/film.mp4',
    featured: false,
    accentColor: '#E65100',
    fullCaseStudy: {
      client: 'Good To Go Foods',
      timeline: '2.5 Weeks',
      year: '2026',
      challenge: 'Reinvent modern snacking discovery into a sensory, high-conversion mobile browsing journey.',
      solution: 'Crafted a dynamic product customization tray, nutrition comparison sliders, and one-tap checkout flow.',
      deliverables: ['Mobile & Web UX/UI', 'Design System (Figma)', 'Interactive Prototypes', 'Conversion Optimization Strategy'],
      results: ['68% increase in average cart value', 'Checkout completion improved by 28%', '99.8% customer usability rating'],
      techStack: ['Figma', 'Next.js UI', 'Tailwind CSS', 'Stripe Integration']
    }
  },
  {
    id: 'after-the-rain',
    name: 'After the Rain',
    category: 'video',
    categoryLabel: 'Cinematic Video Production',
    tagline: 'Atmospheric Fragrance Film',
    description: 'Rain-slicked glass, petrichor mist, and reflective obsidian flacons converge in an evocative luxury perfume campaign.',
    thumbnail: '/assets/portfolio/after-the-rain/thumbnail.webp',
    videoSrc: '/assets/portfolio/after-the-rain/film.mp4',
    featured: false,
    accentColor: '#2D3748',
    fullCaseStudy: {
      client: 'Maison Petrichor Parfums',
      timeline: '1 Week',
      year: '2026',
      challenge: 'Evoke the olfactory sensation of rain on cedarwood through pure visual and auditory atmosphere.',
      solution: 'Leveraged advanced fluid dynamics and photorealistic lighting renders to simulate hyper-detailed precipitation and mist.',
      deliverables: ['Digital Brand Campaign', 'Digital Billboards (4K)', 'Interactive Lookbook'],
      results: ['Over 800k views across digital platforms', 'Fastest pre-order sellout in brand history'],
      techStack: ['3D Fluid Dynamics', 'Spatial Audio Editing', 'DaVinci Color Studio']
    }
  },
  {
    id: 'glaze-study',
    name: 'Glaze Study',
    category: 'graphics',
    categoryLabel: 'Graphic Design',
    tagline: 'Ceramics Monograph & Typography',
    description: 'An tactile editorial design system honoring the unpredictable alchemy of wood-fired stoneware and crystalline glazes.',
    thumbnail: '/assets/portfolio/glaze-study/thumbnail.webp',
    videoSrc: '/assets/portfolio/glaze-study/film.mp4',
    featured: false,
    accentColor: '#8C7853',
    fullCaseStudy: {
      client: 'Studio Kanso Ceramics',
      timeline: '3 Weeks',
      year: '2026',
      challenge: 'Translate the raw, tactile imperfections of ceramic glazes into an authentic digital and print publication.',
      solution: 'Created custom typographic layouts with warm paper tones, micro-details, and high-fidelity texture captures.',
      deliverables: ['Monograph Book Design', 'Exhibition Posters', 'Digital Archival Catalog'],
      results: ['Selected for Tokyo TDC Annual', '1,000 limited edition hardcovers sold out in 4 days'],
      techStack: ['Adobe InDesign', 'Typography Architecture', 'Vector Graphics']
    }
  },
  {
    id: 'third-wave',
    name: 'Third Wave Coffee',
    category: 'websites',
    categoryLabel: 'Website Development',
    tagline: 'Interactive Brew Discovery Engine',
    description: 'An interactive taste-profile engine helping coffee connoisseurs discover their optimal bean roast based on mood and palate.',
    thumbnail: '/assets/portfolio/first-pour/frame-b.webp',
    featured: false,
    accentColor: '#5C3827',
    fullCaseStudy: {
      client: 'Third Wave Coffee',
      timeline: '3 Weeks',
      year: '2026',
      challenge: 'Simplify complex bean origin details into an enjoyable quiz-like discovery experience for casual drinkers.',
      solution: 'Engineered a 4-step visual questionnaire that dynamically maps tasting notes into concrete bean recommendations.',
      deliverables: ['Interactive Web Experience', 'Flavor Profile Visualizer', 'Store Locator Integration'],
      results: ['3.4x average session duration', '41% quiz-to-purchase conversion rate'],
      techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion']
    }
  },
  {
    id: 'postcard-hotel',
    name: 'The Postcard Hotel',
    category: 'uiux',
    categoryLabel: 'UI/UX Design',
    tagline: 'Quiet Luxury Stay Discovery',
    description: 'A serene hospitality interface engineered for slow travel, immersive destination previews, and frictionless suite reservations.',
    thumbnail: '/assets/card-sunset-new.jpg',
    featured: true,
    accentColor: '#B85D19',
    fullCaseStudy: {
      client: 'The Postcard Luxury Hotels',
      timeline: '4 Weeks',
      year: '2026',
      challenge: 'Convey the tranquil unhurried luxury of boutique coastal hideaways on digital screens.',
      solution: 'Subdued color schemes, gentle easing curves, full-bleed scenic photography, and an intuitive calendar booking ribbon.',
      deliverables: ['Full Booking Suite Interface', 'Room Visualizer', 'Concierge Service Chat'],
      results: ['Direct hotel bookings increased by 54%', 'Cart abandonment decreased by 32%'],
      techStack: ['Figma', 'React', 'Tailwind', 'Stripe & Amex SDKs']
    }
  }
];
