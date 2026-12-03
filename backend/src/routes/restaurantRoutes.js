import express from 'express';
import {
  getMarketplaceHome,
  getRestaurants,
  getRestaurantDetail,
  getServiceableLocations
} from '../controllers/restaurantController.js';

const router = express.Router();

router.get('/home', getMarketplaceHome);
router.get('/locations/suggest', getServiceableLocations);
router.get('/', getRestaurants);
router.get('/:id', getRestaurantDetail);

export default router;
