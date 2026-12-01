import mongoose from 'mongoose';

const TrainHistoricalPerformanceSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true,
    index: true
  },
  trainName: {
    type: String,
    default: ''
  },
  journeyDate: {
    type: String, // DD-MM-YYYY
    required: true,
    index: true
  },
  recordedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  delayMinutes: {
    type: Number,
    default: 0
  },
  maxDelayMinutes: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['ON_TIME', 'DELAYED', 'CANCELLED', 'DIVERTED', 'RESCHEDULED'],
    default: 'ON_TIME'
  },
  scheduledDeparture: {
    type: String,
    default: ''
  },
  actualDeparture: {
    type: String,
    default: ''
  },
  scheduledArrival: {
    type: String,
    default: ''
  },
  actualArrival: {
    type: String,
    default: ''
  },
  stationDelays: [{
    stationCode: String,
    stationName: String,
    scheduledArrival: String,
    actualArrival: String,
    scheduledDeparture: String,
    actualDeparture: String,
    delayMinutes: Number
  }],
  source: {
    type: String,
    default: 'RAILKIT_SNAPSHOT'
  }
}, {
  timestamps: true
});

TrainHistoricalPerformanceSchema.index({ trainNumber: 1, journeyDate: 1 }, { unique: true });

export const TrainHistoricalPerformance = mongoose.model('TrainHistoricalPerformance', TrainHistoricalPerformanceSchema);
