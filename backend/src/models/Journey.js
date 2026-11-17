import mongoose from 'mongoose';

const JourneySchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  trainNumber: {
    type: String,
    required: true,
    index: true
  },
  trainName: {
    type: String,
    required: true
  },
  pnr: {
    type: String,
    trim: true,
    index: true
  },
  isManual: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ['API_VERIFIED', 'MANUAL_UNVERIFIED'],
    default: 'MANUAL_UNVERIFIED'
  },
  journeyDate: {
    type: Date,
    required: true
  },
  boardingStation: {
    type: String,
    required: true
  },
  destinationStation: {
    type: String,
    required: true
  },
  coach: {
    type: String,
    required: true
  },
  seat: {
    type: String,
    required: true
  },
  passengerCount: {
    type: Number,
    default: 1
  },
  passengers: [{
    name: String,
    age: Number,
    berth: String,
    status: String
  }],
  status: {
    type: String,
    enum: ['UPCOMING', 'LIVE', 'COMPLETED', 'CANCELLED'],
    default: 'UPCOMING'
  }
}, {
  timestamps: true
});

export const Journey = mongoose.model('Journey', JourneySchema);

