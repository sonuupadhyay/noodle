import { User } from '../models/User.js';
import { ENV } from '../config/env.js';
import { logger } from '../utils/logger.js';

export async function ensureSuperAdmin() {
  try {
    const adminPhone = ENV.ADMIN_PHONE || '8319955741';
    let admin = await User.findOne({ phone: adminPhone });

    if (!admin) {
      // Check if super admin exists with another identifier or seed phone
      admin = await User.findOne({
        $or: [
          { role: 'SUPER_ADMIN' },
          { email: ENV.ADMIN_EMAIL || 'admin@pavitrajainmeals.com' },
          { phone: '9820011111' }
        ]
      });

      if (admin) {
        admin.phone = adminPhone;
        admin.role = 'SUPER_ADMIN';
        admin.isActive = true;
        if (!admin.permissions?.length) admin.permissions = ['ALL_PERMISSIONS'];
        await admin.save();
        logger.info(`Super Admin phone updated to ${adminPhone}`);
      } else {
        const adminUser = new User({
          phone: adminPhone,
          email: ENV.ADMIN_EMAIL || 'admin@pavitrajainmeals.com',
          name: 'Super Admin',
          role: 'SUPER_ADMIN',
          permissions: ['ALL_PERMISSIONS'],
          isActive: true
        });
        adminUser.password = 'AdminPassword@2026';
        await adminUser.save();
        logger.info(`Super Admin initialized with phone: ${adminPhone}`);
      }
    } else {
      let modified = false;
      if (admin.role !== 'SUPER_ADMIN') {
        admin.role = 'SUPER_ADMIN';
        modified = true;
      }
      if (!admin.isActive) {
        admin.isActive = true;
        modified = true;
      }
      if (!admin.permissions?.includes('ALL_PERMISSIONS')) {
        admin.permissions = ['ALL_PERMISSIONS'];
        modified = true;
      }
      if (modified) {
        await admin.save();
        logger.info(`User with phone ${adminPhone} verified as active SUPER_ADMIN`);
      }
    }
    return admin;
  } catch (err) {
    logger.error(`Failed to ensure Super Admin user: ${err.message}`);
    return null;
  }
}
