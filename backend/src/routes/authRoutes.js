import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  sendOtp,
  verifyOtp,
  adminLogin,
  getMe,
  checkCustomerPhone,
  customerRegisterSendOtp,
  customerRegisterVerifyOtp,
  customerRegisterComplete,
  customerLoginSendOtp,
  customerLoginVerifyOtp,
  refreshAccessToken,
  logout
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' }
});

router.use(authLimiter);

// Shared & Legacy Role Endpoints
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/admin-login', adminLogin);
router.post('/refresh-token', refreshAccessToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

// Customer Registration & Login Endpoints
router.post('/customer/check-phone', checkCustomerPhone);
router.post('/customer/register/send-otp', customerRegisterSendOtp);
router.post('/customer/register/verify-otp', customerRegisterVerifyOtp);
router.post('/customer/register/complete', customerRegisterComplete);
router.post('/customer/login/send-otp', customerLoginSendOtp);
router.post('/customer/login/verify-otp', customerLoginVerifyOtp);

export default router;

