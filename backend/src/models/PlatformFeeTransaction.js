import mongoose from 'mongoose';

const PlatformFeeTransactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    unique: true,
    index: true
  },
  orderNumber: {
    type: String,
    required: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  configVersion: {
    type: Number,
    default: 1
  },
  appliedSource: {
    type: String,
    enum: ['GLOBAL_CONFIG', 'VENDOR_OVERRIDE', 'WAIVED', 'LEGACY'],
    default: 'GLOBAL_CONFIG'
  },
  appliedMode: {
    type: String,
    enum: ['FIXED', 'PERCENTAGE', 'HYBRID'],
    default: 'FIXED'
  },
  feePercent: {
    type: Number,
    default: 0
  },
  fixedPaise: {
    type: Number,
    default: 0
  },
  originalOrderValuePaise: {
    type: Number,
    required: true
  },
  platformFeePaise: {
    type: Number,
    required: true,
    default: 0
  },
  gstPercent: {
    type: Number,
    default: 0
  },
  gstAmountPaise: {
    type: Number,
    default: 0
  },
  finalFeePaise: {
    type: Number,
    required: true,
    default: 0
  },
  refundAdjustedPaise: {
    type: Number,
    default: 0
  },
  refundGstAdjustedPaise: {
    type: Number,
    default: 0
  },
  netFeePaise: {
    type: Number,
    default: 0
  },
  waivedReason: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['CAPTURED', 'WAIVED', 'PARTIALLY_REFUNDED', 'REFUNDED'],
    default: 'CAPTURED',
    index: true
  },
  journalId: {
    type: String
  },
  calculatedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

export const PlatformFeeTransaction = mongoose.model('PlatformFeeTransaction', PlatformFeeTransactionSchema);
