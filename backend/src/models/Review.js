import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  foodItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem'
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner'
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
    default: ''
  },
  jainComplianceFeedback: {
    type: String,
    default: 'Fully Satisfied with Pure Jain Preparation'
  },
  vendorReply: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export const Review = mongoose.model('Review', ReviewSchema);

