import mongoose from 'mongoose';

const DeliveryAssignmentSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    required: true,
    index: true
  },
  city: {
    type: String,
    default: '',
    index: true
  },
  pincode: {
    type: String,
    default: '',
    index: true
  },
  status: {
    type: String,
    enum: ['OFFERED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'COMPLETED', 'CANCELLED'],
    default: 'OFFERED',
    index: true
  },
  payoutPaise: {
    type: Number,
    default: 3500 // ₹35
  },
  deliveryCharge: {
    type: Number,
    default: 0
  },
  partnerEarning: {
    type: Number,
    default: 0
  },
  partnerEarningPaise: {
    type: Number,
    default: 0
  },
  settlementStatus: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'PARTIALLY_SETTLED', 'SETTLED', 'FAILED'],
    default: 'PENDING'
  },
  completedAt: {
    type: Date
  },
  offeredAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true
  },
  respondedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  }
}, {
  timestamps: true
});

DeliveryAssignmentSchema.index({ deliveryPartner: 1, status: 1 });

export const DeliveryAssignment = mongoose.model('DeliveryAssignment', DeliveryAssignmentSchema);

