import mongoose from 'mongoose';

const OtpRequestSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true
  },
  hashedOtp: {
    type: String,
    required: true
  },
  devOtp: {
    type: String // only present in non-production for verification
  },
  purpose: {
    type: String,
    enum: ['LOGIN', 'REGISTRATION', 'PASSWORD_RESET', 'PICKUP_VERIFICATION', 'DELIVERY_VERIFICATION'],
    default: 'LOGIN'
  },
  attempts: {
    type: Number,
    default: 0
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0 // Automatically deleted by MongoDB TTL index when expiresAt passes
  }
}, {
  timestamps: true
});

export const OtpRequest = mongoose.model('OtpRequest', OtpRequestSchema);

