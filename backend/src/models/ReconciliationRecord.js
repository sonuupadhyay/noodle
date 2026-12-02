import mongoose from 'mongoose';

const ReconciliationRecordSchema = new mongoose.Schema({
  reconciliationId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  orderNumber: {
    type: String,
    index: true
  },
  payment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  },
  gatewayReference: String,
  bankStatementRef: String,
  classification: {
    type: String,
    enum: ['MATCHED', 'UNMATCHED', 'DUPLICATE', 'MISSING_SETTLEMENT', 'AMOUNT_DISCREPANCY'],
    required: true,
    index: true
  },
  expectedAmountPaise: { type: Number, default: 0 },
  observedAmountPaise: { type: Number, default: 0 },
  discrepancyPaise: { type: Number, default: 0 },
  resolutionStatus: {
    type: String,
    enum: ['OPEN', 'MANUALLY_RECONCILED', 'DISPUTED', 'WRITTEN_OFF'],
    default: 'OPEN',
    index: true
  },
  resolutionNotes: String,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  resolvedByName: String,
  resolvedAt: Date,
  auditTrail: [{
    action: String,
    actorName: String,
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: String
  }]
}, {
  timestamps: true
});

export const ReconciliationRecord = mongoose.model('ReconciliationRecord', ReconciliationRecordSchema);
