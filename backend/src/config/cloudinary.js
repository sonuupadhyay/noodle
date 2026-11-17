import { v2 as cloudinary } from 'cloudinary';
import { ENV } from './env.js';
import { logger } from '../utils/logger.js';

cloudinary.config({
  cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
  api_key: ENV.CLOUDINARY_API_KEY,
  api_secret: ENV.CLOUDINARY_API_SECRET,
  secure: true
});

/**
 * Test Cloudinary API connection
 */
export async function testCloudinaryConnection() {
  try {
    const res = await cloudinary.api.ping();
    logger.info(`[Cloudinary] Connection successful: ${JSON.stringify(res)}`);
    return { success: true, status: res.status };
  } catch (err) {
    logger.error(`[Cloudinary] Connection failed: ${err.message}`);
    return { success: false, error: err.message };
  }
}

export default cloudinary;

