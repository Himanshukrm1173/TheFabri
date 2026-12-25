import mongoose from 'mongoose';

// _id is the client's request UUID. A separate studio collection keeps new
// briefs away from older backends that can list the legacy collection.
export const enquiryFields = {
  _id: String,
  receipt: String,
  createdAt: Date,
  name: String,
  phone: String,
  email: String,
  deliveryDate: String,
  message: String,
  termsVersion: String, photoPreference: String, kind: String, method: String, service: String,
  emailCopy: { type: String, enum: ['unavailable', 'pending', 'accepted', 'failed'] },
};

const inquirySchema = new mongoose.Schema({
  ...enquiryFields,
  status: { type: String, default: 'new' },
}, { collection: 'studio_inquiries', bufferCommands: false, versionKey: false });

export const Inquiry = mongoose.model('Inquiry', inquirySchema);
