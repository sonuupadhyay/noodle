import mongoose from 'mongoose';

const RailwaySearchHistorySchema = new mongoose.Schema({
  query: {
    type: String,
    required: true,
    index: true
  },
  searchType: {
    type: String,
    enum: ['TRAIN', 'STATION', 'PNR', 'BETWEEN_STATIONS', 'TIMETABLE', 'LIVE_BOARD'],
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  sourceStation: {
    type: String
  },
  destinationStation: {
    type: String
  },
  resultsCount: {
    type: Number,
    default: 0
  },
  success: {
    type: Boolean,
    default: true
  },
  ip: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 30 // TTL 30 days
  }
}, {
  timestamps: true
});

export const RailwaySearchHistory = mongoose.model('RailwaySearchHistory', RailwaySearchHistorySchema);
