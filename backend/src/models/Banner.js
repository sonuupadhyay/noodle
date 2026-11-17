import mongoose from 'mongoose';

const BannerSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  subtitle: {
    type: String,
    default: ''
  },
  imageUrl: {
    type: String,
    required: true
  },
  targetUrl: {
    type: String,
    default: '/explore'
  },
  targetAudience: {
    type: String,
    enum: ['ALL', 'NEW_USERS', 'FESTIVAL_SPECIAL', 'PREMIUM'],
    default: 'ALL'
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export const Banner = mongoose.model('Banner', BannerSchema);

