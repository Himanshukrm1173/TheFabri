import { Inquiry } from '../models/Inquiry.js';
import { enquiryForm } from './enquiryForm.js';

export const inquiryRouter = enquiryForm(Inquiry, 'FS', ({ service }) => {
  if (typeof service !== 'string' || !service.trim() || service.length > 100 || /[\r\n]/.test(service)) return null;
  return { service: service.trim() };
});
