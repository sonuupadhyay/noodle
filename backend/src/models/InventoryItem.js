import mongoose from 'mongoose';

const InventoryItemSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  quantity: {
    type: Number,
    required: true,
    default: 0
  },
  unit: {
    type: String,
    enum: ['kg', 'grams', 'liters', 'ml', 'packets', 'pieces', 'boxes'],
    default: 'kg'
  },
  minStock: {
    type: Number,
    default: 5
  },
  inStock: {
    type: Boolean,
    default: true
  },
  costPerUnitRupees: {
    type: Number,
    default: 0
  },
  expiryDate: {
    type: Date
  },
  lastRestocked: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

export const InventoryItem = mongoose.model('InventoryItem', InventoryItemSchema);

