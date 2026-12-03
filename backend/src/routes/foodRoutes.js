import express from 'express';
import {
  getCategories,
  getFoodItems,
  getFoodItemDetail,
  getFoodRecommendations
} from '../controllers/foodController.js';
import { getFoodReviews, submitReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/categories', getCategories);
router.get('/recommendations', getFoodRecommendations);
router.get('/items', getFoodItems);
router.get('/items/:id', getFoodItemDetail);
router.get('/items/:foodItemId/reviews', getFoodReviews);
router.post('/reviews', protect, submitReview);

export default router;
