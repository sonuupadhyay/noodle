import mongoose from 'mongoose';

const CommissionTransactionSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
    index: true
  },
  foodAmountPaise: {
    type: Number,
    required: true
  },
  commissionRatePercent: {
    type: Number,
    required: true
  },
  commissionAmountPaise: {
    type: Number,
    required: true
  },
  vendorSharePaise: {
    type: Number,
    required: true
  },
  calculationBasis: {
    type: String,
    default: 'STANDARD_COMMISSION_FOOD_VALUE'
  }
}, {
  timestamps: true
});

export const CommissionTransaction = mongoose.model('CommissionTransaction', CommissionTransactionSchema);

