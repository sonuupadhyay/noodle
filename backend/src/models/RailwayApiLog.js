import mongoose from 'mongoose';

const RailwayApiLogSchema = new mongoose.Schema({
  serviceName: {
    type: String,
    enum: ['PNR_STATUS', 'TRAIN_SEARCH', 'TRAIN_SCHEDULE', 'STATION_SEARCH', 'LIVE_RUNNING_STATUS'],
    required: true,
    index: true
  },
  correlationId: {
    type: String,
    required: true,
    index: true
  },
  provider: {
    type: String,
    default: 'ROUNDPAY'
  },
  isMock: {
    type: Boolean,
    default: true
  },
  endpoint: {
    type: String,
    required: true
  },
  httpStatus: {
    type: Number,
    required: true
  },
  responseTimeMs: {
    type: Number,
    required: true
  },
  requestParamsMasked: {
    type: mongoose.Schema.Types.Mixed
  },
  errorCode: {
    type: String
  },
  errorMessage: {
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

export const RailwayApiLog = mongoose.model('RailwayApiLog', RailwayApiLogSchema);

