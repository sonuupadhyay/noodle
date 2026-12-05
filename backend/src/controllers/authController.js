import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { CustomerProfile } from '../models/CustomerProfile.js';
import { DeliveryAddress } from '../models/DeliveryAddress.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { otpService } from '../services/otpService.js';
import { ensureSuperAdmin } from '../services/adminService.js';
import { ENV } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

function createToken(userId, role, tokenVersion = 0) {
  return jwt.sign({ id: userId, role, tokenVersion }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN
  });
}

function createRefreshToken(userId, role, tokenVersion = 0) {
  return jwt.sign({ id: userId, role, tokenVersion, type: 'refresh' }, ENV.JWT_REFRESH_SECRET, {
    expiresIn: ENV.JWT_REFRESH_EXPIRES_IN
  });
}

function normalizePhone(rawPhone) {
  return String(rawPhone || '').replace(/\D/g, '').slice(-10);
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(phone);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export async function sendOtp(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const { purpose = 'LOGIN', role } = req.body;
    if (!isValidPhone(phone)) {
      return sendError(res, 'A valid 10-digit mobile number is required.', 400);
    }

    const ALLOWED_ADMIN_ROLES = [
      'SUPER_ADMIN',
      'OPERATIONS_MANAGER',
      'VENDOR_MANAGER',
      'DELIVERY_MANAGER',
      'CUSTOMER_SUPPORT',
      'FINANCE_MANAGER',
      'MARKETING_MANAGER',
      'ADMIN'
    ];

    // Strict guard for Super Admin / Admin Login: must be an authorized administrator
    if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
      let user = await User.findOne({ phone });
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

    // Strict guard for Customer Login: must already be registered and active
    if (!role || role === 'CUSTOMER') {
      const existingCustomer = await User.findOne({ phone });
      if (!existingCustomer) {
        return sendError(
          res,
          "You don't have an account yet. Please register first.",
          404,
          { isRegistered: false, requiresRegistration: true, phone }
        );
      }
      if (existingCustomer.isBlocked) {
        return sendError(res, 'Your account has been suspended. Please contact support.', 403, { isBlocked: true });
      }
      if (existingCustomer.isActive === false || existingCustomer.isVerified === false) {
        return sendError(
          res,
          'Your account is inactive or unverified. Please complete registration or contact support.',
          403,
          { isActive: false, isVerified: false }
        );
      }
    }

    const result = await otpService.generateAndSendAuthOTP(phone, purpose);
    return sendSuccess(res, {
      phone,
      expiresAt: result.expiresAt,
      devOtp: result.devOtp // Only populated in non-production
    }, 'OTP sent successfully to your mobile number.');
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const { otp, role = 'CUSTOMER' } = req.body;
    if (!isValidPhone(phone) || !otp) {
      return sendError(res, 'A valid 10-digit mobile number and OTP are required.', 400);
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

    // Strict guard for Customer Login: NEVER auto-create accounts during login
    if (role.toUpperCase() === 'CUSTOMER') {
      if (!user) {
        return sendError(
          res,
          "You don't have an account yet. Please register first.",
          404,
          { isRegistered: false, requiresRegistration: true }
        );
      }
      if (user.isActive === false || user.isVerified === false) {
        return sendError(
          res,
          'Your account is inactive or unverified. Please complete registration or contact support.',
          403,
          { isActive: false, isVerified: false }
        );
      }
    }

    if (!user) {
      return sendError(res, 'Account not found. Please register first.', 404, { isRegistered: false });
    }

    if (user.isBlocked) {
      return sendError(res, 'This account is blocked. Contact support.', 403);
    }

    const verification = await otpService.verifyAuthOTP(phone, otp, 'LOGIN');
    if (!verification.success) {
      return sendError(res, verification.message, 400);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const tokenVersion = user.tokenVersion || 0;
    const token = createToken(user._id, user.role, tokenVersion);
    const refreshToken = createRefreshToken(user._id, user.role, tokenVersion);

    return sendSuccess(res, {
      token,
      refreshToken,
      isNewUser: false,
      user: {
        id: user._id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        profilePhoto: user.profilePhoto || '',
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

export async function checkCustomerPhone(req, res, next) {
  try {
    const phone = normalizePhone(req.body?.phone ?? req.query?.phone);
    if (!isValidPhone(phone)) {
      return sendError(res, 'Please enter a valid 10-digit mobile number.', 400);
    }

    const user = await User.findOne({ phone }).select('role isActive isBlocked isVerified');
    if (!user) {
      return sendSuccess(res, {
        phone,
        exists: false,
        isRegistered: false,
        isActive: false,
        isVerified: false,
        isBlocked: false
      }, 'Mobile number is available for registration.');
    }

    return sendSuccess(res, {
      phone,
      exists: true,
      isRegistered: true,
      role: user.role,
      isActive: user.isActive !== false,
      isVerified: user.isVerified !== false,
      isBlocked: Boolean(user.isBlocked)
    }, 'This mobile number is already registered. Please log in.');
  } catch (err) {
    next(err);
  }
}

export async function customerRegisterSendOtp(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    if (!isValidPhone(phone)) {
      return sendError(res, 'Please enter a valid 10-digit mobile number.', 400);
    }

    const existing = await User.findOne({ phone }).select('_id');
    if (existing) {
      return sendError(
        res,
        'This mobile number is already registered. Please log in.',
        409,
        { alreadyRegistered: true, phone }
      );
    }

    const result = await otpService.generateAndSendAuthOTP(phone, 'REGISTRATION');
    return sendSuccess(res, {
      phone,
      expiresAt: result.expiresAt,
      devOtp: result.devOtp
    }, 'Verification OTP sent for registration.');
  } catch (err) {
    next(err);
  }
}

export async function customerRegisterVerifyOtp(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const otp = String(req.body.otp || '').trim();
    if (!isValidPhone(phone) || !/^\d{4}$/.test(otp)) {
      return sendError(res, 'Valid 10-digit mobile number and 4-digit OTP are required.', 400);
    }

    const existing = await User.findOne({ phone }).select('_id');
    if (existing) {
      return sendError(
        res,
        'This mobile number is already registered. Please log in.',
        409,
        { alreadyRegistered: true }
      );
    }

    const verification = await otpService.verifyAuthOTP(phone, otp, 'REGISTRATION');
    if (!verification.success) {
      return sendError(res, verification.message, 400);
    }

    const registrationToken = jwt.sign(
      { phone, purpose: 'CUSTOMER_REGISTRATION', otpVerified: true },
      ENV.JWT_SECRET,
      { expiresIn: '20m' }
    );

    return sendSuccess(res, {
      phone,
      verified: true,
      registrationToken
    }, 'Mobile number verified. Complete your registration details.');
  } catch (err) {
    next(err);
  }
}

export async function customerRegisterComplete(req, res, next) {
  try {
    const {
      registrationToken,
      name,
      email,
      password,
      profilePhoto = '',
      street,
      locality,
      city,
      pincode,
      state = '',
      landmark = '',
      addressLabel = 'Home'
    } = req.body;

    if (!registrationToken) {
      return sendError(res, 'Mobile OTP verification is required before completing registration.', 401);
    }

    let decoded;
    try {
      decoded = jwt.verify(registrationToken, ENV.JWT_SECRET);
    } catch {
      return sendError(res, 'Registration verification session expired. Please verify OTP again.', 401);
    }

    if (decoded?.purpose !== 'CUSTOMER_REGISTRATION' || !decoded?.otpVerified || !isValidPhone(decoded.phone)) {
      return sendError(res, 'Invalid registration verification token.', 401);
    }

    const phone = normalizePhone(req.body.phone || decoded.phone);
    if (phone !== decoded.phone) {
      return sendError(res, 'Verified mobile number cannot be altered during registration.', 400);
    }

    if (!name || String(name).trim().length < 2) {
      return sendError(res, 'Full name is required (at least 2 characters).', 400);
    }
    if (!isValidEmail(email)) {
      return sendError(res, 'Please enter a valid email address.', 400);
    }
    if (!password || String(password).length < 6) {
      return sendError(res, 'Password must be at least 6 characters long.', 400);
    }
    if (!street || !String(street).trim() || !locality || !String(locality).trim() || !city || !String(city).trim()) {
      return sendError(res, 'Complete delivery address (street, locality, and city) is required.', 400);
    }
    const cleanPin = String(pincode || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanPin)) {
      return sendError(res, 'A valid 6-digit PIN code is required.', 400);
    }

    const existing = await User.findOne({ phone }).select('_id');
    if (existing) {
      return sendError(
        res,
        'This mobile number is already registered. Please log in.',
        409,
        { alreadyRegistered: true }
      );
    }

    const user = await User.create({
      phone,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      password: String(password),
      profilePhoto: String(profilePhoto || ''),
      role: 'CUSTOMER',
      isActive: true,
      isVerified: true,
      isBlocked: false,
      tokenVersion: 0,
      lastLoginAt: new Date()
    });

    let address;
    try {
      address = await DeliveryAddress.create({
        customer: user._id,
        label: ['Home', 'Work', 'Family', 'Other'].includes(addressLabel) ? addressLabel : 'Home',
        recipientName: user.name,
        phone: user.phone,
        street: String(street).trim(),
        locality: String(locality).trim(),
        city: String(city).trim(),
        state: String(state || '').trim(),
        landmark: String(landmark || '').trim(),
        pincode: cleanPin,
        isDefault: true
      });

      await CustomerProfile.create({
        user: user._id,
        savedAddresses: [address._id],
        defaultLocation: {
          label: `${address.locality}, ${address.city}`,
          locality: address.locality,
          city: address.city,
          state: address.state,
          pincode: address.pincode
        }
      });
    } catch (setupErr) {
      await DeliveryAddress.deleteMany({ customer: user._id });
      await CustomerProfile.deleteMany({ user: user._id });
      await User.findByIdAndDelete(user._id);
      throw setupErr;
    }

    const token = createToken(user._id, user.role, user.tokenVersion);
    const refreshToken = createRefreshToken(user._id, user.role, user.tokenVersion);

    return sendSuccess(res, {
      token,
      refreshToken,
      user: {
        id: user._id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        profilePhoto: user.profilePhoto || '',
        role: user.role,
        isActive: user.isActive,
        isVerified: user.isVerified
      },
      defaultAddress: address
    }, 'Customer account registered successfully!', 201);
  } catch (err) {
    if (err?.code === 11000) {
      return sendError(res, 'This mobile number is already registered. Please log in.', 409, { alreadyRegistered: true });
    }
    next(err);
  }
}

export async function customerLoginSendOtp(req, res, next) {
  req.body = { ...(req.body || {}), role: 'CUSTOMER', purpose: 'LOGIN' };
  return sendOtp(req, res, next);
}

export async function customerLoginVerifyOtp(req, res, next) {
  req.body = { ...(req.body || {}), role: 'CUSTOMER' };
  return verifyOtp(req, res, next);
}

export async function refreshAccessToken(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return sendError(res, 'Refresh token is required.', 400);
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, ENV.JWT_REFRESH_SECRET);
    } catch {
      return sendError(res, 'Refresh token expired or invalid. Please log in again.', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user || user.isBlocked || user.isActive === false || user.isVerified === false) {
      return sendError(res, 'Account is unavailable or unauthorized.', 401);
    }

    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (user.tokenVersion || 0)) {
      return sendError(res, 'Refresh session has been invalidated. Please log in again.', 401);
    }

    const tokenVersion = user.tokenVersion || 0;
    const token = createToken(user._id, user.role, tokenVersion);
    const nextRefreshToken = createRefreshToken(user._id, user.role, tokenVersion);

    return sendSuccess(res, {
      token,
      refreshToken: nextRefreshToken
    }, 'Session refreshed.');
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    }
    return sendSuccess(res, { loggedOut: true }, 'Logged out successfully.');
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

    const rawIdentifier = String(emailOrPhone || '').trim();
    const normalizedIdentifierPhone = normalizePhone(rawIdentifier);

    let user = await User.findOne({
      $or: [
        { email: rawIdentifier.toLowerCase() },
        { phone: rawIdentifier },
        ...(isValidPhone(normalizedIdentifierPhone) ? [{ phone: normalizedIdentifierPhone }] : [])
      ]
    }).select('+password');

    if (!user && (normalizedIdentifierPhone === ENV.ADMIN_PHONE || normalizedIdentifierPhone === '8319955741')) {
      await ensureSuperAdmin();
      user = await User.findOne({ phone: normalizedIdentifierPhone }).select('+password');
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

