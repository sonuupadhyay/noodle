import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { CustomerProfile } from '../models/CustomerProfile.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { otpService } from '../services/otpService.js';
import { ensureSuperAdmin } from '../services/adminService.js';
import { ENV } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

function createToken(userId, role) {
  return jwt.sign({ id: userId, role }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN
  });
}

export async function sendOtp(req, res, next) {
  try {
    const { phone, purpose = 'LOGIN', role } = req.body;
    if (!phone || phone.length < 10) {
      return sendError(res, 'A valid 10-digit mobile number is required.', 400);
    }

    const ALLOWED_ADMIN_ROLES = [
      'SUPER_ADMIN',
      'OPERATIONS_MANAGER',
      'VENDOR_MANAGER',
      'DELIVERY_MANAGER',
      'CUSTOMER_SUPPORT',
      'FINANCE_MANAGER',
      'RAILWAY_OPERATIONS_MANAGER',
      'MARKETING_MANAGER',
      'ADMIN'
    ];

    // Strict guard for Super Admin / Admin Login: must be an authorized administrator
    if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
      let user = await User.findOne({ phone });
    if (!user && (phone === ENV.ADMIN_PHONE || phone === '8319955741')) {
      user = await ensureSuperAdmin();
    }
      if (!user && (phone === ENV.ADMIN_PHONE || phone === '8319955741')) {
        user = await ensureSuperAdmin();
      }
      if (!user || !ALLOWED_ADMIN_ROLES.includes(user.role)) {
        return sendError(
          res,
          'This mobile number is not authorized as an administrator.',
          403,
          { isAuthorized: false, phone }
        );
      }
    }

    // Strict guard for Vendor Login: must be an existing registered vendor
    if (role === 'VENDOR') {
      const user = await User.findOne({ phone });
      const vendor = user ? await Vendor.findOne({ user: user._id }) : null;
      if (!vendor) {
        return sendError(
          res,
          'This mobile number is not registered as a kitchen partner. Please register your kitchen first.',
          404,
          { isRegistered: false, phone }
        );
      }
    }

    // Strict guard for Delivery Partner Login: must be an existing approved delivery partner
    if (role === 'DELIVERY_PARTNER') {
      const user = await User.findOne({ phone });
      const dp = user ? await DeliveryPartner.findOne({ user: user._id }) : null;
      if (!dp) {
        return sendError(
          res,
          'This mobile number is not registered as a delivery partner. Please complete your registration first.',
          404,
          { isRegistered: false, phone }
        );
      }
      if (dp.status === 'PENDING') {
        return sendError(
          res,
          'Your application is currently under review by the Admin team. You will be able to log in once your application is approved.',
          403,
          { isRegistered: true, status: 'PENDING', isApproved: false, phone, fullName: dp.fullName }
        );
      }
      if (dp.status === 'REJECTED') {
        return sendError(
          res,
          'Your delivery partner application was not approved by the Admin team. Please contact support.',
          403,
          { isRegistered: true, status: 'REJECTED', isApproved: false, phone }
        );
      }
      if (dp.status === 'SUSPENDED') {
        return sendError(
          res,
          'Your delivery partner account has been suspended by the Admin. Please contact support.',
          403,
          { isRegistered: true, status: 'SUSPENDED', isApproved: false, phone }
        );
      }
    }

    const result = await otpService.generateAndSendAuthOTP(phone, purpose);
    return sendSuccess(res, {
      phone,
      expiresAt: result.expiresAt,
      devOtp: result.devOtp // Visible in dev mode for easy testing
    }, 'OTP sent successfully to your mobile number.');
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req, res, next) {
  try {
    const { phone, otp, role = 'CUSTOMER', name = '' } = req.body;
    if (!phone || !otp) {
      return sendError(res, 'Phone and OTP are required.', 400);
    }

    const verification = await otpService.verifyAuthOTP(phone, otp);
    if (!verification.success) {
      return sendError(res, verification.message, 400);
    }

    let user = await User.findOne({ phone });
    if (!user && (phone === ENV.ADMIN_PHONE || phone === '8319955741')) {
      user = await ensureSuperAdmin();
    }

    const ALLOWED_ADMIN_ROLES = [
      'SUPER_ADMIN',
      'OPERATIONS_MANAGER',
      'VENDOR_MANAGER',
      'DELIVERY_MANAGER',
      'CUSTOMER_SUPPORT',
      'FINANCE_MANAGER',
      'RAILWAY_OPERATIONS_MANAGER',
      'MARKETING_MANAGER',
      'ADMIN'
    ];

    // Strict guard for Super Admin / Admin role
    if (role.toUpperCase() === 'SUPER_ADMIN' || role.toUpperCase() === 'ADMIN') {
      if (!user || !ALLOWED_ADMIN_ROLES.includes(user.role)) {
        return sendError(
          res,
          'This mobile number is not authorized as an administrator.',
          403,
          { isAuthorized: false }
        );
      }
    }

    // Strict guard for Vendor role: vendor MUST be registered first
    if (role.toUpperCase() === 'VENDOR') {
      if (!user) {
        return sendError(
          res,
          'This mobile number is not registered as a kitchen partner. Please register your kitchen first.',
          404,
          { isRegistered: false }
        );
      }
      const vendor = await Vendor.findOne({ user: user._id });
      if (!vendor) {
        return sendError(
          res,
          'No registered kitchen found for this mobile number. Please register your kitchen first.',
          404,
          { isRegistered: false }
        );
      }
    }

    // Strict guard for Delivery Partner role
    if (role.toUpperCase() === 'DELIVERY_PARTNER') {
      if (!user) {
        return sendError(
          res,
          'This mobile number is not registered as a delivery partner. Please complete your registration first.',
          404,
          { isRegistered: false }
        );
      }
      const dp = await DeliveryPartner.findOne({ user: user._id });
      if (!dp) {
        return sendError(
          res,
          'No registered delivery partner profile found. Please register first.',
          404,
          { isRegistered: false }
        );
      }
      if (dp.status === 'PENDING') {
        return sendError(
          res,
          'Your application is currently under admin review. Login is allowed only after admin approval.',
          403,
          { isRegistered: true, status: 'PENDING', isApproved: false }
        );
      }
      if (dp.status === 'REJECTED') {
        return sendError(
          res,
          'Your delivery partner application was rejected by the admin. Please contact support.',
          403,
          { isRegistered: true, status: 'REJECTED', isApproved: false }
        );
      }
      if (dp.status === 'SUSPENDED') {
        return sendError(
          res,
          'Your delivery partner account is suspended. Please contact admin support.',
          403,
          { isRegistered: true, status: 'SUSPENDED', isApproved: false }
        );
      }
    }

    let isNewUser = false;

    if (!user) {
      user = await User.create({
        phone,
        name: name || `Passenger ${phone.slice(-4)}`,
        email: email || `${(name || 'passenger').toLowerCase().replace(/\s+/g, '.')}.${phone.slice(-4)}@gmail.com`,
        role: role.toUpperCase(),
        isActive: true
      });
      isNewUser = true;

      if (user.role === 'CUSTOMER') {
        await CustomerProfile.create({ user: user._id });
      }
    }

    if (user.isBlocked) {
      return sendError(res, 'This account is blocked. Contact support.', 403);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = createToken(user._id, user.role);

    return sendSuccess(res, {
      token,
      isNewUser,
      user: {
        id: user._id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      },
      admin: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions: user.permissions
      }
    }, 'Login successful.');
  } catch (err) {
    next(err);
  }
}

