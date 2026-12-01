import express from 'express';
import {
  getDeliveryProfile,
  updateDeliveryProfile,
  registerDeliveryPartner,
  checkDeliveryPartnerStatus,
  toggleAvailability,
  getDeliveryDashboard,
  getAssignments,
  acceptAssignment,
  rejectAssignment,
  getDeliveryOrderDetail,
  markPickedUp,
  markArrivedAtStation,
  verifyDeliveryOtp,
  reportDeliveryFailure,
  recordLocationPing,
  getEarnings,
  getDeliverySettlementReceiptPartner,
  getDeliveryHistory,
  getDeliveryNotifications,
  createDeliverySupportTicket,
  getStationsList,
  getRestaurantsList
} from '../controllers/deliveryController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for onboarding and station discovery
router.post('/register', registerDeliveryPartner);
router.get('/status', checkDeliveryPartnerStatus);
router.get('/stations', getStationsList);
router.get('/restaurants', getRestaurantsList);

// Protected routes for active delivery fleet operations
router.use(protect);

router.get('/profile', getDeliveryProfile);
router.put('/profile', updateDeliveryProfile);
router.put('/availability', toggleAvailability);
router.get('/dashboard', getDeliveryDashboard);

router.get('/assignments', getAssignments);
router.post('/assignments/:id/accept', acceptAssignment);
router.post('/assignments/:id/reject', rejectAssignment);

router.get('/orders/:orderId', getDeliveryOrderDetail);
router.post('/orders/:orderId/picked-up', markPickedUp);
router.post('/orders/:orderId/arrived-at-station', markArrivedAtStation);
router.post('/orders/:orderId/verify-delivery-otp', verifyDeliveryOtp);
router.post('/orders/:orderId/report-failure', reportDeliveryFailure);

router.post('/location', recordLocationPing);
router.get('/earnings', getEarnings);
router.get('/settlements/:settlementId/receipt', getDeliverySettlementReceiptPartner);
router.get('/history', getDeliveryHistory);
router.get('/notifications', getDeliveryNotifications);
router.post('/support/tickets', createDeliverySupportTicket);

export default router;
