import mongoose from 'mongoose';

const VendorFeeOverrideSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    unique: true,
    index: true
  },
  vendorName: {
    type: String,
    required: true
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
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  reason: {
    type: String,
    default: ''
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

export const VendorFeeOverride = mongoose.model('VendorFeeOverride', VendorFeeOverrideSchema);
