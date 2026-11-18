import mongoose from 'mongoose';
import dns from 'dns';
import { ENV } from './env.js';
import { logger } from '../utils/logger.js';

// Only override DNS on Windows dev environments where local ISP DNS may fail SRV lookups
if (process.platform === 'win32') {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
  } catch (e) {
    // Ignore DNS config failure if restricted
  }
}

export async function connectDB() {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      family: 4,
      autoIndex: true
    });
    logger.info(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
}
