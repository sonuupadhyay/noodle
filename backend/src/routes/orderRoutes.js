import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  previewOrderPlatformFee,
  validateOrderFeasibility,
  createOrder,
  verifyPayment,
  getCustomerOrders,
  getOrderDetail,
  trackOrder,
  cancelOrder,
  reorderOrder,
  getPaymentGatewayCapabilities
} from '../controllers/orderController.js';

const router = express.Router();

router.get('/payment-methods', getPaymentGatewayCapabilities);
router.post('/preview-platform-fee', previewOrderPlatformFee);
router.get('/preview-platform-fee', previewOrderPlatformFee);

router.use(protect);

router.post('/validate-feasibility', validateOrderFeasibility);
router.post('/', createOrder);
router.post('/verify-payment', verifyPayment);
router.get('/', getCustomerOrders);
router.get('/:id', getOrderDetail);
router.get('/:id/track', trackOrder);
router.post('/:id/cancel', cancelOrder);
router.post('/:id/reorder', reorderOrder);

export default router;
