import mongoose from 'mongoose';

const OrderItemSchema = new mongoose.Schema({
  foodItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  pricePaise: {
    type: Number,
    required: true
  },
  mrpPaise: {
    type: Number,
    default: 0
  },
  subtotalPaise: {
    type: Number,
    required: true
  },
  deliveryCharge: {
    type: Number,
    default: 0
  },
  deliveryChargePaise: {
    type: Number,
    default: 0
  },
  specialInstructions: {
    type: String,
    default: ''
  }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    index: true
  },
  trainNumber: {
    type: String,
    required: true,
    index: true
  },
  trainName: {
    type: String,
    required: true
  },
  pnrNumber: {
    type: String,
    index: true,
    default: ''
  },
  boardingStation: {
    type: String,
    default: ''
  },
  destinationStation: {
    type: String,
    default: ''
  },
  deliveryStationCode: {
    type: String,
    required: true,
    uppercase: true,
    index: true
  },
  deliveryStationName: {
    type: String,
    required: true
  },
  coach: {
    type: String,
    required: true
  },
  seat: {
    type: String,
    required: true
  },
  passengerName: {
    type: String,
    required: true
  },
  passengerPhone: {
    type: String,
    required: true
  },
  alternatePhone: {
    type: String
  },
  journeyDate: {
    type: Date,
    required: true
  },
  expectedArrival: {
    type: String
  },
  scheduledArrival: {
    type: String
  },
  expectedPlatformArrival: {
    type: String,
    default: ''
  },
  currentDelayMinutes: {
    type: Number,
    default: 0
  },
  items: [OrderItemSchema],
  pricing: {
    mrpPaise: { type: Number, default: 0 },
    itemDiscountPaise: { type: Number, default: 0 },
    couponDiscountPaise: { type: Number, default: 0 },
    totalDiscountPaise: { type: Number, default: 0 },
    subtotalPaise: { type: Number, default: 0 },
    foodSubtotalPaise: { type: Number, required: true },
    platformCommissionPercent: { type: Number, default: 20 },
    platformCommissionPaise: { type: Number, required: true },
    vendorPayablePaise: { type: Number, required: true },
    deliveryFeePaise: { type: Number, default: 5000 },
    deliveryPartnerPayablePaise: { type: Number, default: 3500 },
    platformFeePaise: { type: Number, default: 0 },
    feeGstPaise: { type: Number, default: 0 },
    platformFeeSnapshot: {
      configVersion: { type: Number, default: 1 },
      appliedSource: { type: String, default: 'GLOBAL_CONFIG' },
      appliedMode: { type: String, default: 'FIXED' },
      feePercent: { type: Number, default: 0 },
      fixedPaise: { type: Number, default: 0 },
      originalOrderValuePaise: { type: Number, default: 0 },
      platformFeePaise: { type: Number, default: 0 },
      gstApplicable: { type: Boolean, default: false },
      gstPercent: { type: Number, default: 0 },
      gstAmountPaise: { type: Number, default: 0 },
      finalFeePaise: { type: Number, default: 0 },
      waivedReason: { type: String, default: '' },
      calculatedAt: { type: Date }
    },
    taxPaise: { type: Number, default: 0 },
    discountPaise: { type: Number, default: 0 },
    totalPayablePaise: { type: Number, required: true }
  },
  orderStatus: {
    type: String,
    enum: [
      'ORDER_PLACED',
      'PAYMENT_PENDING',
      'PAYMENT_CONFIRMED',
      'VENDOR_ACCEPTED',
      'PREPARING',
      'COOKING',
      'PACKED',
      'READY_FOR_PICKUP',
      'ASSIGNED_TO_DELIVERY_PARTNER',
      'PICKED_UP',
      'IN_TRANSIT',
      'ARRIVED_AT_STATION',
      'DELIVERED',
      'VENDOR_REJECTED',
      'CANCELLED',
      'DELIVERY_FAILED',
      'REFUND_INITIATED',
      'REFUND_PENDING',
      'REFUNDED',
      'ESCALATED'
    ],
    default: 'ORDER_PLACED',
    index: true
  },
  statusHistory: [{
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    changedBy: { type: String, default: 'SYSTEM' },
    note: { type: String, default: '' }
  }],
  deliveryOTP: {
    code: { type: String, select: false },
    devDisplayOtp: { type: String }, // For development and demo verification
    attemptCount: { type: Number, default: 0 },
    verifiedAt: { type: Date },
    isVerified: { type: Boolean, default: false }
  },
  vendorPickupOTP: {
    code: { type: String, select: false },
    devDisplayOtp: { type: String },
    verifiedAt: { type: Date },
    isVerified: { type: Boolean, default: false }
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'PENDING',
    index: true
  },
  payment: {
    gateway: { type: String, default: 'RAZORPAY_MOCK' },
    transactionId: String,
    paidAt: Date
  },
  refund: {
    refundId: String,
    amountPaise: Number,
    reason: String,
    status: String,
    processedAt: Date
  },
  cancellationReason: String,
  rejectionReason: String,
  deliveryFailureReason: String,
  deliveryNotes: String,
  deliveryChargeTotal: { type: Number, default: 0 },
  deliveryChargeTotalPaise: { type: Number, default: 0 },
  deliveryFeeBreakdown: [{
    foodItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem' },
    name: String,
    quantity: Number,
    perItemDeliveryChargePaise: Number,
    totalDeliveryChargePaise: Number,
    applicableDeliveryChargePaise: Number
  }],
  deliveryPartnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner'
  },
  deliveryEarning: { type: Number, default: 0 },
  deliveryEarningPaise: { type: Number, default: 0 },
  deliveryPaidPaise: { type: Number, default: 0 },
  deliverySettlementStatus: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'PARTIALLY_SETTLED', 'SETTLED', 'FAILED'],
    default: 'PENDING'
  },
  deliverySettlementId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliverySettlement'
  },
  deliveryEarningsCredited: {
    type: Boolean,
    default: false
  },
  vendorSettlementStatus: {
    type: String,
    enum: ['PENDING', 'SETTLED', 'PARTIALLY_SETTLED', 'FAILED'],
    default: 'PENDING',
    index: true
  },
  vendorSettlementId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VendorSettlement'
  }
}, {
  timestamps: true
});

OrderSchema.index({ customer: 1, createdAt: -1 });
OrderSchema.index({ vendor: 1, orderStatus: 1 });
OrderSchema.index({ deliveryPartner: 1, orderStatus: 1 });
OrderSchema.index({ deliveryStationCode: 1, journeyDate: 1 });

export const Order = mongoose.model('Order', OrderSchema);

