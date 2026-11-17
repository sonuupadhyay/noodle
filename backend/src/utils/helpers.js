import crypto from 'crypto';

/**
 * Mask PNR number showing only last 3 digits (e.g. *******123)
 */
export function maskPNR(pnr) {
  if (!pnr || typeof pnr !== 'string') return '';
  if (pnr.length <= 4) return '***';
  return '*'.repeat(pnr.length - 3) + pnr.slice(-3);
}

/**
 * Mask phone number (e.g. +91 98*** **345)
 */
export function maskPhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 10) return '***';
  return clean.slice(0, 2) + '******' + clean.slice(-2);
}

/**
 * Format paise to INR string (e.g. 50000 -> "₹500.00")
 */
export function formatPaise(paise) {
  if (typeof paise !== 'number') return '₹0.00';
  return `₹${(paise / 100).toFixed(2)}`;
}

/**
 * Generate cryptographically secure numeric OTP (4 or 6 digits)
 */
export function generateNumericOTP(length = 4) {
  const digits = '0123456789';
  let otp = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    otp += digits[bytes[i] % 10];
  }
  return otp;
}

/**
 * Hash string (such as OTP or Token) with SHA-256
 */
export function hashString(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Generate Unique Order Number
 */
export function generateOrderNumber() {
  const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomStr = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PJM-${dateStr}-${randomStr}`;
}

