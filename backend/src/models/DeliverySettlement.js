import mongoose from 'mongoose';

const DeliverySettlementSchema = new mongoose.Schema({
  settlementId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    required: true,
    index: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  orderNumber: {
    type: String,
    index: true
  },
  deliveryAssignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryAssignment'
  },
  deliveryId: {
    type: String,
    index: true
  },
  settlementBatchId: {
    type: String,
    required: true,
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
  deliveryCount: {
    type: Number,
    default: 1
  },
  baseEarningsPaise: {
    type: Number,
    default: 0
  },
  originalPayablePaise: {
    type: Number,
    default: 0
  },
  incentivesPaise: {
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
  remainingBalancePaise: {
    type: Number,
    default: 0
  },
  paymentMethod: {
    type: String,
    enum: ['NEFT', 'IMPS', 'RTGS', 'UPI', 'BANK_TRANSFER', 'OTHER'],
    default: 'IMPS'
  },
  transactionReference: {
    type: String,
    trim: true,
    index: true
  },
  activeTransactionKey: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  utrNumber: {
    type: String,
    trim: true
  },
  bankReference: {
    type: String,
    trim: true
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  paymentTime: {
    type: String,
    default: ''
  },
  paymentProofUrl: {
    type: String,
    default: ''
  },
  paymentProofPublicId: {
    type: String,
    default: ''
  },
  paymentProofFilename: {
    type: String,
    default: ''
  },
  receiptFileUrl: {
    type: String,
    default: ''
  },
  receiptNumber: {
    type: String,
    index: true
  },
  adminNotes: {
    type: String,
    default: ''
  },
  verificationMode: {
    type: String,
    enum: ['ADMIN_RECORDED_PROOF_SUBMITTED', 'BANK_GATEWAY_VERIFIED'],
    default: 'ADMIN_RECORDED_PROOF_SUBMITTED'
  },
  status: {
    type: String,
    enum: [
      'DRAFT',
      'PENDING_APPROVAL',
      'APPROVED',
      'PROCESSING',
      'PAID',
      'PARTIALLY_PAID',
      'PROCESSED',
      'FAILED',
      'REJECTED',
      'REVERSED'
    ],
    default: 'PAID',
    index: true
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  submittedByName: {
    type: String,
    default: 'Super Admin'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  settledAt: Date,
  reversalDetails: {
    reversedAt: Date,
    reversedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reversedByName: String,
    reason: String,
    replacementSettlementId: String
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    changedBy: String,
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String
  }]
}, {
  timestamps: true
});

DeliverySettlementSchema.index({ deliveryPartner: 1, createdAt: -1 });
DeliverySettlementSchema.index({ order: 1, status: 1 });

export const DeliverySettlement = mongoose.model('DeliverySettlement', DeliverySettlementSchema);

