import mongoose from 'mongoose';

const PaymentSchema = new mongoose.Schema({
  transactionId: {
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
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amountPaise: {
    type: Number,
    required: true
  },
  refundedAmountPaise: {
    type: Number,
    default: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  gateway: {
    type: String,
    enum: ['RAZORPAY', 'CASHFREE', 'PHONEPE', 'RAZORPAY_MOCK'],
    default: 'RAZORPAY_MOCK'
  },
  gatewayOrderId: String,
  gatewayPaymentId: String,
  signature: String,
  method: {
    type: String,
    enum: ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'MOCK'],
    default: 'UPI'
  },
  status: {
    type: String,
    enum: ['CREATED', 'AUTHORIZED', 'CAPTURED', 'PENDING', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'],
    default: 'CREATED',
    index: true
  },
  refundStatus: {
    type: String,
    enum: ['NONE', 'PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
    default: 'NONE'
  },
  errorMessage: String,
  idempotencyKey: {
    type: String,
    unique: true,
    sparse: true
  }
}, {
  timestamps: true
});

export const Payment = mongoose.model('Payment', PaymentSchema);

