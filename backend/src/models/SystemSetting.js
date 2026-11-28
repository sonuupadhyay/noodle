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
    platformFeePaise: { type: Number, default: 1000 }, // ₹10
    deliveryFeePaise: { type: Number, default: 5000 }, // ₹50
    deliveryPartnerSharePaise: { type: Number, default: 3500 }, // ₹35
    gstPercent: { type: Number, default: 5 },
    effectiveDate: { type: Date, default: Date.now },
    calculationBasis: { type: String, default: 'ELIGIBLE_FOOD_SUBTOTAL' },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    changeReason: { type: String, default: 'Initial system default' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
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

