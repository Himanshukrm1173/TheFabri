import mongoose from 'mongoose';
import { enquiryFields } from './Inquiry.js';

const giftOrderSchema = new mongoose.Schema({
  ...enquiryFields,
  occasion: String,
  packageId: String,
  priceINR: Number,
  startingPrice: Boolean,
}, { collection: 'gift_orders', bufferCommands: false, versionKey: false });

export const GiftOrder = mongoose.model('GiftOrder', giftOrderSchema);
