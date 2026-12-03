import mongoose from 'mongoose';

const CustomizationGroupSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  required: { type: Boolean, default: false },
  maxSelect: { type: Number, default: 1 },
  options: [{
    name: { type: String, required: true, trim: true },
    extraPricePaise: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false }
  }]
}, { _id: false });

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
    trim: true
  },
  slug: {
    type: String,
    trim: true,
    index: true
  },
  description: {
    type: String,
    default: ''
  },
  images: [{
    type: String
  }],
  pricePaise: {
    type: Number,
    required: true
  },
  discountPricePaise: {
    type: Number
  },
  packagingFeePaise: {
    type: Number,
    default: 0
  },
  prepTimeMinutes: {
    type: Number,
    default: 20
  },
  mealTypes: [{
    type: String,
    enum: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS', 'SWEETS', 'THALI', 'BEVERAGES'],
    index: true
  }],
  servesCount: {
    type: Number,
    default: 1
  },
  jainTags: {
    noOnion: { type: Boolean, default: true },
    noGarlic: { type: Boolean, default: true },
    noRootVeg: { type: Boolean, default: true },
    satvikPrepared: { type: Boolean, default: true },
    pureJain: { type: Boolean, default: true },
    isJainVerifiedByAdmin: { type: Boolean, default: false }
  },
  allergenInfo: {
    type: String,
    default: 'Pure Vegetarian / Jain Kitchen'
  },
  spiceLevel: {
    type: String,
    enum: ['MILD', 'MEDIUM', 'SPICY', 'NONE'],
    default: 'MILD'
  },
  customizations: [CustomizationGroupSchema],
  isAvailable: {
    type: Boolean,
    default: true,
    index: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isBestseller: {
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
    average: { type: Number, default: 4.5 },
    count: { type: Number, default: 0 }
  },
  totalOrders: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

FoodItemSchema.index({ name: 'text', description: 'text' });

export const FoodItem = mongoose.model('FoodItem', FoodItemSchema);
