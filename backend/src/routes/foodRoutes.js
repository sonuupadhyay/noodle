import express from 'express';
import {
  getCategories,
  getFoodItems,
  getFoodItemDetail,
  getFoodAvailableAtStation
} from '../controllers/foodController.js';

const router = express.Router();

router.get('/categories', getCategories);
router.get('/items', getFoodItems);
router.get('/items/:id', getFoodItemDetail);
router.get('/available-at-station', getFoodAvailableAtStation);

export default router;

