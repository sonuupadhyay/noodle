import mongoose from 'mongoose';

const CustomerProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  dietaryPreferences: [{
    type: String,
    enum: [
      'Pure Satvik',
      'No Onion No Garlic',
      'No Root Vegetables',
      'Swamivatsalya',
      'Temple Style',
      'Fasting Food',
      'Less Oil / Less Spicy'
    ]
  }],
  favoriteFoods: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem'
  }],
  savedStations: [{
    type: String
  }],
  notificationPreferences: {
    sms: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true }
  },
  walletBalancePaise: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

export const CustomerProfile = mongoose.model('CustomerProfile', CustomerProfileSchema);

