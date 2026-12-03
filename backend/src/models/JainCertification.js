import mongoose from 'mongoose';

const JainCertificationSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    unique: true,
    index: true
  },
  certificateNumber: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  purityLevel: {
    type: String,
    enum: ['PURE_JAIN', 'SATVIK', 'NO_ONION_NO_GARLIC', 'NO_ROOT_VEGETABLES'],
    default: 'PURE_JAIN'
  },
  status: {
    type: String,
    enum: ['PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING',
    index: true
  },
  checklist: {
    zeroOnionGarlic: { type: Boolean, default: true },
    zeroRootVegetables: { type: Boolean, default: true },
    separateSatvikUtensils: { type: Boolean, default: true },
    pureGheeAndColdPressedOil: { type: Boolean, default: true },
    filteredWaterUsed: { type: Boolean, default: true },
    affidavitSubmitted: { type: Boolean, default: false }
  },
  inspectionNotes: {
    type: String,
    default: ''
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  expiresAt: Date
}, {
  timestamps: true
});

export const JainCertification = mongoose.model('JainCertification', JainCertificationSchema);
