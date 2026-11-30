import express from 'express';
import {
  getFoodReviews,
  checkReviewEligibility,
  submitReview,
  updateReview,
  deleteReview,
  toggleReviewReaction,
  replyToReview,
  deleteVendorReply,
  acknowledgeReview,
  reportReview,
  replyToReviewAdmin,
  deleteAdminReply,
  getAdminReviews,
  moderateReview
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public: Get reviews & stats for a food item (with optional auth for user reaction check)
router.get('/food/:foodItemId', (req, res, next) => {
  // If authorization header exists, verify token softly without failing
  if (req.headers.authorization) {
    return protect(req, res, next);
  }
  next();
}, getFoodReviews);

// Protected: Customer review eligibility & submission
router.get('/eligibility/:foodItemId', protect, checkReviewEligibility);
router.post('/', protect, submitReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

// Protected: Reactions (Helpful, Appreciate, Thank You)
router.post('/:id/react', protect, toggleReviewReaction);

// Protected: Vendor actions
router.post('/:id/reply', protect, replyToReview);
router.delete('/:id/reply', protect, deleteVendorReply);
router.post('/:id/acknowledge', protect, acknowledgeReview);
router.post('/:id/report', protect, reportReview);

// Protected: Admin actions
router.post('/:id/admin-reply', protect, replyToReviewAdmin);
router.delete('/:id/admin-reply', protect, deleteAdminReply);
router.get('/admin', protect, getAdminReviews);
router.put('/admin/:id/moderate', protect, moderateReview);

export default router;
