import mongoose from 'mongoose';

const SystemSettingSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    default: 'GLOBAL_SETTINGS'
  },
  general: {
    brandName: { type: String, default: 'Pavitra Jain Meals' },
    altBrandName: { type: String, default: 'Jain Rail Bhojan' },
    tagline: { type: String, default: 'Shuddh Jain Bhojan, Ab Har Railway Safar Mein.' },
    contactEmail: { type: String, default: 'support@pavitrajainmeals.com' },
    contactPhone: { type: String, default: '+91 98200 12345' },
    fssaiLicense: { type: String, default: '10023022001234' },
    address: { type: String, default: 'Railway Road, Central Hub, New Delhi - 110001' }
  },
  financial: {
    defaultCommissionPercent: { type: Number, default: 20 },
    vendorSharePercent: { type: Number, default: 80 },
    platformFeePaise: { type: Number, default: 0 }, // ₹0
    deliveryFeePaise: { type: Number, default: 5000 }, // ₹50
    deliveryPartnerSharePaise: { type: Number, default: 3500 }, // ₹35
    gstPercent: { type: Number, default: 0 },
    effectiveDate: { type: Date, default: Date.now },
    effectiveUntil: { type: Date },
    calculationBasis: { type: String, default: 'ELIGIBLE_FOOD_SUBTOTAL' },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    changeReason: { type: String, default: 'Initial system default' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    categoryCommissionRules: [{
      category: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCategory' },
      categoryName: String,
      ratePercent: Number,
      effectiveFrom: Date,
      effectiveUntil: Date,
      enabled: { type: Boolean, default: true },
      reason: String,
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      updatedAt: { type: Date, default: Date.now }
    }],
    platformFeeConfig: {
      mode: { type: String, enum: ['FIXED', 'PERCENTAGE', 'HYBRID'], default: 'FIXED' },
      fixedPaise: { type: Number, default: 0 },
      percentRate: { type: Number, default: 0 },
      gstApplicable: { type: Boolean, default: false },
      gstPercent: { type: Number, default: 0 },
      effectiveFrom: { type: Date, default: Date.now },
      effectiveUntil: Date,
      minOrderPaiseForFee: { type: Number, default: 0 },
      waiveAboveOrderPaise: { type: Number, default: 0 },
      vendorSpecificFees: [{
        vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
        vendorName: String,
        mode: { type: String, enum: ['FIXED', 'PERCENTAGE', 'HYBRID'], default: 'FIXED' },
        fixedPaise: { type: Number, default: 0 },
        percentRate: { type: Number, default: 0 },
        enabled: { type: Boolean, default: true },
        effectiveFrom: Date,
        effectiveUntil: Date,
        reason: String
      }],
      feeHistory: [{
        mode: String,
        fixedPaise: Number,
        percentRate: Number,
        gstApplicable: Boolean,
        gstPercent: Number,
        effectiveFrom: Date,
        reason: String,
        adminName: String,
        createdAt: { type: Date, default: Date.now }
      }]
    },
    deliveryChargeConfig: {
      mode: { type: String, enum: ['FIXED', 'DISTANCE_BASED', 'STATION_BASED', 'TRAIN_BASED'], default: 'FIXED' },
      defaultFixedPaise: { type: Number, default: 5000 },
      baseDistanceKm: { type: Number, default: 2 },
      perKmPaise: { type: Number, default: 1000 },
      partnerShareMode: { type: String, enum: ['FULL_FEE', 'FIXED', 'PERCENT'], default: 'FULL_FEE' },
      partnerFixedPaise: { type: Number, default: 5000 },
      partnerSharePercent: { type: Number, default: 100 },
      stationCharges: [{
        stationCode: String,
        stationName: String,
        chargePaise: Number,
        partnerBonusPaise: { type: Number, default: 0 },
        enabled: { type: Boolean, default: true },
        reason: String
      }],
      trainCharges: [{
        trainNumber: String,
        trainName: String,
        surchargePaise: Number,
        enabled: { type: Boolean, default: true },
        reason: String
      }],
      additionalAdjustmentsPaise: { type: Number, default: 0 },
      history: [{
        mode: String,
        defaultFixedPaise: Number,
        perKmPaise: Number,
        partnerSharePercent: Number,
        reason: String,
        adminName: String,
        createdAt: { type: Date, default: Date.now }
      }]
    },
    taxConfig: {
      gstEnabled: { type: Boolean, default: false },
      gstinNumber: { type: String, default: '' },
      stateCode: { type: String, default: '' },
      foodGstPercent: { type: Number, default: 0 },
      platformFeeGstPercent: { type: Number, default: 0 },
      commissionGstPercent: { type: Number, default: 0 },
      deliveryGstPercent: { type: Number, default: 0 },
      taxBasis: { type: String, enum: ['EXCLUSIVE', 'INCLUSIVE'], default: 'EXCLUSIVE' },
      sacCode: { type: String, default: '998315' },
      effectiveFrom: { type: Date, default: Date.now },
      history: [{
        gstEnabled: Boolean,
        foodGstPercent: Number,
        platformFeeGstPercent: Number,
        commissionGstPercent: Number,
        deliveryGstPercent: Number,
        reason: String,
        adminName: String,
        createdAt: { type: Date, default: Date.now }
      }]
    },
    history: [{
      platformCommissionPercent: Number,
      vendorSharePercent: Number,
      previousCommissionPercent: Number,
      previousVendorSharePercent: Number,
      platformFeePaise: Number,
      deliveryFeePaise: Number,
      effectiveDate: Date,
      calculationBasis: String,
      status: { type: String, enum: ['ACTIVE', 'SUPERSEDED', 'INACTIVE'], default: 'ACTIVE' },
      changeReason: String,
      scope: { type: String, default: 'GLOBAL' },
      adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      adminName: String,
      createdAt: { type: Date, default: Date.now }
    }]
  },
  bookingRules: {
    minAdvanceBookingMinutes: { type: Number, default: 60 },
    defaultPrepBufferMinutes: { type: Number, default: 25 },
    defaultPackingBufferMinutes: { type: Number, default: 5 },
    defaultTravelBufferMinutes: { type: Number, default: 20 },
    minSafetyBufferMinutes: { type: Number, default: 15 },
    maxOrdersPerHourPerVendor: { type: Number, default: 25 },
    orderCancellationCutoffMinutes: { type: Number, default: 45 }
  },
  roundpay: {
    baseUrl: { type: String, default: 'https://api.roundpay.net' },
    apiKeyMasked: { type: String, default: 'RP_LIVE_****' },
    usernameMasked: { type: String, default: 'pavitra_rail_****' },
    isMockMode: { type: Boolean, default: true },
    retryCount: { type: Number, default: 3 },
    timeoutMs: { type: Number, default: 8000 }
  },
  paymentGateway: {
    provider: { type: String, default: 'RAZORPAY_MOCK' },
    isLive: { type: Boolean, default: false }
  },
  security: {
    maxLoginAttempts: { type: Number, default: 5 },
    sessionExpiryMinutes: { type: Number, default: 1440 }, // 24 hours
    otpExpiryMinutes: { type: Number, default: 10 }
  }
}, {
  timestamps: true
});

export const SystemSetting = mongoose.model('SystemSetting', SystemSettingSchema);

