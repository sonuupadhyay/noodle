import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  BRAND_NAME: process.env.BRAND_NAME || 'Noodle',
  TAGLINE: process.env.TAGLINE || 'Craving Great Food, Delivered Hot & Fast to Your Door.',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/noodle',
  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  
  JWT_SECRET: process.env.JWT_SECRET || 'change_this_jwt_secret_in_env',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'change_this_refresh_secret_in_env',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

  PAYMENT_GATEWAY_PROVIDER: process.env.PAYMENT_GATEWAY_PROVIDER || 'cod',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',

  SMS_PROVIDER: process.env.SMS_PROVIDER || 'mock',
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY || '',

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  CLOUDINARY_URL: process.env.CLOUDINARY_URL || '',

  FRONTEND_CUSTOMER_URL: process.env.FRONTEND_CUSTOMER_URL || 'https://jaintrainfood.vercel.app',
  FRONTEND_VENDOR_URL: process.env.FRONTEND_VENDOR_URL || 'https://jaintrainfood-x12g.vercel.app',
  FRONTEND_DELIVERY_URL: process.env.FRONTEND_DELIVERY_URL || 'https://jaintrainfood-delivery.vercel.app',
  FRONTEND_ADMIN_URL: process.env.FRONTEND_ADMIN_URL || 'https://jaintrainfood-admin.vercel.app',

  ADMIN_PHONE: process.env.ADMIN_PHONE || process.env.SUPER_ADMIN_PHONE || '8319955741',
  SUPER_ADMIN_PHONE: process.env.SUPER_ADMIN_PHONE || process.env.ADMIN_PHONE || '8319955741',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@pavitrajainmeals.com',
};

