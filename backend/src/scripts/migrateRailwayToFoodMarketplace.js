import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKUP_DIR = path.resolve(__dirname, '../../backups');

const LEGACY_ORDER_UNSET = {
  trainNumber: '',
  trainName: '',
  pnrNumber: '',
  stationId: '',
  stationCode: '',
  stationName: '',
  deliveryStationCode: '',
  coachNumber: '',
  berthNumber: '',
  seatNumber: '',
  journeyDate: '',
  boardingStation: ''
};

async function collectAudit(db) {
  const users = db.collection('users');
  const orders = db.collection('orders');
  const vendors = db.collection('vendors');
  const deliveryPartners = db.collection('deliverypartners');

  const legacyUsers = await users.find({ role: 'RAILWAY_OPERATIONS_MANAGER' }).toArray();
  const legacyOrders = await orders.find({
    $or: [
      { orderStatus: 'ARRIVED_AT_STATION' },
      { trainNumber: { $exists: true } },
      { pnrNumber: { $exists: true } },
      { stationId: { $exists: true } },
      { stationCode: { $exists: true } },
      { deliveryStationCode: { $exists: true } },
      { berthNumber: { $exists: true } },
      { coachNumber: { $exists: true } },
      { journeyDate: { $exists: true } }
    ]
  }).toArray();
  const legacyVendors = await vendors.find({
    $or: [
      { stationCodes: { $exists: true } },
      { stationId: { $exists: true } }
    ]
  }).toArray();
  const legacyPartners = await deliveryPartners.find({
    $or: [
      { stationCodes: { $exists: true } },
      { stationCode: { $exists: true } },
      { assignedStation: { $exists: true } }
    ]
  }).toArray();

  return { legacyUsers, legacyOrders, legacyVendors, legacyPartners };
}

async function runMigration(execute = false) {
  await connectDB();
  const db = mongoose.connection.db;
  const audit = await collectAudit(db);

  console.log('--- Noodle Railway -> Food Marketplace Migration Audit ---');
  console.log(`Legacy railway admin roles found : ${audit.legacyUsers.length}`);
  console.log(`Legacy railway orders found      : ${audit.legacyOrders.length}`);
  console.log(`Legacy railway vendors found     : ${audit.legacyVendors.length}`);
  console.log(`Legacy railway partners found    : ${audit.legacyPartners.length}`);

  if (!execute) {
    console.log('Dry-run complete. No database records were modified. Pass --execute to migrate with backup.');
    await mongoose.disconnect();
    return;
  }

  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `pre-marketplace-migration-${timestamp}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ createdAt: new Date().toISOString(), ...audit }, null, 2));
  console.log(`Backup written safely to: ${backupPath}`);

  const users = db.collection('users');
  const orders = db.collection('orders');
  const vendors = db.collection('vendors');
  const deliveryPartners = db.collection('deliverypartners');

  if (audit.legacyUsers.length > 0) {
    await users.updateMany(
      { role: 'RAILWAY_OPERATIONS_MANAGER' },
      { $set: { role: 'OPERATIONS_MANAGER' } }
    );
  }

  for (const ord of audit.legacyOrders) {
    const setFields = {};
    if (ord.orderStatus === 'ARRIVED_AT_STATION') {
      setFields.orderStatus = 'OUT_FOR_DELIVERY';
    }
    if (ord.journeyDate && !ord.deliveryDate) {
      setFields.deliveryDate = ord.journeyDate;
    }
    const updateDoc = { $unset: LEGACY_ORDER_UNSET };
    if (Object.keys(setFields).length > 0) {
      updateDoc.$set = setFields;
    }
    await orders.updateOne({ _id: ord._id }, updateDoc);
  }

  for (const v of audit.legacyVendors) {
    const updateDoc = { $unset: { stationCodes: '', stationId: '' } };
    if ((!v.serviceCities || v.serviceCities.length === 0) && Array.isArray(v.stationCodes) && v.stationCodes.length > 0) {
      updateDoc.$set = { serviceCities: v.stationCodes };
    }
    await vendors.updateOne({ _id: v._id }, updateDoc);
  }

  for (const p of audit.legacyPartners) {
    const updateDoc = { $unset: { stationCodes: '', stationCode: '', assignedStation: '' } };
    if ((!p.serviceCities || p.serviceCities.length === 0) && Array.isArray(p.stationCodes) && p.stationCodes.length > 0) {
      updateDoc.$set = { serviceCities: p.stationCodes };
    }
    await deliveryPartners.updateOne({ _id: p._id }, updateDoc);
  }

  console.log('Migration complete. To revert, run: node src/scripts/migrateRailwayToFoodMarketplace.js --rollback "' + backupPath + '"');
  await mongoose.disconnect();
}

async function runRollback(backupFilePath) {
  if (!backupFilePath || !fs.existsSync(backupFilePath)) {
    throw new Error(`Backup file not found: ${backupFilePath}`);
  }
  const snapshot = JSON.parse(fs.readFileSync(backupFilePath, 'utf8'));
  await connectDB();
  const db = mongoose.connection.db;

  const restoreCollection = async (name, docs) => {
    const col = db.collection(name);
    for (const doc of docs || []) {
      const { _id, ...rest } = doc;
      await col.replaceOne({ _id: new mongoose.Types.ObjectId(_id) }, { _id: new mongoose.Types.ObjectId(_id), ...rest }, { upsert: true });
    }
  };

  await restoreCollection('users', snapshot.legacyUsers);
  await restoreCollection('orders', snapshot.legacyOrders);
  await restoreCollection('vendors', snapshot.legacyVendors);
  await restoreCollection('deliverypartners', snapshot.legacyPartners);

  console.log(`Rollback restored from: ${backupFilePath}`);
  await mongoose.disconnect();
}

const args = process.argv.slice(2);
const rollbackIdx = args.indexOf('--rollback');
if (rollbackIdx !== -1) {
  runRollback(args[rollbackIdx + 1]).catch((err) => {
    console.error('Rollback failed:', err);
    process.exit(1);
  });
} else {
  const shouldExecute = args.includes('--execute');
  runMigration(shouldExecute).catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
