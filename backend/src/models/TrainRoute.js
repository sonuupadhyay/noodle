import mongoose from 'mongoose';

const TrainRouteSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true,
    index: true
  },
  stationCode: {
    type: String,
    required: true,
    uppercase: true,
    index: true
  },
  stationName: {
    type: String,
    required: true
  },
  sequence: {
    type: Number,
    required: true
  },
  scheduledArrival: {
    type: String, // HH:mm or 'START'
    required: true
  },
  scheduledDeparture: {
    type: String, // HH:mm or 'DEST'
    required: true
  },
  dayOffset: {
    type: Number,
    default: 0
  },
  haltMinutes: {
    type: Number,
    default: 2
  },
  distanceKm: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

TrainRouteSchema.index({ trainNumber: 1, sequence: 1 });
TrainRouteSchema.index({ trainNumber: 1, stationCode: 1 }, { unique: true });

export const TrainRoute = mongoose.model('TrainRoute', TrainRouteSchema);

