import mongoose from 'mongoose';

const LiveTrainSnapshotSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true,
    index: true
  },
  journeyDate: {
    type: String,
    required: true,
    index: true
  },
  version: {
    type: String,
    enum: ['V1', 'V2'],
    default: 'V1',
    index: true
  },
  currentStation: {
    type: String
  },
  previousStation: {
    type: String
  },
  nextStation: {
    type: String
  },
  delayMinutes: {
    type: Number,
    default: 0
  },
  statusNote: {
    type: String
  },
  lastApiUpdate: {
    type: String
  },
  isFresh: {
    type: Boolean,
    default: true
  },
  snapshotData: {
    type: mongoose.Schema.Types.Mixed
  },
  cachedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 60 * 60 * 24 * 7 } // Retain live snapshots for 7 days for audit & fallback
  }
}, {
  timestamps: true
});

LiveTrainSnapshotSchema.index({ trainNumber: 1, journeyDate: 1, version: 1 }, { unique: true });

export const LiveTrainSnapshot = mongoose.model('LiveTrainSnapshot', LiveTrainSnapshotSchema);
