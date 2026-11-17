import mongoose from 'mongoose';

const StationSchema = new mongoose.Schema({
  stationCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },
  stationName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] } // [lng, lat]
  },
  isActive: {
    type: Boolean,
    default: true
  },
  platforms: {
    type: Number,
    default: 5
  }
}, {
  timestamps: true
});

StationSchema.index({ 'location': '2dsphere' });

export const Station = mongoose.model('Station', StationSchema);

