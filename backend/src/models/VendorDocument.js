import mongoose from 'mongoose';

const VendorDocumentSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  documentType: {
    type: String,
    enum: [
      'OWNER_PHOTO',
      'FSSAI_CERTIFICATE',
      'FSSAI_LICENSE',
      'PAN_CARD',
      'AADHAAR_CARD',
      'GST_CERTIFICATE',
      'BANK_PASSBOOK_CHEQUE',
      'KITCHEN_PHOTOS',
      'KITCHEN_PHOTO',
      'KITCHEN_VIDEO',
      'JAIN_AFFIDAVIT'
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

export const VendorDocument = mongoose.model('VendorDocument', VendorDocumentSchema);

