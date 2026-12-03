import mongoose from 'mongoose';

const VendorOfferSchema = new mongoose.Schema({
  code: { type: String, trim: true, uppercase: true, required: true },
  title: { type: String, trim: true, required: true },
  description: { type: String, trim: true, default: '' },
  discountType: { type: String, enum: ['PERCENTAGE', 'FLAT'], default: 'PERCENTAGE' },
  discountValue: { type: Number, required: true },
  maxDiscountPaise: { type: Number, default: 10000 },
  minOrderPaise: { type: Number, default: 19900 },
  validUntil: { type: Date },
  isActive: { type: Boolean, default: true }
}, { _id: true });

const VendorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  kitchenName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  ownerName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: 'Pure Jain & Satvik Kitchen preparing fresh home-style meals without onion, garlic, or root vegetables.'
  },
  logoUrl: {
    type: String,
    default: ''
  },
  bannerUrl: {
    type: String,
    default: ''
  },
  cuisines: [{
    type: String,
    trim: true
  }],
  status: {
    type: String,
    enum: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING',
    index: true
  },
  fssaiLicense: {
    type: String,
    trim: true,
    default: ''
  },
  gstNumber: {
    type: String,
    trim: true
  },
  panNumber: {
    type: String,
    trim: true
  },
  address: {
    street: { type: String, default: '' },
    landmark: { type: String, default: '' },
    locality: { type: String, default: '', index: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true, index: true },
    location: {
      type: { type: String, default: 'Point' },
      coordinates: { type: [Number], default: [75.8577, 22.7196] } // [lng, lat]
    }
  },
  // Marketplace service coverage for home delivery
  serviceCities: [{
    type: String,
    trim: true,
    index: true
  }],
  serviceLocalities: [{
    type: String,
    trim: true,
    index: true
  }],
  servicePincodes: [{
    type: String,
    trim: true,
    index: true
  }],
  deliveryRadiusKm: {
    type: Number,
    default: 10
  },
  estimatedDeliveryMinutes: {
    type: Number,
    default: 35
  },
  deliveryFeePaise: {
    type: Number,
    default: 3500
  },
  freeDeliveryAbovePaise: {
    type: Number,
    default: 49900
  },
  minOrderPaise: {
    type: Number,
    default: 14900
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  isRecommended: {
    type: Boolean,
    default: false,
    index: true
  },
  offers: [VendorOfferSchema],
  jainFoodDeclaration: {
    noOnionNoGarlic: { type: Boolean, default: true },
    noRootVegetables: { type: Boolean, default: true },
    separateUtensils: { type: Boolean, default: true },
    certifiedPureJain: { type: Boolean, default: false },
    satvikVerified: { type: Boolean, default: true },
    declarationAcceptedAt: Date
  },
  jainClassification: {
    type: String,
    enum: ['PURE_JAIN', 'SATVIK', 'NO_ONION_NO_GARLIC', 'NO_ROOT_VEGETABLES'],
    default: 'PURE_JAIN',
    index: true
  },
  cookingCapacity: {
    maxOrdersPerHour: { type: Number, default: 25 },
    defaultPrepTimeMinutes: { type: Number, default: 20 },
    defaultPackingTimeMinutes: { type: Number, default: 5 },
    deliveryBufferMinutes: { type: Number, default: 15 }
  },
  operatingHours: {
    openTime: { type: String, default: '07:00' },
    closeTime: { type: String, default: '22:30' },
    isOpen: { type: Boolean, default: true, index: true }
  },
  bankDetails: {
    accountHolderName: String,
    accountNumber: String,
    ifscCode: String,
    bankName: String,
    upiId: String
  },
  documents: {
    ownerPhotoUrl: String,
    fssaiDocUrl: String,
    panDocUrl: String,
    aadhaarDocUrl: String,
    gstDocUrl: String,
    bankDocUrl: String,
    kitchenPhotos: [String],
    kitchenVideoUrl: String,
    jainAffidavitUrl: String
  },
  commissionRatePercent: {
    type: Number,
    default: 20
  },
  customCommission: {
    enabled: { type: Boolean, default: false },
    ratePercent: { type: Number, default: 20 },
    effectiveFrom: { type: Date },
    effectiveUntil: { type: Date },
    reason: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date }
  },
  rating: {
    average: { type: Number, default: 4.5 },
    count: { type: Number, default: 0 }
  },
  totalOrdersCompleted: {
    type: Number,
    default: 0
  },
  rejectionReason: String
}, {
  timestamps: true
});

VendorSchema.index({ 'address.location': '2dsphere' });
VendorSchema.index({ kitchenName: 'text', cuisines: 'text', 'address.city': 'text', 'address.locality': 'text' });

export const Vendor = mongoose.model('Vendor', VendorSchema);
