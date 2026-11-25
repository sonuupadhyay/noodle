import mongoose from 'mongoose';

const FoodItemSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodCategory',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    default: ''
  },
  ingredients: [{
    type: String
  }],
  portionSize: {
    type: String,
    default: '1 Person Serving'
  },
  pricePaise: {
    type: Number,
    required: true
  },
  discountPricePaise: {
    type: Number
  },
  deliveryCharge: {
    type: Number,
    default: 0,
    min: 0
  },
  deliveryChargePaise: {
    type: Number,
    default: 0,
    min: 0
  },
  prepTimeMinutes: {
    type: Number,
    default: 20
  },
  deliveryStations: [{
    type: String,
    uppercase: true,
    trim: true,
    index: true
  }],
  jainTags: [{
    type: String,
    enum: [
      'No Onion',
      'No Garlic',
      'No Root Vegetables',
      'Pure Satvik',
      'Temple Style',
      'Swamivatsalya',
      'Homemade',
      'Less Oil',
      'Less Spicy',
      'Fasting Food'
    ]
  }],
  isJainVerifiedByAdmin: {
    type: Boolean,
    default: true
  },
  allergens: [{
    type: String
  }],
  calories: {
    type: Number
  },
  imageUrl: {
    type: String,
    default: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80'
  },
  isAvailable: {
    type: Boolean,
    default: true,
    index: true
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  approvalStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'APPROVED',
    index: true
  },
  rating: {
    average: { type: Number, default: 4.8 },
    count: { type: Number, default: 12 }
  }
}, {
  timestamps: true
});

FoodItemSchema.index({ vendor: 1, isAvailable: 1, approvalStatus: 1 });

export const FoodItem = mongoose.model('FoodItem', FoodItemSchema);

