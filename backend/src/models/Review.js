import mongoose from 'mongoose';

const ReactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['CUSTOMER', 'VENDOR', 'SUPER_ADMIN', 'ADMIN'],
    default: 'CUSTOMER'
  },
  type: {
    type: String,
    enum: ['HELPFUL', 'APPRECIATE', 'THANK_YOU'],
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const ReviewSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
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
  foodItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem',
    required: true,
    index: true
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner'
  },
  title: {
    type: String,
    trim: true,
    default: ''
  },
  foodRating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  packagingRating: {
    type: Number,
    min: 1,
    max: 5,
    default: 5
  },
  deliveryRating: {
    type: Number,
    min: 1,
    max: 5,
    default: 5
  },
  comment: {
    type: String,
    trim: true,
    default: ''
  },
  images: [{
    type: String
  }],
  jainComplianceFeedback: {
    type: String,
    default: '100% Authentic Pure Satvik Jain'
  },
  vendorReply: {
    type: String,
    default: ''
  },
  vendorRepliedAt: {
    type: Date
  },
  adminReply: {
    type: String,
    default: ''
  },
  adminRepliedAt: {
    type: Date
  },
  adminRepliedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reactions: [ReactionSchema],
  isAcknowledged: {
    type: Boolean,
    default: false
  },
  acknowledgedAt: {
    type: Date
  },
  isReported: {
    type: Boolean,
    default: false
  },
  reportReason: {
    type: String,
    default: ''
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reportedAt: {
    type: Date
  },
  isVerified: {
    type: Boolean,
    default: false,
    index: true
  },
  status: {
    type: String,
    enum: ['APPROVED', 'HIDDEN', 'REPORTED'],
    default: 'APPROVED',
    index: true
  },
  moderationReason: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Alias rating to foodRating
ReviewSchema.virtual('rating').get(function() {
  return this.foodRating;
});

ReviewSchema.index({ foodItem: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ vendor: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ customer: 1, foodItem: 1 });

export const Review = mongoose.model('Review', ReviewSchema);
