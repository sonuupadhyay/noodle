import mongoose from 'mongoose';

const VendorSettlementSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  settlementBatchId: {
    type: String,
    required: true,
    index: true
  },
  periodStart: {
    type: Date,
    required: true
  },
  periodEnd: {
    type: Date,
    required: true
  },
  orderCount: {
    type: Number,
    required: true
  },
  grossSalesPaise: {
    type: Number,
    required: true
  },
  commissionDeductedPaise: {
    type: Number,
    required: true
  },
  netPayablePaise: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PROCESSED', 'REJECTED'],
    default: 'PENDING_APPROVAL',
    index: true
  },
  utrNumber: String,
  bankReference: String,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  settledAt: Date
}, {
  timestamps: true
});

export const VendorSettlement = mongoose.model('VendorSettlement', VendorSettlementSchema);

