import mongoose from 'mongoose';

const PaymentApiLogSchema = new mongoose.Schema({
  action: {
    type: String,
    enum: ['CREATE_ORDER', 'VERIFY_PAYMENT', 'WEBHOOK', 'REFUND'],
    required: true
  },
  gateway: {
    type: String,
    default: 'RAZORPAY_MOCK'
  },
  correlationId: {
    type: String,
    required: true,
    index: true
  },
  httpStatus: {
    type: Number,
    required: true
  },
  responseTimeMs: {
    type: Number,
    required: true
  },
  maskedPayload: {
    type: mongoose.Schema.Types.Mixed
  },
  isSuccess: {
    type: Boolean,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 30 // TTL 30 days
  }
}, {
  timestamps: true
});

export const PaymentApiLog = mongoose.model('PaymentApiLog', PaymentApiLogSchema);

