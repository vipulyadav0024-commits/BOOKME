import mongoose from 'mongoose';

const emailOtpSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  purpose: { type: String, enum: ['registration', 'booking'], required: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, default: Date.now },
  // Mongo removes the document automatically once this date passes.
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

emailOtpSchema.index({ email: 1, purpose: 1 }, { unique: true });

export default mongoose.model('EmailOtp', emailOtpSchema);
