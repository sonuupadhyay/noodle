import mongoose from 'mongoose';

const TrainOperationalEventSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true,
    index: true
  },
  trainName: {
    type: String,
    default: ''
  },
  eventType: {
    type: String,
    enum: [
      'ARRIVAL',
      'DEPARTURE',
      'STATION_HALT',
      'PLATFORM_CHANGE',
      'DELAY',
      'DIVERTED',
      'CANCELLED',
      'PARTIALLY_CANCELLED',
      'RESCHEDULED',
      'SHORT_TERMINATED',
      'SHORT_ORIGINATED',
      'SCHEDULE_CHANGE'
    ],
    required: true,
    index: true
  },
  stationCode: {
    type: String,
    uppercase: true,
    default: '',
    index: true
  },
  stationName: {
    type: String,
    default: ''
  },
  affectedStations: [{
    type: String,
    uppercase: true
  }],
  delayMinutes: {
    type: Number,
    default: 0
  },
  effectiveDate: {
    type: String, // DD-MM-YYYY or YYYY-MM-DD
    default: '',
    index: true
  },
  reason: {
    type: String,
    default: ''
  },
  source: {
    type: String,
    default: 'RAILKIT'
  },
  eventTime: {
    type: Date,
    default: Date.now,
    index: true
  },
  rawPayload: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

TrainOperationalEventSchema.index({ trainNumber: 1, eventType: 1, eventTime: -1 });
TrainOperationalEventSchema.index({ effectiveDate: 1, eventType: 1 });

export const TrainOperationalEvent = mongoose.model('TrainOperationalEvent', TrainOperationalEventSchema);
