export type ProjectCategory = 'all' | 'websites' | 'video' | 'graphics' | 'uiux' | 'branding';

export interface Project {
  id: string;
  name: string;
  category: ProjectCategory;
  categoryLabel: string;
  tagline: string;
  description: string;
  fullCaseStudy?: {
    client: string;
    timeline: string;
    year: string;
    challenge: string;
    solution: string;
    results: string[];
    deliverables: string[];
    techStack: string[];
  };
  thumbnail: string;
  videoSrc?: string;
  featured?: boolean;
  liveUrl?: string;
  accentColor?: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  category: string;
  features: string[];
  startingPrice: string;
  accentBadge: string;
  colSpan?: string;
  iconName: string;
}

export interface PricingPlan {
  id: string;
  name: string;
  tagline: string;
  priceInr: string;
  priceUsd: string;
  duration: string;
  popular?: boolean;
  features: string[];
  deliverables: string[];
  idealFor: string;
}

export interface InquiryFormData {
  name: string;
  replyContact: string;
  company: string;
  service: string;
  budget: string;
  description: string;
  timeline: string;
}
