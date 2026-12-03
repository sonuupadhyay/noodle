import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getProfile,
  updateProfile,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getFamily,
  addFamilyMember,
  deleteFamilyMember,
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  setCartAddress,
  clearCart,
  getTickets,
  createTicket,
  getCoupons,
  applyCartCoupon,
  removeCartCoupon,
  getFavorites,
  toggleFavorite,
  getFavoriteRestaurants,
  toggleFavoriteRestaurant,
  getNotifications,
  getFoodPartners,
  submitPartnerInquiry
} from '../controllers/customerController.js';

const router = express.Router();

// Public Marketplace Partner Info & Inquiries
router.get('/partners', getFoodPartners);
router.post('/partner-inquiry', submitPartnerInquiry);
router.get('/coupons', getCoupons);

router.use(protect);

// Profile
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Delivery Addresses
router.get('/addresses', getAddresses);
router.post('/addresses', createAddress);
router.put('/addresses/:id', updateAddress);
router.delete('/addresses/:id', deleteAddress);
router.patch('/addresses/:id/default', setDefaultAddress);

// Family Profiles
router.get('/family', getFamily);
router.post('/family', addFamilyMember);
router.delete('/family/:id', deleteFamilyMember);

// Cart
router.get('/cart', getCart);
router.post('/cart/add', addToCart);
router.put('/cart/item/:itemId', updateCartItem);
router.delete('/cart/item/:itemId', removeCartItem);
router.put('/cart/address', setCartAddress);
router.delete('/cart', clearCart);
router.post('/cart/apply-coupon', applyCartCoupon);
router.post('/cart/remove-coupon', removeCartCoupon);

// Support Tickets
router.get('/tickets', getTickets);
router.post('/tickets', createTicket);

// Favorites
router.get('/favorites', getFavorites);
router.post('/favorites/:foodId', toggleFavorite);
router.get('/favorites/restaurants', getFavoriteRestaurants);
router.post('/favorites/restaurants/:vendorId', toggleFavoriteRestaurant);

// Notifications
router.get('/notifications', getNotifications);

export default router;
