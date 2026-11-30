import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getFoodItems,
  getFoodItemDetail,
  getFoodAvailableAtStation,
  getFoodRecommendations
} from '../controllers/foodController.js';
import {
  getFoodReviews,
  checkReviewEligibility,
  submitReview
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);
router.get('/recommendations', getFoodRecommendations);
router.get('/items', getFoodItems);
router.get('/items/:id', getFoodItemDetail);
router.get('/items/:foodItemId/reviews', getFoodReviews);
router.get('/items/:foodItemId/review-eligibility', protect, checkReviewEligibility);
router.post('/items/:foodItemId/reviews', protect, submitReview);
router.get('/available-at-station', getFoodAvailableAtStation);

export default router;

