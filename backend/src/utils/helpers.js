import crypto from 'crypto';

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
  return `NDL-${dateStr}-${randomStr}`;
}

/**
 * Compute real Haversine distance in kilometers between two [lat, lng] pairs.
 * Returns null if coordinates are invalid.
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== 'number' || typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' || typeof lng2 !== 'number' ||
    Number.isNaN(lat1) || Number.isNaN(lng1) ||
    Number.isNaN(lat2) || Number.isNaN(lng2)
  ) {
    return null;
  }
  // Ignore unset [0, 0] default coordinates
  if ((lat1 === 0 && lng1 === 0) || (lat2 === 0 && lng2 === 0)) {
    return null;
  }

  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
