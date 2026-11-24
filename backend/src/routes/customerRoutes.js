import express from 'express';
import {
  getProfile,
  updateProfile,
  getFamily,
  addFamilyMember,
  deleteFamilyMember,
  createJourney,
  getJourneys,
  getJourneyStations,
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  getTickets,
  createTicket,
  getCoupons,
  applyCartCoupon,
  removeCartCoupon,
  getFavorites,
  toggleFavorite,
  getNotifications,
  getFoodPartners,
  submitPartnerInquiry
} from '../controllers/customerController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public customer & partner routes
router.get('/partners', getFoodPartners);
router.post('/partner-inquiry', submitPartnerInquiry);

// Protected routes (require Customer JWT)
router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.get('/family', getFamily);
router.post('/family', addFamilyMember);
router.delete('/family/:id', deleteFamilyMember);

router.post('/journeys', createJourney);
router.get('/journeys', getJourneys);
router.get('/journeys/:id/stations', getJourneyStations);

router.get('/cart', getCart);
router.post('/cart/items', addToCart);
router.put('/cart/items/:itemId', updateCartItem);
router.delete('/cart/items/:itemId', removeCartItem);
router.delete('/cart', clearCart);
router.post('/cart/coupon', applyCartCoupon);
router.delete('/cart/coupon', removeCartCoupon);

router.get('/tickets', getTickets);
router.post('/tickets', createTicket);

router.get('/coupons', getCoupons);
router.get('/favorites', getFavorites);
router.post('/favorites/:foodId/toggle', toggleFavorite);
router.get('/notifications', getNotifications);

export default router;

