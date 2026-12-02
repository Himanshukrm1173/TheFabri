import type { ServiceItem } from '../types';
import { clipPrice, fullAdPrice, starterWebsitePrice } from './approvedOffers';

export const servicesData: ServiceItem[] = [
  {
    id: 'web-dev',
    title: 'Websites',
    shortDesc: 'Start with a one-page Starter Website or enquire about a custom multi-page site.',
    fullDesc: 'Choose one of our layouts or bring your own. Both options use the same Starter Website starting price. Domain and hosting are separate. You’ll meet the people designing and coding your site. We’ll talk through what you need, write the copy, and build it for you.',
    category: 'Design & Development',
    startingPrice: 'From ' + starterWebsitePrice,
    accentBadge: 'Starter or custom',
    iconName: 'Globe',
    features: ['Copy, design and development', 'A layout adapted to your brand', 'Files handover or launch on your chosen hosting, as agreed'],
  },
  {
    id: 'ai-video',
    title: 'AI Videos',
    shortDesc: 'From a short product clip to a scripted ad for your next launch.',
    fullDesc: 'Our starting offer is a 10-second motion clip made from one product photo. Tell us if you need a scripted product ad, extra versions or a wider campaign so we can quote the scope.',
    category: 'Product & Campaign',
    startingPrice: 'From ' + clipPrice,
    accentBadge: 'Product clips and ads',
    iconName: 'Film',
    features: ['10-second product clip from one photo', 'Full AI product ads from ' + fullAdPrice + ' after enquiry'],
  },
  {
    id: 'ai-automation',
    title: 'Chatbots',
    shortDesc: 'Answer FAQs, suggest the right service and let visitors tell you about their projects.',
    fullDesc: 'A website chatbot can guide visitors to the right information and help them start an enquiry. Try the assistant on this site to see how it works.',
    category: 'Website Assistant',
    startingPrice: 'Quote after enquiry',
    accentBadge: 'Try our chatbot',
    iconName: 'Cpu',
    features: ['Answers based on your approved information', 'Service recommendations', 'Project brief handoff'],
  },
];
