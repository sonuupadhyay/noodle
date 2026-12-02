import mongoose from 'mongoose';

const PlatformFeeAuditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    enum: [
      'CONFIG_UPDATED',
      'OVERRIDE_CREATED',
      'OVERRIDE_UPDATED',
      'OVERRIDE_TOGGLED',
      'OVERRIDE_DELETED',
      'TRANSACTION_CREATED',
      'REFUND_ADJUSTED'
    ],
    required: true,
    index: true
  },
  entityType: {
    type: String,
    enum: ['PlatformFeeConfig', 'VendorFeeOverride', 'PlatformFeeTransaction'],
    required: true
  },
  entityId: {
    type: String
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  adminName: {
    type: String,
    default: 'Super Admin'
  },
  previousValue: {
    type: mongoose.Schema.Types.Mixed
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed
  },
  reason: {
    type: String,
    default: ''
  },
  ipAddress: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

PlatformFeeAuditLogSchema.index({ createdAt: -1 });

export const PlatformFeeAuditLog = mongoose.model('PlatformFeeAuditLog', PlatformFeeAuditLogSchema);
