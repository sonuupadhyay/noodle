import multer from 'multer';
import cloudinary from '../config/cloudinary.js';
import { logger } from '../utils/logger.js';

// Use memory storage for fast in-memory uploads without disk clutter
const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB maximum file size
  },
  fileFilter: (req, file, cb) => {
    // Allowed mimetypes: images and PDFs
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/svg+xml',
      'application/pdf'
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WebP, PDF.`), false);
    }
  }
});

/**
 * Upload a file buffer directly to Cloudinary
 * @param {Buffer} buffer - File buffer
 * @param {Object} options - Upload options (folder, tags, etc.)
 */
export async function uploadToCloudinary(buffer, options = {}) {
  const folder = options.folder || 'pavitra-jain-meals/general';
  
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: options.resourceType || 'auto',
        tags: ['pavitra_jain_meals', ...(options.tags || [])]
      },
      (error, result) => {
        if (error) {
          logger.error(`[UploadService] Cloudinary upload error: ${error.message}`);
          return reject(error);
        }
        logger.info(`[UploadService] Uploaded ${result.public_id} (${result.secure_url})`);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          bytes: result.bytes,
          width: result.width,
          height: result.height,
          createdAt: result.created_at
        });
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Upload a base64 encoded string to Cloudinary
 */
export async function uploadBase64ToCloudinary(base64Data, options = {}) {
  const folder = options.folder || 'pavitra-jain-meals/general';
  const result = await cloudinary.uploader.upload(base64Data, {
    folder,
    resource_type: options.resourceType || 'auto',
    tags: ['pavitra_jain_meals', ...(options.tags || [])]
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    format: result.format,
    bytes: result.bytes
  };
}

/**
 * Delete a resource from Cloudinary
 */
export async function deleteFromCloudinary(publicId) {
  return await cloudinary.uploader.destroy(publicId);
}

