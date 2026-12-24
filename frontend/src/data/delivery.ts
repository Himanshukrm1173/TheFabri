import delivery from '../../../backend/src/delivery.json';

export { delivery };

export const websiteTimelines = [
  { label: 'Simple website', duration: delivery.simpleWebsite },
  { label: 'Custom website', duration: delivery.customWebsite },
];

export const videoTimeline = { label: 'AI video', duration: delivery.aiVideo };
