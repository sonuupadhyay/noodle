import mongoose from 'mongoose';

const PaymentSchema = new mongoose.Schema({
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
    enum: ['CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'],
    default: 'CREATED',
    index: true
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

