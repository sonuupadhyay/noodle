import mongoose from 'mongoose';

const DeliveryTrackingSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    required: true,
    index: true
  },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], required: true } // [lng, lat]
  },
  speed: Number,
  heading: Number,
  batteryLevel: Number,
  recordedAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 7 // TTL 7 days
  }
}, {
  timestamps: true
});

DeliveryTrackingSchema.index({ location: '2dsphere' });
DeliveryTrackingSchema.index({ order: 1, recordedAt: -1 });

export const DeliveryTracking = mongoose.model('DeliveryTracking', DeliveryTrackingSchema);

