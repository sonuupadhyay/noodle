import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { ENV } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import restaurantRoutes from './routes/restaurantRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';
import deliveryRoutes from './routes/deliveryRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import translateRoutes from './routes/translateRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

const app = express();

// Security Middlewares - CSP disabled to permit external Google fonts, maps & images
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false
}));

const allowedOrigins = [
  ENV.FRONTEND_CUSTOMER_URL,
  ENV.FRONTEND_VENDOR_URL,
  ENV.FRONTEND_DELIVERY_URL,
  ENV.FRONTEND_ADMIN_URL,
  'https://jaintrainfood.vercel.app',
  'https://jaintrainfood-admin.vercel.app',
  'https://jaintrainfood-x12g.vercel.app',
  'https://jaintrainfood-delivery.vercel.app',
  'https://jaintrainfood.onrender.com',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Allow dev origins gracefully
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// General Rate Limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  message: { success: false, message: 'Too many requests from this IP, please try again later.' }
});
app.use('/api', generalLimiter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Noodle Backend',
    timestamp: new Date().toISOString(),
    env: ENV.NODE_ENV
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/customer/auth', authRoutes); // Customer API group alias
app.use('/api/vendor/auth', authRoutes); // Vendor API group alias
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/reviews', reviewRoutes);

// Unmatched API routes return 404 JSON instead of HTML
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} not found`
  });
});

// Helper to mount an SPA sub-app
const mountSpa = (prefix, distPath) => {
  if (fs.existsSync(distPath)) {
    app.use(prefix, express.static(distPath));

    app.get([prefix, `${prefix}/*`], (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      if (path.extname(req.path)) {
        return res.status(404).send('Asset not found');
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
};

// Mount 4 Frontend Portals
const adminDist = path.join(rootDir, 'apps/admin/dist');
const deliveryDist = path.join(rootDir, 'apps/delivery/dist');
const vendorDist = path.join(rootDir, 'apps/vendor/dist');
const customerDist = path.join(rootDir, 'apps/customer/dist');

mountSpa('/admin', adminDist);
mountSpa('/delivery', deliveryDist);
mountSpa('/vendor', vendorDist);

// Root Customer Portal SPA
if (fs.existsSync(customerDist)) {
  app.use(express.static(customerDist));

  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api')) return next();
    if (path.extname(req.path)) {
      return res.status(404).send('Asset not found');
    }
    res.sendFile(path.join(customerDist, 'index.html'));
  });
}

// Error Handling Middleware
app.use(errorHandler);

export default app;
