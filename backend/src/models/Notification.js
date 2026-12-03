import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  role: {
    type: String,
    enum: ['CUSTOMER', 'VENDOR', 'DELIVERY_PARTNER', 'SUPER_ADMIN', 'ADMIN_STAFF'],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'ORDER_UPDATE',
      'ORDER_PREPARING',
      'OUT_FOR_DELIVERY',
      'PAYMENT_UPDATE',
      'ASSIGNMENT_OFFER',
      'PICKUP_REMINDER',
      'DELIVERY_OTP',
      'SETTLEMENT_PROCESSED',
      'SYSTEM_ALERT',
      'SUPPORT_UPDATE',
      'OFFER_ALERT'
    ],
    default: 'ORDER_UPDATE'
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

NotificationSchema.index({ recipient: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', NotificationSchema);

