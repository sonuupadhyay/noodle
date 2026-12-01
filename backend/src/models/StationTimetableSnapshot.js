import mongoose from 'mongoose';

const StationTimetableSnapshotSchema = new mongoose.Schema({
  stationCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    index: true
  },
  stationName: {
    type: String,
    default: ''
  },
  source: {
    type: String,
    default: 'RAILKIT'
  },
  trains: [{
    type: mongoose.Schema.Types.Mixed
  }],
  summary: {
    type: String,
    default: ''
  },
  cachedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true
  }
}, {
  timestamps: true
});

export const StationTimetableSnapshot = mongoose.model('StationTimetableSnapshot', StationTimetableSnapshotSchema);
