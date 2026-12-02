import express from 'express';
import {
  previewOrderPlatformFee,
  validateOrderFeasibility,
  createOrder,
  verifyPayment,
  getCustomerOrders,
  getOrderDetail,
  cancelOrder
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/platform-fee/active', previewOrderPlatformFee);
router.post('/fee-preview', previewOrderPlatformFee);
router.post('/validate-feasibility', validateOrderFeasibility);

router.use(protect);

router.post('/', createOrder);
router.post('/verify-payment', verifyPayment);
router.get('/', getCustomerOrders);
router.get('/:id', getOrderDetail);
router.post('/:id/cancel', cancelOrder);

export default router;

