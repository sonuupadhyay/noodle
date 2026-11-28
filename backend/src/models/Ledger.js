import mongoose from 'mongoose';

const LedgerSchema = new mongoose.Schema({
  entryType: {
    type: String,
    enum: [
      'FOOD_REVENUE',
      'COMMISSION_REVENUE',
      'DELIVERY_CHARGE',
      'PLATFORM_FEE',
      'TAX_GST',
      'VENDOR_PAYABLE',
      'VENDOR_PAYOUT',
      'DELIVERY_PAYABLE',
      'DELIVERY_PAYOUT',
      'REFUND',
      'GATEWAY_CHARGE'
    ],
    required: true,
    index: true
  },
  direction: {
    type: String,
    enum: ['CREDIT', 'DEBIT'],
    required: true
  },
  amountPaise: {
    type: Number,
    required: true
  },
  referenceType: {
    type: String,
    enum: ['ORDER', 'REFUND', 'SETTLEMENT', 'PAYMENT'],
    required: true
  },
  referenceId: {
    type: String,
    required: true,
    index: true
  },
  partyType: {
    type: String,
    enum: ['PLATFORM', 'VENDOR', 'DELIVERY_PARTNER', 'CUSTOMER', 'GATEWAY'],
    required: true
  },
  partyId: {
    type: String
  },
  description: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

LedgerSchema.index({ entryType: 1, createdAt: -1 });

export const Ledger = mongoose.model('Ledger', LedgerSchema);

