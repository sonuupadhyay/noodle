import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/foodController.js';
import { replyToReview } from '../controllers/reviewController.js';
import {
  getVendorProfile,
  updateVendorProfile,
  registerVendor,
  getVendorDashboard,
  getVendorOrders,
  acceptOrder,
  rejectOrder,
  startPreparation,
  markPacked,
  readyForPickup,
  verifyPickupOtp,
  getVendorMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getVendorSettlements,
  getVendorEarnings,
  getVendorInventory,
  addOrUpdateInventory,
  deleteInventoryItem,
  updateVendorAvailability,
  getVendorReviews,
  getVendorTickets,
  createVendorTicket,
  replyVendorTicket,
  getVendorNotifications,
  getVendorDocuments,
  uploadVendorDocument,
  getVendorDeliveryPartners,
  registerVendorDeliveryPartner,
  assignDeliveryPartner,
  unassignDeliveryPartner,
  togglePartnerOnline
} from '../controllers/vendorController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public Vendor Multi-Step Registration
router.post('/register', registerVendor);

router.use(protect);

router.get('/profile', getVendorProfile);
router.put('/profile', updateVendorProfile);
router.get('/dashboard', getVendorDashboard);

router.get('/orders', getVendorOrders);
router.post('/orders/:id/accept', acceptOrder);
router.post('/orders/:id/reject', rejectOrder);
router.post('/orders/:id/start-preparation', startPreparation);
router.post('/orders/:id/mark-packed', markPacked);
router.post('/orders/:id/ready-for-pickup', readyForPickup);
router.post('/orders/:id/verify-pickup-otp', verifyPickupOtp);
router.post('/orders/:id/assign-delivery', assignDeliveryPartner);
router.post('/orders/:id/unassign-delivery', unassignDeliveryPartner);

// Vendor Delivery Partner Fleet Management
router.get('/delivery-partners', getVendorDeliveryPartners);
router.post('/delivery-partners', registerVendorDeliveryPartner);
router.put('/delivery-partners/:id/toggle-online', togglePartnerOnline);

router.get('/menu', getVendorMenu);
router.post('/menu', addMenuItem);
router.put('/menu/:id', updateMenuItem);
router.delete('/menu/:id', deleteMenuItem);

router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/settlements', getVendorSettlements);
router.get('/earnings', getVendorEarnings);

router.get('/inventory', getVendorInventory);
router.post('/inventory', addOrUpdateInventory);
router.delete('/inventory/:id', deleteInventoryItem);

router.put('/availability', updateVendorAvailability);

router.get('/reviews', getVendorReviews);
router.post('/reviews/:id/reply', replyToReview);

router.get('/support/tickets', getVendorTickets);
router.post('/support/tickets', createVendorTicket);
router.post('/support/tickets/:id/reply', replyVendorTicket);

router.get('/notifications', getVendorNotifications);

router.get('/documents', getVendorDocuments);
router.post('/documents', uploadVendorDocument);

export default router;
