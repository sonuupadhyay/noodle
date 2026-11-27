import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  BRAND_NAME: process.env.BRAND_NAME || 'Pavitra Jain Meals',
  TAGLINE: process.env.TAGLINE || 'Shuddh Jain Bhojan, Ab Har Railway Safar Mein.',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://pavitrajainmeal_db_user:ptOJG9EuG8QWRBno@cluster0.ozaohpo.mongodb.net/pavitrajainmeal?retryWrites=true&w=majority',
  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  
  JWT_SECRET: process.env.JWT_SECRET || 'pavitra_jwt_super_secure_2026_production_key_443',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'pavitra_jwt_refresh_secure_2026_key_778',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

  RAILKIT_API_KEY: process.env.RAILKIT_API_KEY || 'railkit_db402641c01c7c32b52b6cdbb5706c586ec92b6c98b5711c',
  RAILKIT_CACHE_TTL_TRAIN_SEC: parseInt(process.env.RAILKIT_CACHE_TTL_TRAIN_SEC || '86400', 10),
  RAILKIT_CACHE_TTL_STATION_SEC: parseInt(process.env.RAILKIT_CACHE_TTL_STATION_SEC || '604800', 10),
  RAILKIT_CACHE_TTL_LIVE_SEC: parseInt(process.env.RAILKIT_CACHE_TTL_LIVE_SEC || '180', 10),

  ROUNDPAY_BASE_URL: process.env.ROUNDPAY_BASE_URL || 'https://api.roundpay.net',
  ROUNDPAY_API_KEY: process.env.ROUNDPAY_API_KEY || '',
  ROUNDPAY_API_SECRET: process.env.ROUNDPAY_API_SECRET || '',
  ROUNDPAY_USERNAME: process.env.ROUNDPAY_USERNAME || '',
  ROUNDPAY_PASSWORD: process.env.ROUNDPAY_PASSWORD || '',
  ROUNDPAY_MOCK_MODE: process.env.ROUNDPAY_MOCK_MODE !== 'false',

  PAYMENT_GATEWAY_PROVIDER: process.env.PAYMENT_GATEWAY_PROVIDER || 'mock',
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

