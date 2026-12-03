import mongoose from 'mongoose';

const OrderItemSchema = new mongoose.Schema({
  foodItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem',
    required: true
  },
  name: { type: String, required: true },
  categoryName: String,
  image: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPricePaise: { type: Number, required: true },
  totalPricePaise: { type: Number, required: true },
  customizations: [{
    groupTitle: String,
    optionName: String,
    extraPricePaise: { type: Number, default: 0 }
  }],
  specialInstructions: String,
  jainTags: {
    noOnion: Boolean,
    noGarlic: Boolean,
    noRootVeg: Boolean,
    pureJain: Boolean
  }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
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

  // Home Delivery Address Snapshot
  deliveryAddressId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryAddress'
  },
  deliveryAddress: {
    label: { type: String, default: 'Home' },
    recipientName: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    apartment: { type: String, default: '' },
    landmark: { type: String, default: '' },
    locality: { type: String, required: true },
    city: { type: String, required: true, index: true },
    state: { type: String, default: '' },
    pincode: { type: String, required: true, index: true },
    deliveryInstructions: { type: String, default: '' },
    coordinates: { type: [Number], default: undefined } // [lng, lat]
  },
  estimatedDeliveryMinutes: {
    type: Number,
    default: 35
  },
  estimatedDeliveryAt: {
    type: Date
  },
  distanceKm: {
    type: Number,
    default: null
  },

  // Items
  items: [OrderItemSchema],

  // Pricing Breakdown (All values in Paise)
  pricing: {
    mrpPaise: { type: Number, default: 0 },
    itemDiscountPaise: { type: Number, default: 0 },
    foodSubtotalPaise: { type: Number, required: true },
    packagingFeePaise: { type: Number, default: 0 },
    platformFeePaise: { type: Number, default: 0 },
    platformFeeBasePaise: { type: Number, default: 0 },
    platformFeeGstPaise: { type: Number, default: 0 },
    platformFeeRuleApplied: { type: String, default: 'DEFAULT' },
    deliveryFeePaise: { type: Number, default: 0 },
    discountPaise: { type: Number, default: 0 },
    couponCode: String,
    taxPaise: { type: Number, default: 0 },
    foodGstPaise: { type: Number, default: 0 },
    deliveryGstPaise: { type: Number, default: 0 },
    commissionGstPaise: { type: Number, default: 0 },
    totalGstPaise: { type: Number, default: 0 },
    totalPayablePaise: { type: Number, required: true },

    // Financial Splits
    commissionRatePercent: { type: Number, default: 20 },
    platformCommissionPaise: { type: Number, default: 0 },
    vendorEarningPaise: { type: Number, default: 0 },
    deliveryPartnerPayablePaise: { type: Number, default: 3500 },
    platformDeliveryMarginPaise: { type: Number, default: 0 },
    netPlatformEarningsPaise: { type: Number, default: 0 },

    // Snapshot & Metadata
    pricingRuleSnapshot: {
      commissionSource: { type: String, default: 'GLOBAL_DEFAULT' },
      commissionRatePercent: { type: Number, default: 20 },
      vendorSharePercent: { type: Number, default: 80 },
      calculationBasis: { type: String, default: 'ELIGIBLE_FOOD_SUBTOTAL' },
      ruleVersionDate: Date
    },
    deliveryChargeBreakdown: {
      mode: { type: String, default: 'FIXED' },
      baseChargePaise: { type: Number, default: 0 },
      distanceChargePaise: { type: Number, default: 0 },
      zoneAdjustmentPaise: { type: Number, default: 0 },
      finalDeliveryChargePaise: { type: Number, default: 0 },
      partnerShareMode: { type: String, default: 'FULL_FEE' },
      partnerEarningPaise: { type: Number, default: 0 },
      platformMarginPaise: { type: Number, default: 0 },
      reason: String
    },
    taxBreakdown: {
      gstEnabled: { type: Boolean, default: false },
      foodGstPercent: { type: Number, default: 0 },
      platformFeeGstPercent: { type: Number, default: 0 },
      commissionGstPercent: { type: Number, default: 0 },
      deliveryGstPercent: { type: Number, default: 0 },
      foodGstPaise: { type: Number, default: 0 },
      platformFeeGstPaise: { type: Number, default: 0 },
      commissionGstPaise: { type: Number, default: 0 },
      deliveryGstPaise: { type: Number, default: 0 },
      totalTaxPaise: { type: Number, default: 0 },
      taxBasis: { type: String, default: 'EXCLUSIVE' }
    },
    isSettlementFinalized: { type: Boolean, default: false },
    settledAt: Date
  },

  // Order Lifecycle Status
  orderStatus: {
    type: String,
    enum: [
      'PENDING',
      'ORDER_PLACED',
      'PAYMENT_PENDING',
      'PAYMENT_CONFIRMED',
      'CONFIRMED',
      'VENDOR_ACCEPTED',
      'PREPARING',
      'PACKED',
      'READY_FOR_PICKUP',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
      'IN_TRANSIT',
      'DELIVERED',
      'CANCELLED',
      'REJECTED',
      'VENDOR_REJECTED',
      'DELIVERY_FAILED',
      'REFUND_INITIATED',
      'REFUNDED'
    ],
    default: 'ORDER_PLACED',
    index: true
  },

  // Payment Status
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'COD_PENDING', 'COD_COLLECTED'],
    default: 'PENDING',
    index: true
  },
  paymentMethod: {
    type: String,
    enum: ['COD', 'UPI', 'CARD', 'NETBANKING', 'WALLET', 'RAZORPAY'],
    default: 'COD'
  },
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  },

  // Real-time OTP Security
  deliveryOTP: {
    code: { type: String, select: false },
    devDisplayOtp: { type: String },
    attemptCount: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    verifiedAt: Date
  },
  vendorPickupOTP: {
    code: { type: String, select: false },
    devDisplayOtp: { type: String },
    attemptCount: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    verifiedAt: Date
  },

  // Operational Timestamps
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    changedBy: String,
    note: String
  }],

  deliveryProofUrl: String,
  cancellationReason: String,
  rejectionReason: String,
  specialInstructions: String,

  // Timing Tracking
  acceptedAt: Date,
  preparingAt: Date,
  packedAt: Date,
  pickedUpAt: Date,
  deliveredAt: Date,
  cancelledAt: Date,
  actualDeliveryTime: Date,

  // Settlement References
  vendorSettlementStatus: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'PARTIALLY_SETTLED', 'SETTLED', 'FAILED'],
    default: 'PENDING',
    index: true
  },
  vendorSettlementId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VendorSettlement'
  },
  deliverySettlementStatus: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'PARTIALLY_SETTLED', 'SETTLED', 'FAILED'],
    default: 'PENDING',
    index: true
  },
  deliverySettlementId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliverySettlement'
  }
}, {
  timestamps: true
});

OrderSchema.index({ customer: 1, createdAt: -1 });
OrderSchema.index({ vendor: 1, orderStatus: 1, createdAt: -1 });
OrderSchema.index({ 'deliveryAddress.city': 1, 'deliveryAddress.pincode': 1 });

export const Order = mongoose.model('Order', OrderSchema);
