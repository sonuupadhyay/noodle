import mongoose from 'mongoose';

const LedgerSchema = new mongoose.Schema({
  journalId: {
    type: String,
    index: true
  },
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
      'GATEWAY_CHARGE',
      'CASH_RECEIPT',
      'BANK_CLEARING',
      'ADJUSTMENT',
      'REVERSAL'
    ],
    required: true,
    index: true
  },
  ledgerAccount: {
    type: String,
    enum: [
      'GENERAL',
      'CASH',
      'BANK',
      'VENDOR',
      'FLEET',
      'CUSTOMER_REFUND',
      'PLATFORM_REVENUE',
      'COMMISSION',
      'TAX'
    ],
    default: 'GENERAL',
    index: true
  },
  accountName: {
    type: String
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
    enum: ['ORDER', 'REFUND', 'SETTLEMENT', 'PAYMENT', 'RECONCILIATION', 'ADJUSTMENT'],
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
  },
  isReversal: {
    type: Boolean,
    default: false
  },
  reversedJournalId: {
    type: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdByName: {
    type: String,
    default: 'SYSTEM'
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

LedgerSchema.index({ entryType: 1, createdAt: -1 });
LedgerSchema.index({ ledgerAccount: 1, createdAt: -1 });
LedgerSchema.index({ journalId: 1, direction: 1 });

export const Ledger = mongoose.model('Ledger', LedgerSchema);

