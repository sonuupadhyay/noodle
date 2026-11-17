import mongoose from 'mongoose';

const FamilyMemberSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other']
  },
  phone: {
    type: String,
    trim: true
  },
  foodPreference: {
    type: String,
    default: 'Pure Satvik'
  },
  preferredCoach: {
    type: String
  },
  preferredSeat: {
    type: String
  }
}, {
  timestamps: true
});

export const FamilyMember = mongoose.model('FamilyMember', FamilyMemberSchema);

