import mongoose from 'mongoose';

const TrainSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  trainName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  trainType: {
    type: String,
    default: 'Superfast Express'
  },
  sourceStation: {
    type: String,
    required: true
  },
  destinationStation: {
    type: String,
    required: true
  },
  operatingDays: [{
    type: String,
    enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export const Train = mongoose.model('Train', TrainSchema);

