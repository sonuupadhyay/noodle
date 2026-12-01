import mongoose from 'mongoose';

const DeliveryEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  deliveryAssignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryAssignment',
    index: true
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    index: true
  },
  eventType: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true
  },
  previousStatus: {
    type: String,
    default: ''
  },
  newStatus: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now,
    immutable: true,
    index: true
  },
  actorType: {
    type: String,
    enum: ['CUSTOMER', 'VENDOR', 'DELIVERY_PARTNER', 'ADMIN', 'SUPER_ADMIN', 'SYSTEM', 'PAYMENT_GATEWAY'],
    default: 'SYSTEM'
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId
  },
  actorName: {
    type: String,
    default: 'System'
  },
  notes: {
    type: String,
    default: ''
  },
  location: {
    type: {
      type: String,
      default: 'Point'
    },
    coordinates: {
      type: [Number]
    },
    label: String
  },
  proofUrl: {
    type: String,
    default: ''
  },
  isException: {
    type: Boolean,
    default: false
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

DeliveryEventSchema.index({ order: 1, timestamp: 1 });
DeliveryEventSchema.index({ deliveryPartner: 1, timestamp: -1 });

export const DeliveryEvent = mongoose.model('DeliveryEvent', DeliveryEventSchema);
