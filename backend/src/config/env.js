import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  BRAND_NAME: process.env.BRAND_NAME || 'Pavitra Jain Meals',
  TAGLINE: process.env.TAGLINE || 'Shuddh Jain Bhojan, Ab Har Railway Safar Mein.',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://upadhyayasonu41_db_user:D5ePWEbeoBTmfUwv@cluster0.lwaoxct.mongodb.net/pavitra_jain_meals?retryWrites=true&w=majority',
  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  
  JWT_SECRET: process.env.JWT_SECRET || 'pavitra_jwt_super_secure_2026_production_key_443',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'pavitra_jwt_refresh_secure_2026_key_778',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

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

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || 'df21o9qn5',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '877568751356167',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '4h84xeXmTjNdlinhJLxmb5yNun8',
  CLOUDINARY_URL: process.env.CLOUDINARY_URL || 'cloudinary://877568751356167:4h84xeXmTjNdlinhJLxmb5yNun8@df21o9qn5',

  FRONTEND_CUSTOMER_URL: process.env.FRONTEND_CUSTOMER_URL || 'http://localhost:3000',
  FRONTEND_VENDOR_URL: process.env.FRONTEND_VENDOR_URL || 'http://localhost:3001',
  FRONTEND_DELIVERY_URL: process.env.FRONTEND_DELIVERY_URL || 'http://localhost:3002',
  FRONTEND_ADMIN_URL: process.env.FRONTEND_ADMIN_URL || 'http://localhost:3003',
};

