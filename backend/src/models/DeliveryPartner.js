import mongoose from 'mongoose';

const DeliveryPartnerSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    index: true
  },
  registeredVendors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    index: true
  }],
  workMode: {
    type: String,
    enum: ['RESTAURANT_SPECIFIC', 'CITY_WIDE'],
    default: 'CITY_WIDE',
    index: true
  },
  selectedRestaurantIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    index: true
  }],
  restaurantAgreementAccepted: {
    type: Boolean,
    default: false
  },
  operatingState: {
    type: String,
    default: '',
    index: true
  },
  operatingCity: {
    type: String,
    default: '',
    index: true
  },
  servicePincodes: [{
    type: String,
    index: true
  }],
  serviceLocalities: [{
    type: String,
    index: true
  }],
  workingHoursType: {
    type: String,
    enum: ['FULL_TIME', 'PART_TIME', 'Flexible'],
    default: 'Flexible'
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  profilePhotoUrl: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING',
    index: true
  },
  isOnline: {
    type: Boolean,
    default: false,
    index: true
  },
  address: {
    fullAddress: { type: String, default: '' },
    city: { type: String, default: '' },
    pincode: { type: String, default: '' }
  },
  documents: {
    aadhaarNumber: { type: String, default: '' },
    drivingLicenseNumber: { type: String, default: '' },
    vehicleRcNumber: { type: String, default: '' },
    policeVerificationStatus: { type: String, default: 'NOT_SUBMITTED' },
    profilePhotoUrl: { type: String, default: '' }
  },
  serviceDetails: {
    serviceAreas: [{ type: String }],
    workingHours: { type: String, default: 'Flexible' },
    preferredShifts: { type: String, default: 'All Day' },
    emergencyContactName: { type: String, default: '' },
    emergencyContactPhone: { type: String, default: '' }
  },
  vehicle: {
    vehicleType: {
      type: String,
      enum: ['Bicycle', 'Motorcycle', 'Scooter', 'EV', 'OnFoot'],
      default: 'Motorcycle'
    },
    vehicleNumber: String,
    drivingLicenseNumber: String
  },
  bankDetails: {
    accountHolder: String,
    bankName: String,
    accountNumber: String,
    ifsc: String,
    verified: { type: Boolean, default: false }
  },
  currentLocation: {
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
    lastUpdated: Date,
    speed: Number,
    heading: Number
  },
  dutyStatus: {
    type: String,
    enum: ['OFFLINE', 'AVAILABLE', 'BUSY', 'IN_TRANSIT'],
    default: 'OFFLINE'
  },
  rating: {
    average: { type: Number, default: 4.9 },
    count: { type: Number, default: 0 }
  },
  totalDeliveries: {
    type: Number,
    default: 0
  },
  earningsPaise: {
    total: { type: Number, default: 0 },
    pendingSettlement: { type: Number, default: 0 },
    paid: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

DeliveryPartnerSchema.index({ 'currentLocation': '2dsphere' });

export const DeliveryPartner = mongoose.model('DeliveryPartner', DeliveryPartnerSchema);