export async function adminLogin(req, res, next) {
  try {
    const { emailOrPhone, password } = req.body;
    if (!emailOrPhone || !password) {
      return sendError(res, 'Email/Phone and password are required.', 400);
    }

    let user = await User.findOne({
      $or: [{ email: emailOrPhone.toLowerCase() }, { phone: emailOrPhone }]
    }).select('+password');

    if (!user && (emailOrPhone === ENV.ADMIN_PHONE || emailOrPhone === '8319955741')) {
      await ensureSuperAdmin();
      user = await User.findOne({ phone: emailOrPhone }).select('+password');
    }

    if (!user) {
      return sendError(res, 'Invalid admin credentials.', 401);
    }

    const allowedAdminRoles = [
      'SUPER_ADMIN',
      'OPERATIONS_MANAGER',
      'VENDOR_MANAGER',
      'DELIVERY_MANAGER',
      'CUSTOMER_SUPPORT',
      'FINANCE_MANAGER',
      'RAILWAY_OPERATIONS_MANAGER',
      'MARKETING_MANAGER'
    ];

    if (!allowedAdminRoles.includes(user.role)) {
      return sendError(res, 'Access denied. You do not have admin permissions.', 403);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, 'Invalid admin credentials.', 401);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = createToken(user._id, user.role);

    return sendSuccess(res, {
      token,
      admin: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions: user.permissions
      }
    }, 'Admin logged in successfully.');
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    let extraProfile = null;

    if (user.role === 'CUSTOMER') {
      extraProfile = await CustomerProfile.findOne({ user: user._id });
    } else if (user.role === 'VENDOR') {
      extraProfile = await Vendor.findOne({ user: user._id });
    } else if (user.role === 'DELIVERY_PARTNER') {
      extraProfile = await DeliveryPartner.findOne({ user: user._id });
    }

    return sendSuccess(res, {
      user,
      profile: extraProfile
    });
  } catch (err) {
    next(err);
  }
}

