import mongoose from 'mongoose';

const TrainInformationCacheSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  trainName: {
    type: String,
    index: true
  },
  trainNameHindi: {
    type: String
  },
  trainType: {
    type: String
  },
  sourceStation: {
    type: String,
    index: true
  },
  destinationStation: {
    type: String,
    index: true
  },
  operatingDays: [{
    type: String
  }],
  schedule: [{
    type: mongoose.Schema.Types.Mixed
  }],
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
    index: true // Preserved indefinitely as evergreen archive fallback
  }
}, {
  timestamps: true
});

export const TrainInformationCache = mongoose.model('TrainInformationCache', TrainInformationCacheSchema);
