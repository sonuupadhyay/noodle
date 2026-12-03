import mongoose from 'mongoose';

const DeliveryAddressSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  label: {
    type: String,
    enum: ['Home', 'Work', 'Family', 'Other'],
    default: 'Home'
  },
  customLabel: {
    type: String,
    trim: true,
    default: ''
  },
  recipientName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  street: {
    type: String,
    required: true,
    trim: true
  },
  apartment: {
    type: String,
    trim: true,
    default: ''
  },
  landmark: {
    type: String,
    trim: true,
    default: ''
  },
  locality: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  city: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  state: {
    type: String,
    trim: true,
    default: ''
  },
  pincode: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  deliveryInstructions: {
    type: String,
    trim: true,
    default: ''
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [lng, lat]
      default: undefined
    }
  },
  isDefault: {
    type: Boolean,
    default: false,
    index: true
  }
}, {
  timestamps: true
});

DeliveryAddressSchema.index({ location: '2dsphere' }, { sparse: true });

export const DeliveryAddress = mongoose.model('DeliveryAddress', DeliveryAddressSchema);
