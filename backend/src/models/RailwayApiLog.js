import mongoose from 'mongoose';

const RailwayApiLogSchema = new mongoose.Schema({
  serviceName: {
    type: String,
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
    default: 'RAILKIT',
    index: true
  },
  isMock: {
    type: Boolean,
    default: false
  },
  endpoint: {
    type: String,
    required: true
  },
  httpStatus: {
    type: Number,
    required: true
  },
  success: {
    type: Boolean,
    default: true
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
  cacheHit: {
    type: Boolean,
    default: false,
    index: true
  },
  trainNumber: {
    type: String,
    index: true
  },
  requestOrigin: {
    type: String,
    default: 'API'
  },
  apiCallCount: {
    type: Number,
    default: 1
  },
  requestCategory: {
    type: String,
    default: 'GENERAL',
    index: true
  },
  retryCount: {
    type: Number,
    default: 0
  },
  isTimeout: {
    type: Boolean,
    default: false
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

