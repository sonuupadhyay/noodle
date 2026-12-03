import mongoose from 'mongoose';

const CartSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor'
  },
  items: [{
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true
    },
    name: String,
    image: String,
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    pricePaise: {
      type: Number,
      required: true
    },
    customizations: [{
      groupTitle: String,
      optionName: String,
      extraPricePaise: { type: Number, default: 0 }
    }],
    specialInstructions: String
  }],
  deliveryAddressId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryAddress'
  },
  deliveryAddress: {
    label: { type: String, default: 'Home' },
    recipientName: { type: String, default: '' },
    phone: { type: String, default: '' },
    street: { type: String, default: '' },
    apartment: { type: String, default: '' },
    landmark: { type: String, default: '' },
    locality: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    deliveryInstructions: { type: String, default: '' },
    coordinates: { type: [Number], default: undefined } // [lng, lat]
  },
  appliedCoupon: {
    code: String,
    discountPaise: { type: Number, default: 0 }
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

export const Cart = mongoose.model('Cart', CartSchema);
