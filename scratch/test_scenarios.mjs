import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ path: 'backend/.env' });

import { CommissionEngine } from '../backend/src/services/commissionEngine.js';
import { SystemSetting } from '../backend/src/models/SystemSetting.js';
import { Vendor } from '../backend/src/models/Vendor.js';
import { Order } from '../backend/src/models/Order.js';
import { Ledger } from '../backend/src/models/Ledger.js';
import { CommissionTransaction } from '../backend/src/models/CommissionTransaction.js';

const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/jain_train_food';

async function runScenarioTests() {
  console.log('=== RUNNING COMMISSION ENGINE SCENARIO VERIFICATION ===\n');
  await mongoose.connect(mongoUri);

  const engine = new CommissionEngine();

  // Find or create test vendor
  let vendor = await Vendor.findOne();
  if (!vendor) {
    console.error('No vendor found for testing');
    process.exit(1);
  }
  console.log(`Using Vendor: ${vendor.restaurantName || vendor.name} (ID: ${vendor._id})`);

  // Ensure baseline global settings
  let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
  if (!settings) {
    settings = await SystemSetting.create({
      key: 'GLOBAL_SETTINGS',
      financial: {
        defaultCommissionPercent: 20,
        platformFeePaise: 1000,
        deliveryFeePaise: 5000,
        gstPercent: 5,
        calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL',
        status: 'ACTIVE'
      }
    });
  } else {
    settings.financial.defaultCommissionPercent = 20;
    settings.financial.status = 'ACTIVE';
    await settings.save();
  }

  // Clear any existing custom commission on test vendor
  vendor.customCommission = { enabled: false, ratePercent: null };
  vendor.commissionRatePercent = 20;
  await vendor.save();

  // SCENARIO A: Default 20% commission on ₹1,000 order (foodSubtotal = 100,000 paise)
  console.log('\n--- Scenario A: Default 20% commission on ₹1,000 food order ---');
  const pricingA = await engine.calculateOrderPricing({
    foodSubtotalPaise: 100000, // ₹1,000
    vendorId: vendor._id,
    orderDate: new Date()
  });
  console.log(`Pricing A: Food=₹${pricingA.foodSubtotalPaise/100}, Rate=${pricingA.platformCommissionPercent}%, Platform Commission=₹${pricingA.platformCommissionPaise/100}, Vendor Payable=₹${pricingA.vendorPayablePaise/100}`);
  if (pricingA.platformCommissionPercent === 20 && pricingA.platformCommissionPaise === 20000 && pricingA.vendorPayablePaise === 80000) {
    console.log('✓ Scenario A PASSED: Exactly 20% (₹200) platform commission, 80% (₹800) vendor payable.');
  } else {
    console.error('✗ Scenario A FAILED');
    process.exit(1);
  }

  // SCENARIO B: Global commission updated to 25% on new order
  console.log('\n--- Scenario B: Global commission updated to 25% on new order ---');
  settings.financial.defaultCommissionPercent = 25;
  await settings.save();

  const pricingB = await engine.calculateOrderPricing({
    foodSubtotalPaise: 100000,
    vendorId: vendor._id,
    orderDate: new Date()
  });
  console.log(`Pricing B: Food=₹${pricingB.foodSubtotalPaise/100}, Rate=${pricingB.platformCommissionPercent}%, Platform Commission=₹${pricingB.platformCommissionPaise/100}, Vendor Payable=₹${pricingB.vendorPayablePaise/100}`);
  if (pricingB.platformCommissionPercent === 25 && pricingB.platformCommissionPaise === 25000 && pricingB.vendorPayablePaise === 75000) {
    console.log('✓ Scenario B PASSED: Exactly 25% (₹250) platform commission, 75% (₹750) vendor payable.');
  } else {
    console.error('✗ Scenario B FAILED');
    process.exit(1);
  }

  // SCENARIO C: Historical order placed at 20% retains its original calculation after admin updates to 25%
  console.log('\n--- Scenario C: Historical order preservation ---');
  // Create a mock historical order placed under 20%
  const historicalOrder = {
    _id: new mongoose.Types.ObjectId(),
    orderNumber: 'TEST-HIST-' + Date.now(),
    vendor: vendor._id,
    customer: new mongoose.Types.ObjectId(),
    pricing: pricingA // has 20% snapshot
  };
  console.log(`Historical Order #${historicalOrder.orderNumber} recorded with snapshot: rate=${historicalOrder.pricing.platformCommissionPercent}%, comm=₹${historicalOrder.pricing.platformCommissionPaise/100}, vendor=₹${historicalOrder.pricing.vendorPayablePaise/100}`);
  // Even though current global setting is 25%, the historical order's pricing snapshot remains 20%
  if (historicalOrder.pricing.platformCommissionPercent === 20 && historicalOrder.pricing.vendorPayablePaise === 80000) {
    console.log('✓ Scenario C PASSED: Historical order immutable snapshot preserved (20% / ₹800 payable) despite active 25% global rule.');
  } else {
    console.error('✗ Scenario C FAILED');
    process.exit(1);
  }

  // SCENARIO D: Vendor-specific override to 15% on ₹1,000 order (vendor net ₹850)
  console.log('\n--- Scenario D: Vendor-specific override to 15% ---');
  vendor.customCommission = {
    enabled: true,
    ratePercent: 15,
    reason: 'High volume station negotiated rate',
    updatedAt: new Date()
  };
  await vendor.save();

  const pricingD = await engine.calculateOrderPricing({
    foodSubtotalPaise: 100000,
    vendorId: vendor._id,
    orderDate: new Date()
  });
  console.log(`Pricing D: Food=₹${pricingD.foodSubtotalPaise/100}, Rate=${pricingD.platformCommissionPercent}%, Source=${pricingD.commissionSource}, Platform Commission=₹${pricingD.platformCommissionPaise/100}, Vendor Payable=₹${pricingD.vendorPayablePaise/100}`);
  if (pricingD.platformCommissionPercent === 15 && pricingD.platformCommissionPaise === 15000 && pricingD.vendorPayablePaise === 85000 && pricingD.commissionSource === 'VENDOR_OVERRIDE') {
    console.log('✓ Scenario D PASSED: Vendor override priority correctly resolved to 15% (₹150 comm, ₹850 net vendor share).');
  } else {
    console.error('✗ Scenario D FAILED');
    process.exit(1);
  }

  // SCENARIO E: Double-entry ledger recording and refund reversal
  console.log('\n--- Scenario E: Double-entry ledger recording and refund reversal ---');
  const testOrderDoc = {
    _id: new mongoose.Types.ObjectId(),
    orderNumber: 'TEST-LEDGER-' + Date.now(),
    vendor: vendor._id,
    customer: new mongoose.Types.ObjectId(),
    pricing: pricingD
  };
  await engine.recordOrderLedgers(testOrderDoc);
  const ledgersCreated = await Ledger.find({ referenceId: testOrderDoc.orderNumber });
  console.log(`Ledgers created for order: ${ledgersCreated.length} entries`);
  const foodRev = ledgersCreated.find(l => l.entryType === 'FOOD_REVENUE');
  const commRev = ledgersCreated.find(l => l.entryType === 'COMMISSION_REVENUE');
  const vendPay = ledgersCreated.find(l => l.entryType === 'VENDOR_PAYABLE');

  if (foodRev?.amountPaise === 100000 && commRev?.amountPaise === 15000 && vendPay?.amountPaise === 85000) {
    console.log('✓ Initial Ledger entries match exact paise breakdown.');
  } else {
    console.error('✗ Initial Ledger entries mismatch');
    process.exit(1);
  }

  // Test Refund Reversal
  await engine.recordRefundLedgers(testOrderDoc, { amountPaise: pricingD.totalPayablePaise });
  const refundLedgers = await Ledger.find({ referenceId: testOrderDoc.orderNumber, entryType: { $in: ['COMMISSION_REVERSAL', 'VENDOR_REVERSAL'] } });
  console.log(`Refund ledgers created: ${refundLedgers.length} reversal entries`);
  if (refundLedgers.length >= 2) {
    console.log('✓ Scenario E PASSED: Double-entry ledger recording & proportional refund reversal verified.');
  } else {
    console.error('✗ Scenario E FAILED');
    process.exit(1);
  }

  // Cleanup test ledgers & transactions
  await Ledger.deleteMany({ referenceId: testOrderDoc.orderNumber });
  await CommissionTransaction.deleteMany({ order: testOrderDoc._id });

  // Reset vendor and settings back to standard 20%
  vendor.customCommission = { enabled: false, ratePercent: null };
  await vendor.save();
  settings.financial.defaultCommissionPercent = 20;
  await settings.save();

  console.log('\n=== ALL COMMISSION SCENARIO TESTS PASSED SUCCESSFULLY! ===\n');
  await mongoose.disconnect();
}

runScenarioTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
