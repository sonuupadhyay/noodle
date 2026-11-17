import mongoose from 'mongoose';

const DeliveryDocumentSchema = new mongoose.Schema({
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    required: true,
    index: true
  },
  documentType: {
    type: String,
    enum: [
      'AADHAAR_CARD',
      'DRIVING_LICENSE',
      'VEHICLE_RC',
      'POLICE_VERIFICATION',
      'BANK_PASSBOOK_CHEQUE',
      'PROFILE_PHOTO'
    ],
    required: true
  },
  documentUrl: {
    type: String,
    required: true
  },
  verificationStatus: {
    type: String,
    enum: ['PENDING', 'VERIFIED', 'REJECTED'],
    default: 'PENDING'
  },
  adminNotes: {
    type: String,
    default: ''
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: {
    type: Date
  }
}, {
  timestamps: true
});

export const DeliveryDocument = mongoose.model('DeliveryDocument', DeliveryDocumentSchema);

