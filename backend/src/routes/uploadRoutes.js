import express from 'express';
import { uploadMiddleware, uploadToCloudinary } from '../services/uploadService.js';
import { testCloudinaryConnection } from '../config/cloudinary.js';
import { ENV } from '../config/env.js';

const router = express.Router();

/**
 * GET /api/upload/status
 * Check Cloudinary connection health
 */
router.get('/status', async (req, res) => {
  const result = await testCloudinaryConnection();
  return res.json({
    success: result.success,
    data: {
      provider: 'Cloudinary',
      cloudName: ENV.CLOUDINARY_CLOUD_NAME,
      configured: true,
      status: result.status || 'unknown',
      error: result.error || null
    }
  });
});

/**
 * POST /api/upload/image
 * Upload single image (Food item, category, banner, profile, kitchen photo)
 * Accepts either 'image' or 'file' field name
 */
router.post('/image', (req, res, next) => {
  uploadMiddleware.fields([
    { name: 'image', maxCount: 1 },
    { name: 'file', maxCount: 1 }
  ])(req, res, (err) => {
    if (err) return next(err);
    req.file = req.files?.image?.[0] || req.files?.file?.[0];
    next();
  });
}, async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided in "image" or "file" field.'
      });
    }

    const folder = req.body.folder || 'pavitra-jain-meals/images';
    const uploadResult = await uploadToCloudinary(req.file.buffer, {
      folder,
      resourceType: 'image'
    });

    return res.status(201).json({
      success: true,
      message: 'Image uploaded successfully to Cloudinary',
      data: uploadResult
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/upload/document
 * Upload verification documents (FSSAI, Aadhaar, Driving License, PDF/Image)
 */
router.post('/document', (req, res, next) => {
  uploadMiddleware.fields([
    { name: 'document', maxCount: 1 },
    { name: 'file', maxCount: 1 }
  ])(req, res, (err) => {
    if (err) return next(err);
    req.file = req.files?.document?.[0] || req.files?.file?.[0];
    next();
  });
}, async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No document file provided in "document" or "file" field.'
      });
    }

    const folder = req.body.folder || 'pavitra-jain-meals/documents';
    const uploadResult = await uploadToCloudinary(req.file.buffer, {
      folder,
      resourceType: 'auto'
    });

    return res.status(201).json({
      success: true,
      message: 'Document uploaded successfully to Cloudinary',
      data: uploadResult
    });
  } catch (err) {
    next(err);
  }
});

export default router;

