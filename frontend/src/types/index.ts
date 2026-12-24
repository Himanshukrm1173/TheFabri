export interface ServiceItem {
  id: string;
  title: string;
  shortDesc: string;
  category: string;
  features: string[];
  startingPrice: string;
  timelines?: { label: string; duration: string }[];
  note?: string;
  iconName: string;
}
