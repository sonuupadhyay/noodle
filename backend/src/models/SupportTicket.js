import mongoose from 'mongoose';

const SupportTicketSchema = new mongoose.Schema({
  ticketNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  raisedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  role: {
    type: String,
    enum: ['CUSTOMER', 'VENDOR', 'DELIVERY_PARTNER'],
    required: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  category: {
    type: String,
    enum: [
      'Order Complaint',
      'Payment Complaint',
      'Refund Request',
      'Missing Item',
      'Food Quality',
      'Delivery Delay',
      'Vendor Complaint',
      'Delivery Partner Complaint',
      'Account Issue',
      'Technical Issue'
    ],
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
    default: 'OPEN',
    index: true
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  internalNotes: [{
    note: String,
    author: String,
    createdAt: { type: Date, default: Date.now }
  }],
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    senderRole: String,
    text: String,
    attachmentUrl: String,
    createdAt: { type: Date, default: Date.now }
  }],
  resolution: {
    resolutionText: String,
    resolvedAt: Date,
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true
});

export const SupportTicket = mongoose.model('SupportTicket', SupportTicketSchema);

