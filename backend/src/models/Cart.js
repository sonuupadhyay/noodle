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
  deliveryStation: {
    type: String
  },
  deliveryStationName: {
    type: String
  },
  boardingStation: {
    type: String
  },
  destinationStation: {
    type: String
  },
  coach: {
    type: String
  },
  seat: {
    type: String
  },
  passengerName: {
    type: String
  },
  passengerPhone: {
    type: String
  },
  trainNumber: {
    type: String
  },
  trainName: {
    type: String
  },
  journeyDate: {
    type: Date
  },
  items: [{
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    pricePaise: {
      type: Number,
      required: true
    },
    mrpPaise: {
      type: Number,
      default: 0
    },
    deliveryCharge: {
      type: Number,
      default: 0
    },
    deliveryChargePaise: {
      type: Number,
      default: 0
    },
    specialInstructions: String
  }],
  appliedCoupon: {
    code: String,
    discountPaise: Number
  }
}, {
  timestamps: true
});

export const Cart = mongoose.model('Cart', CartSchema);

