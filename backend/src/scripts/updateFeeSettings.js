import 'dotenv/config';
import mongoose from 'mongoose';
import { SystemSetting } from '../models/SystemSetting.js';

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas.');

  let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
  if (!settings) {
    settings = new SystemSetting({ key: 'GLOBAL_SETTINGS' });
  }

  if (!settings.financial) settings.financial = {};
  settings.financial.platformFeePaise = 0;
  settings.financial.gstPercent = 0;

  await settings.save();
  console.log('Saved settings:', {
    platformFeePaise: settings.financial.platformFeePaise,
    gstPercent: settings.financial.gstPercent,
    defaultCommissionPercent: settings.financial.defaultCommissionPercent,
    deliveryFeePaise: settings.financial.deliveryFeePaise
  });

  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
