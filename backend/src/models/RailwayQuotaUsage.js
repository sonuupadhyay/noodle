import mongoose from 'mongoose';

const RailwayQuotaUsageSchema = new mongoose.Schema({
  provider: {
    type: String,
    required: true,
    unique: true,
    default: 'RAILKIT'
  },
  monthlyLimit: {
    type: Number,
    default: 50
  },
  monthlyUsage: {
    type: Number,
    default: 0
  },
  dailyUsage: {
    type: Number,
    default: 0
  },
  dailyResetDate: {
    type: String,
    default: ''
  },
  isExhausted: {
    type: Boolean,
    default: false
  },
  lastExhaustedAt: {
    type: Date,
    default: null
  },
  cooldownMs: {
    type: Number,
    default: 3600000
  },
  lastError: {
    type: String,
    default: ''
  },
  healthStatus: {
    type: String,
    enum: ['CONNECTED', 'DEGRADED', 'OFFLINE', 'RATE_LIMITED', 'AUTH_ERROR'],
    default: 'CONNECTED'
  },
  lastHealthCheckAt: {
    type: Date,
    default: null
  },
  lastLatencyMs: {
    type: Number,
    default: 0
  },
  lastSuccessfulSyncAt: {
    type: Date,
    default: null
  },
  billingPeriodKey: {
    type: String,
    default: ''
  },
  internalResetHistory: [{
    resetAt: Date,
    adminId: mongoose.Schema.Types.ObjectId,
    adminName: String,
    probeStatus: String
  }]
}, {
  timestamps: true
});

export const RailwayQuotaUsage = mongoose.model('RailwayQuotaUsage', RailwayQuotaUsageSchema);
