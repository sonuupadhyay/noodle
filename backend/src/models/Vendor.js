import mongoose from 'mongoose';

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
  kitchenType: {
    type: String,
    default: 'Home Kitchen'
  },
  kitchenDescription: {
    type: String,
    default: ''
  },
  dob: {
    type: String,
    default: ''
  },
  aadhaarNumber: {
    type: String,
    default: ''
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  kitchenVideo: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['PENDING_VERIFICATION', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING_VERIFICATION',
    index: true
  },
  statusReason: {
    type: String,
    default: ''
  },
  fssaiNumber: {
    type: String,
    trim: true
  },
  fssaiExpiry: {
    type: Date
  },
  fssaiPhoto: {
    type: String,
    default: ''
  },
  panNumber: {
    type: String,
    trim: true
  },
  panPhoto: {
    type: String,
    default: ''
  },
  gstNumber: {
    type: String,
    trim: true
  },
  gstPhoto: {
    type: String,
    default: ''
  },
  bankDetails: {
    accountHolder: String,
    bankName: String,
    accountNumber: String,
    ifsc: String,
    verified: { type: Boolean, default: false }
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    location: {
      type: { type: String, default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] } // [longitude, latitude]
    }
  },
  deliveryStations: [{
    type: String,
    index: true
  }],
  deliveryPartners: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner'
  }],
  jainDeclaration: {
    noOnionGarlic: { type: Boolean, default: true },
    noRootVegetables: { type: Boolean, default: true },
    pureSatvik: { type: Boolean, default: true },
    separateUtensils: { type: Boolean, default: true },
    templeStyle: { type: Boolean, default: true },
    swamivatsalya: { type: Boolean, default: false },
    homemade: { type: Boolean, default: true },
    foodPrepPractices: { type: String, default: '' },
    ingredientHandling: { type: String, default: '' },
    contaminationPrevention: { type: String, default: '' },
    signedByOwner: { type: Boolean, default: true },
    verifiedByAdmin: { type: Boolean, default: false }
  },
  cookingCapacity: {
    maxOrdersPerHour: { type: Number, default: 20 },
    dailyCapacity: { type: Number, default: 100 },
    defaultPrepTimeMinutes: { type: Number, default: 25 },
    minOrderValueRupees: { type: Number, default: 150 },
    defaultPackingTimeMinutes: { type: Number, default: 5 },
    stationTravelBufferMinutes: { type: Number, default: 20 }
  },
  operatingHours: {
    isOpen: { type: Boolean, default: true },
    openTime: { type: String, default: '06:00' },
    closeTime: { type: String, default: '23:00' },
    breakfastAvailable: { type: Boolean, default: true },
    lunchAvailable: { type: Boolean, default: true },
    dinnerAvailable: { type: Boolean, default: true },
    weeklyOff: { type: String, default: 'None (Open 7 Days)' }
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
    average: { type: Number, default: 4.8 },
    count: { type: Number, default: 0 }
  },
  kitchenPhotos: [{
    type: String
  }]
}, {
  timestamps: true
});

VendorSchema.index({ 'address.location': '2dsphere' });

export const Vendor = mongoose.model('Vendor', VendorSchema);

