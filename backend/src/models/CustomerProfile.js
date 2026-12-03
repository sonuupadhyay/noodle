import mongoose from 'mongoose';

const CustomerProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  dietaryPreferences: {
    strictSatvik: { type: Boolean, default: true },
    noOnionNoGarlic: { type: Boolean, default: true },
    noRootVegetables: { type: Boolean, default: true },
    onlyPureJainCertified: { type: Boolean, default: false }
  },
  favoriteFoods: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem'
  }],
  favoriteRestaurants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor'
  }],
  savedAddresses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryAddress'
  }],
  defaultLocation: {
    label: { type: String, default: '' },
    locality: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    coordinates: { type: [Number], default: undefined } // [lng, lat]
  },
  notificationPreferences: {
    sms: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: true },
    email: { type: Boolean, default: false }
  },
  walletBalancePaise: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

export const CustomerProfile = mongoose.model('CustomerProfile', CustomerProfileSchema);
