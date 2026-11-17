import mongoose from 'mongoose';

const CmsPageSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    index: true
  },
  title: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  seoTitle: {
    type: String
  },
  metaDescription: {
    type: String
  },
  published: {
    type: Boolean,
    default: true
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

export const CmsPage = mongoose.model('CmsPage', CmsPageSchema);

