import mongoose from 'mongoose';

const VendorSettlementSchema = new mongoose.Schema({
  settlementId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  orderIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  }],
  settlementBatchId: {
    type: String,
    index: true
  },
  periodStart: {
    type: Date,
    default: Date.now
  },
  periodEnd: {
    type: Date,
    default: Date.now
  },
  orderCount: {
    type: Number,
    default: 0
  },
  grossSalesPaise: {
    type: Number,
    default: 0
  },
  commissionDeductedPaise: {
    type: Number,
    default: 0
  },
  refundAdjustmentsPaise: {
    type: Number,
    default: 0
  },
  otherAdjustmentsPaise: {
    type: Number,
    default: 0
  },
  netEarningsPaise: {
    type: Number,
    default: 0
  },
  netPayablePaise: {
    type: Number,
    required: true
  },
  paidAmountPaise: {
    type: Number,
    default: 0
  },
  pendingAmountPaise: {
    type: Number,
    default: 0
  },
  paymentMethod: {
    type: String,
    enum: ['NEFT', 'RTGS', 'IMPS', 'UPI', 'BANK_TRANSFER', 'OTHER'],
    default: 'IMPS'
  },
  transactionReference: {
    type: String,
    trim: true
  },
  utrNumber: {
    type: String,
    trim: true
  },
  bankLastFour: {
    type: String,
    trim: true
  },
  paymentProofUrl: {
    type: String
  },
  paymentProofPublicId: {
    type: String
  },
  paymentProofFilename: {
    type: String
  },
  paymentRemarks: {
    type: String,
    default: ''
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'PAID', 'PARTIALLY_PAID', 'FAILED', 'ON_HOLD', 'REVERSED', 'APPROVED', 'PROCESSED'],
    default: 'PAID',
    index: true
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  settlementReceiptNumber: {
    type: String,
    index: true
  },
  auditLog: [{
    action: String,
    adminName: String,
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: String,
    previousStatus: String,
    newStatus: String
  }]
}, {
  timestamps: true
});

VendorSettlementSchema.index({ vendor: 1, createdAt: -1 });

export const VendorSettlement = mongoose.model('VendorSettlement', VendorSettlementSchema);
