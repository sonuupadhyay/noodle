import mongoose from 'mongoose';

const PlatformFeeConfigSchema = new mongoose.Schema({
  version: {
    type: Number,
    required: true,
    default: 1
  },
  mode: {
    type: String,
    enum: ['FIXED', 'PERCENTAGE', 'HYBRID'],
    default: 'FIXED',
    required: true
  },
  fixedPaise: {
    type: Number,
    default: 0,
    min: 0
  },
  percentRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  effectiveDate: {
    type: Date,
    default: Date.now
  },
  effectiveUntil: {
    type: Date
  },
  minOrderPaiseForFee: {
    type: Number,
    default: 0,
    min: 0
  },
  waiveAboveOrderPaise: {
    type: Number,
    default: 0,
    min: 0
  },
  gstApplicable: {
    type: Boolean,
    default: false
  },
  gstPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 28
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  auditReason: {
    type: String,
    default: 'Global platform fee configuration'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedByName: {
    type: String,
    default: 'Super Admin'
  }
}, {
  timestamps: true
});

PlatformFeeConfigSchema.index({ isActive: 1, version: -1 });

export const PlatformFeeConfig = mongoose.model('PlatformFeeConfig', PlatformFeeConfigSchema);
