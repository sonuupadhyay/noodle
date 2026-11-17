import mongoose from 'mongoose';

const DeliverySettlementSchema = new mongoose.Schema({
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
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
  deliveryCount: {
    type: Number,
    required: true
  },
  baseEarningsPaise: {
    type: Number,
    required: true
  },
  incentivesPaise: {
    type: Number,
    default: 0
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

export const DeliverySettlement = mongoose.model('DeliverySettlement', DeliverySettlementSchema);

