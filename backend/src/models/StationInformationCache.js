import mongoose from 'mongoose';

const StationInformationCacheSchema = new mongoose.Schema({
  stationCode: {
    type: String,
    required: true,
    unique: true,
    index: true,
    uppercase: true
  },
  stationName: {
    type: String,
    required: true,
    index: true
  },
  city: {
    type: String,
    index: true
  },
  state: {
    type: String
  },
  category: {
    type: String
  },
  platforms: {
    type: mongoose.Schema.Types.Mixed
  },
  coordinates: {
    lat: Number,
    lon: Number
  },
  amenities: {
    type: mongoose.Schema.Types.Mixed
  },
  rawData: {
    type: mongoose.Schema.Types.Mixed
  },
  cachedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true // Preserved indefinitely as evergreen station archive fallback
  }
}, {
  timestamps: true
});

export const StationInformationCache = mongoose.model('StationInformationCache', StationInformationCacheSchema);
