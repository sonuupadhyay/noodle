const { CommissionEngine } = require('../backend/src/services/commissionEngine.js');
const mongoose = require('mongoose');

async function testResolution() {
  console.log('=== VERIFYING COMMISSION ENGINE RATE RESOLUTION WITH 3% GLOBAL ===\n');

  const mongoUri = 'mongodb+srv://pavitrajainmeal_db_user:ptOJG9EuG8QWRBno@cluster0.ozaohpo.mongodb.net/pavitrajainmeal?retryWrites=true&w=majority';
  await mongoose.connect(mongoUri);

  const engine = new CommissionEngine();

  // Test 1: Global resolution (no vendor or standard vendor without override)
  const globalResult = await engine.resolveCommissionRate({});
  console.log('Global Resolution:', globalResult);
  if (globalResult.ratePercent === 3 && globalResult.vendorSharePercent === 97) {
    console.log('✓ Global resolution returns 3% commission and 97% vendor share.');
  } else {
    console.error('✗ Global resolution mismatch:', globalResult);
    process.exit(1);
  }

  // Test 2: Standard Vendor without override
  const standardVendor = await mongoose.connection.db.collection('vendors').findOne({ 'customCommission.enabled': { $ne: true } });
  if (standardVendor) {
    const stdResult = await engine.resolveCommissionRate({ vendorId: standardVendor._id });
    console.log(`Standard Vendor (${standardVendor.kitchenName}): Rate=${stdResult.ratePercent}%, Share=${stdResult.vendorSharePercent}%, Source=${stdResult.source}`);
    if (stdResult.ratePercent === 3 && stdResult.vendorSharePercent === 97) {
      console.log('✓ Standard vendor without override correctly inherits 3% global commission.');
    } else {
      console.error('✗ Standard vendor rate mismatch:', stdResult);
      process.exit(1);
    }
  }

  // Test 3: Vendor with Override (e.g. Manoj kitchen with 15%)
  const overrideVendor = await mongoose.connection.db.collection('vendors').findOne({ 'customCommission.enabled': true });
  if (overrideVendor) {
    const overrideResult = await engine.resolveCommissionRate({ vendorId: overrideVendor._id });
    console.log(`Override Vendor (${overrideVendor.kitchenName}): Rate=${overrideResult.ratePercent}%, Share=${overrideResult.vendorSharePercent}%, Source=${overrideResult.source}`);
    if (overrideResult.ratePercent === overrideVendor.customCommission.ratePercent && overrideResult.source === 'VENDOR_OVERRIDE') {
      console.log(`✓ Vendor override protected: Manoj kitchen maintains ${overrideResult.ratePercent}% despite global 3% setting.`);
    } else {
      console.error('✗ Override vendor rate mismatch:', overrideResult);
      process.exit(1);
    }
  }

  // Test 4: Order calculation on ₹1,000 for standard vendor (under 3%)
  const orderPricing = await engine.calculateOrderPricing({
    foodSubtotalPaise: 100000,
    vendorId: standardVendor?._id
  });
  console.log('\nOrder Pricing on ₹1,000 under 3% global rate:');
  console.log(`- Food Subtotal: ₹${orderPricing.foodSubtotalPaise / 100}`);
  console.log(`- Platform Commission (${orderPricing.platformCommissionPercent}%): ₹${orderPricing.platformCommissionPaise / 100}`);
  console.log(`- Vendor Payable: ₹${orderPricing.vendorPayablePaise / 100}`);
  console.log(`- Delivery Fee: ₹${orderPricing.deliveryFeePaise / 100}`);
  console.log(`- Platform Fee: ₹${orderPricing.platformFeePaise / 100}`);
  console.log(`- Tax (5% on ₹30+₹10 = ₹40): ₹${orderPricing.taxPaise / 100}`);
  console.log(`- Total Customer Payable: ₹${orderPricing.totalPayablePaise / 100}`);

  if (orderPricing.platformCommissionPercent === 3 && orderPricing.platformCommissionPaise === 3000 && orderPricing.vendorPayablePaise === 97000) {
    console.log('✓ Order pricing calculates exactly ₹30.00 commission and ₹970.00 vendor payable!');
  } else {
    console.error('✗ Order pricing mismatch:', orderPricing);
    process.exit(1);
  }

  await mongoose.disconnect();
  console.log('\n=== ALL RESOLUTION AND PRICING TESTS PASSED! ===');
}

testResolution().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
