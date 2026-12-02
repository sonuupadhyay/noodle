import mongoose from 'mongoose';

const RefundSchema = new mongoose.Schema({
  refundId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  orderNumber: {
    type: String,
    index: true
  },
  payment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  refundType: {
    type: String,
    enum: ['FULL', 'PARTIAL'],
    default: 'FULL'
  },
  amountPaise: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'PROCESSED', 'REJECTED', 'FAILED'],
    default: 'PENDING',
    index: true
  },
  eligibilityChecked: {
    type: Boolean,
    default: true
  },
  eligibilityNote: String,
  gatewayRefundId: String,
  refundReference: String,
  refundProofUrl: String,
  refundProofFilename: String,
  rejectionReason: String,
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: Date,
  auditLog: [{
    action: String,
    actorName: String,
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: String
  }]
}, {
  timestamps: true
});

export const Refund = mongoose.model('Refund', RefundSchema);

