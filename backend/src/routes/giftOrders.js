import { knowledge } from '../studio/assistant.js';
import { readFileSync } from 'node:fs';
import { GiftOrder } from '../models/GiftOrder.js';
import { enquiryForm } from './enquiryForm.js';

const prices = JSON.parse(readFileSync(new URL('../gift-prices.json', import.meta.url), 'utf8'));
const occasions = new Set([
  'birthday', 'proposal', 'anniversary', 'new-year',
  'friendship', 'farewell', 'festival', 'just-because',
]);

function parseGift({ occasion, packageId }) {
  if (!occasions.has(occasion) || typeof packageId !== 'string' || !Object.hasOwn(prices, packageId)) return null;
  if (packageId === 'proposal-site' && occasion !== 'proposal') return null;
  return { occasion, packageId };
}

export const giftOrderRouter = enquiryForm(GiftOrder, 'FG', parseGift, async ({ packageId }) => ({
  priceINR: (await knowledge())['gift.' + packageId].price,
  startingPrice: packageId === 'custom-site',
}));
