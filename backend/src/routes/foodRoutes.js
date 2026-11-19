import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getFoodItems,
  getFoodItemDetail,
  getFoodAvailableAtStation
} from '../controllers/foodController.js';

const router = express.Router();

router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);
router.get('/items', getFoodItems);
router.get('/items/:id', getFoodItemDetail);
router.get('/available-at-station', getFoodAvailableAtStation);

export default router;

