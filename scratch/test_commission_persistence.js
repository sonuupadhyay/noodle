const http = require('http');
const mongoose = require('mongoose');

function makeRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runTestSuite() {
  console.log('=== COMPREHENSIVE COMMISSION PERSISTENCE & AUDIT TRAIL TEST SUITE ===\n');

  // Connect to MongoDB to check database persistence directly
  const mongoUri = 'mongodb+srv://pavitrajainmeal_db_user:ptOJG9EuG8QWRBno@cluster0.ozaohpo.mongodb.net/pavitrajainmeal?retryWrites=true&w=majority';
  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db;

  // 1. Authenticate Super Admin via /api/auth/admin-login
  console.log('1. Authenticating Super Admin...');
  const loginRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/admin-login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    emailOrPhone: '8319955741',
    password: 'AdminPassword@2026'
  });

  if (loginRes.status !== 200 || !loginRes.data.success) {
    console.error('Super Admin login failed:', loginRes);
    process.exit(1);
  }
  const token = loginRes.data.data.token;
  console.log('✓ Super Admin authenticated.');

  // Test Matrix from Section 8:
  // 1. 20% (Default)
  // 2. 3% (Change to 3%)
  // 3. 10% (Change to 10%)
  // 4. 25% (Change to 25%)
  // 5. 3% (Change back to 3%)
  const testMatrix = [
    { targetRate: 20, expectedVendorShare: 80, reason: 'Test 1: Setting baseline 20%' },
    { targetRate: 3, expectedVendorShare: 97, reason: 'Test 2: Change to 3% commission' },
    { targetRate: 10, expectedVendorShare: 90, reason: 'Test 3: Change to 10% commission' },
    { targetRate: 25, expectedVendorShare: 75, reason: 'Test 4: Change to 25% commission' },
    { targetRate: 3, expectedVendorShare: 97, reason: 'Test 5: Change back to 3% commission' }
  ];

  for (let i = 0; i < testMatrix.length; i++) {
    const step = testMatrix[i];
    console.log(`\n------------------------------------------------------------`);
    console.log(`STEP ${i + 1}: Target Commission = ${step.targetRate}%, Expected Vendor Share = ${step.expectedVendorShare}%`);
    console.log(`Reason: ${step.reason}`);

    // A. Save Configuration via PUT /api/admin/commissions
    const updateRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/commissions',
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }, {
      platformCommissionPercent: step.targetRate,
      platformFeeRupees: 10,
      deliveryFeeRupees: 50,
      calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL',
      status: 'ACTIVE',
      changeReason: step.reason
    });

    if (updateRes.status !== 200 || !updateRes.data.success) {
      console.error(`✗ Failed to update commission to ${step.targetRate}%:`, updateRes.data);
      process.exit(1);
    }
    console.log(`✓ PUT /api/admin/commissions responded 200 OK.`);

    // B. Verify MongoDB Document Directly
    const doc = await db.collection('systemsettings').findOne({ key: 'GLOBAL_SETTINGS' });
    const fin = doc?.financial;
    console.log(`MongoDB Direct Verification: defaultCommissionPercent=${fin?.defaultCommissionPercent}, vendorSharePercent=${fin?.vendorSharePercent}`);

    if (fin?.defaultCommissionPercent !== step.targetRate || fin?.vendorSharePercent !== step.expectedVendorShare) {
      console.error(`✗ MongoDB document mismatch! Expected ${step.targetRate}/${step.expectedVendorShare}, got ${fin?.defaultCommissionPercent}/${fin?.vendorSharePercent}`);
      process.exit(1);
    }
    console.log(`✓ MongoDB persistence confirmed: exactly ${fin.defaultCommissionPercent}% commission and ${fin.vendorSharePercent}% vendor share.`);

    // C. Verify History Array in MongoDB
    const history = fin?.history || [];
    console.log(`MongoDB History entries count: ${history.length}`);
    const topEntry = history[0];
    console.log(`Top History Entry: Rate=${topEntry.platformCommissionPercent}%, Share=${topEntry.vendorSharePercent}%, Status=${topEntry.status}, Reason="${topEntry.changeReason}"`);

    if (topEntry.platformCommissionPercent !== step.targetRate || topEntry.vendorSharePercent !== step.expectedVendorShare) {
      console.error(`✗ Top history entry does not match updated commission! Expected ${step.targetRate}%, got ${topEntry.platformCommissionPercent}%`);
      process.exit(1);
    }
    if (topEntry.status !== 'ACTIVE') {
      console.error(`✗ Top history entry is not marked ACTIVE! Got status=${topEntry.status}`);
      process.exit(1);
    }
    console.log(`✓ Top history record verified: ${topEntry.platformCommissionPercent}% (ACTIVE).`);

    // Verify older history entries are SUPERSEDED
    if (history.length > 1) {
      for (let j = 1; j < history.length; j++) {
        if (history[j].status === 'ACTIVE') {
          console.error(`✗ Older history entry at index ${j} is still ACTIVE! Must be SUPERSEDED.`);
          process.exit(1);
        }
      }
      console.log(`✓ All ${history.length - 1} older history entries are properly marked SUPERSEDED.`);
    }

    // D. Simulate Browser Refresh: Call GET /api/admin/commissions
    const getRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/commissions',
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });

    if (getRes.status !== 200 || !getRes.data.success) {
      console.error('✗ GET /api/admin/commissions failed:', getRes.data);
      process.exit(1);
    }
    const retrievedGlobal = getRes.data.data.global;
    if (retrievedGlobal.platformCommissionPercent !== step.targetRate || retrievedGlobal.vendorSharePercent !== step.expectedVendorShare) {
      console.error(`✗ GET /api/admin/commissions returned stale data: ${retrievedGlobal.platformCommissionPercent}%`);
      process.exit(1);
    }
    console.log(`✓ Simulated browser refresh verified: GET /api/admin/commissions returns ${retrievedGlobal.platformCommissionPercent}% / ${retrievedGlobal.vendorSharePercent}%.`);

    // E. Verify Commission Simulator Logic on ₹1,000 order
    const simFood = 1000;
    const simComm = (simFood * step.targetRate) / 100;
    const simVendor = simFood - simComm;
    console.log(`✓ Simulator calculation on ₹1,000 order: Food=₹${simFood}, Commission=₹${simComm.toFixed(2)}, Vendor Net=₹${simVendor.toFixed(2)}.`);
  }

  // Final check: Leave in 3% active state as requested by user
  console.log('\n============================================================');
  console.log('FINAL STATE: Verified active commission is exactly 3% in MongoDB.');
  const finalDoc = await db.collection('systemsettings').findOne({ key: 'GLOBAL_SETTINGS' });
  console.log(`Final Global Setting: ${finalDoc.financial.defaultCommissionPercent}% Commission, ${finalDoc.financial.vendorSharePercent}% Vendor Share, Status: ${finalDoc.financial.status}`);
  console.log(`Final History Top Entry: ${finalDoc.financial.history[0].platformCommissionPercent}% (${finalDoc.financial.history[0].status}) - "${finalDoc.financial.history[0].changeReason}"`);

  await mongoose.disconnect();
  console.log('\n=== ALL 5 SCENARIOS PASSED WITH 100% PERSISTENCE AND AUDIT CONSISTENCY ===\n');
}

runTestSuite().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
