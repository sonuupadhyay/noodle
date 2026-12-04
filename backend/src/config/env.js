import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  BRAND_NAME: process.env.BRAND_NAME || 'Noodle',
  TAGLINE: process.env.TAGLINE || 'Craving Great Food, Delivered Hot & Fast to Your Door.',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://upadhyayasonu41_db_user:rqiZTCdzQBLVxjPp@cluster0.euj7nfr.mongodb.net/upadhyayasonu41_db_user?retryWrites=true&w=majority',
  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  
  JWT_SECRET: process.env.JWT_SECRET || 'pavitra_jwt_super_secure_2026_production_key_443',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'pavitra_jwt_refresh_secure_2026_key_778',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

  PAYMENT_GATEWAY_PROVIDER: process.env.PAYMENT_GATEWAY_PROVIDER || 'cod',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',

  SMS_PROVIDER: process.env.SMS_PROVIDER || 'mock',
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY || '',

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || 'oxftoxwi',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '763487819993272',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '1wf3CM1mA7AyJ1cA4iNf6_AcZlo',
  CLOUDINARY_URL: process.env.CLOUDINARY_URL || 'cloudinary://763487819993272:1wf3CM1mA7AyJ1cA4iNf6_AcZlo@oxftoxwi',

  FRONTEND_CUSTOMER_URL: process.env.FRONTEND_CUSTOMER_URL || 'https://jaintrainfood.vercel.app',
  FRONTEND_VENDOR_URL: process.env.FRONTEND_VENDOR_URL || 'https://jaintrainfood-x12g.vercel.app',
  FRONTEND_DELIVERY_URL: process.env.FRONTEND_DELIVERY_URL || 'https://jaintrainfood-delivery.vercel.app',
  FRONTEND_ADMIN_URL: process.env.FRONTEND_ADMIN_URL || 'https://jaintrainfood-admin.vercel.app',

  ADMIN_PHONE: process.env.ADMIN_PHONE || process.env.SUPER_ADMIN_PHONE || '8319955741',
  SUPER_ADMIN_PHONE: process.env.SUPER_ADMIN_PHONE || process.env.ADMIN_PHONE || '8319955741',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@pavitrajainmeals.com',
};

