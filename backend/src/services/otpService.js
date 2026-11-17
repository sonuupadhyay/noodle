import { OtpRequest } from '../models/OtpRequest.js';
import { generateNumericOTP, hashString } from '../utils/helpers.js';
import { ENV } from '../config/env.js';
import { logger } from '../utils/logger.js';

export class OtpService {
  /**
   * Generate and send OTP for login/auth
   */
  async generateAndSendAuthOTP(phone, purpose = 'LOGIN') {
    const rawOtp = generateNumericOTP(4);
    const hashed = hashString(rawOtp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any previous pending OTP for this phone & purpose
    await OtpRequest.deleteMany({ phone, purpose });

    const record = await OtpRequest.create({
      phone,
      hashedOtp: hashed,
      devOtp: ENV.NODE_ENV !== 'production' ? rawOtp : undefined,
      purpose,
      expiresAt
    });

    logger.info(`[OTP Service] Generated OTP for phone ${phone.slice(0, 4)}****: [Purpose: ${purpose}]`);

    return {
      success: true,
      expiresAt,
      // Provide devOtp during development/demo so user can test authentication immediately
      devOtp: ENV.NODE_ENV !== 'production' ? rawOtp : undefined
    };
  }

  /**
   * Verify an authentication OTP
   */
  async verifyAuthOTP(phone, inputOtp, purpose = 'LOGIN') {
    const record = await OtpRequest.findOne({
      phone,
      purpose,
      isVerified: false,
      expiresAt: { $gt: new Date() }
    });

    if (!record) {
      return { success: false, message: 'OTP expired or not found. Please request a new OTP.' };
    }

    if (record.attempts >= 5) {
      await OtpRequest.deleteOne({ _id: record._id });
      return { success: false, message: 'Maximum verification attempts exceeded. Please request a new OTP.' };
    }

    const inputHash = hashString(inputOtp);
    if (inputHash !== record.hashedOtp) {
      record.attempts += 1;
      await record.save();
      return {
        success: false,
        message: `Invalid OTP. ${5 - record.attempts} attempts remaining.`
      };
    }

    record.isVerified = true;
    await record.save();
    return { success: true };
  }
}

export const otpService = new OtpService();

