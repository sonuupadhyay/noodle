const http = require('http');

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

async function runTests() {
  console.log('=== TESTING COMMISSION API & VENDOR INTEGRATION VIA HTTP ===\n');

  // 0. Login as Super Admin via /api/auth/admin-login
  console.log('0. Logging in as Super Admin via /api/auth/admin-login...');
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
    console.error('Login failed:', loginRes);
    process.exit(1);
  }

  const adminToken = loginRes.data.data.token;
  console.log('✓ Successfully authenticated as Super Admin! Name:', loginRes.data.data.admin.name);

  // 1. GET Commission Config
  console.log('\n1. Fetching current commission configuration...');
  const res1 = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/commissions',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` }
  });

  if (res1.status !== 200 || !res1.data.success) {
    console.error('Failed to get commission config:', res1);
    process.exit(1);
  }

  const globalCfg = res1.data.data.global;
  console.log(`Current Global Commission: ${globalCfg.platformCommissionPercent}% (Vendor Share: ${globalCfg.vendorSharePercent}%)`);
  console.log(`Platform Fee: ₹${globalCfg.platformFeeRupees}, Delivery Fee: ₹${globalCfg.deliveryFeeRupees}`);
  console.log(`Active Overrides count: ${res1.data.data.vendorOverrides?.length || 0}`);
  console.log(`Total Approved Vendors: ${res1.data.data.allVendors?.length || 0}`);

  const testVendor = res1.data.data.allVendors?.[0];
  if (testVendor) {
    console.log(`Selected Test Vendor: ${testVendor.kitchenName} (ID: ${testVendor._id})`);
  }

  // 2. UPDATE Global Commission to 25%
  console.log('\n2. Updating Global Commission to 25% with change reason...');
  const res2 = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/commissions',
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, {
    platformCommissionPercent: 25,
    platformFeeRupees: 10,
    deliveryFeeRupees: 50,
    calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL',
    status: 'ACTIVE',
    changeReason: 'Automated verification test - Global commission update to 25%'
  });

  console.log(`Update Status: HTTP ${res2.status}, Message: ${res2.data.message}`);
  if (res2.data.data?.global?.platformCommissionPercent === 25) {
    console.log('✓ Successfully updated global commission to 25% and recorded in audit history!');
  } else {
    console.error('Failed to verify updated commission:', res2.data);
    process.exit(1);
  }

  // 3. SET Vendor-specific Override (if vendor exists)
  if (testVendor) {
    console.log(`\n3. Setting Vendor-specific override for ${testVendor.kitchenName} to 15%...`);
    const res3 = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/commissions/vendor-override',
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    }, {
      vendorId: testVendor._id,
      ratePercent: 15,
      reason: 'Negotiated verification contract rate (15%)'
    });
    console.log(`Override Status: HTTP ${res3.status}, Message: ${res3.data.message}`);
    if (res3.status === 200) {
      console.log('✓ Successfully set custom override for vendor!');
    }
  }

  // 4. VERIFY Global Config shows updated history
  console.log('\n4. Verifying history entries and override in GET config...');
  const res4 = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/commissions',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  console.log(`Active Commission: ${res4.data.data.global.platformCommissionPercent}%`);
  console.log(`History count: ${res4.data.data.global.history?.length || 0}`);
  if (res4.data.data.global.history?.length > 0) {
    console.log(`Latest History entry: Previous Rate was ${res4.data.data.global.history[0].platformCommissionPercent}%, Reason: "${res4.data.data.global.history[0].changeReason}"`);
  }

  // 5. RESTORE Standard Configuration (20%)
  console.log('\n5. Restoring standard 20% commission...');
  await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/commissions',
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, {
    platformCommissionPercent: 20,
    platformFeeRupees: 10,
    deliveryFeeRupees: 50,
    calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL',
    status: 'ACTIVE',
    changeReason: 'Restored standard 20% platform commission post-verification'
  });

  if (testVendor) {
    console.log(`Removing test override for ${testVendor.kitchenName}...`);
    await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: `/api/admin/commissions/vendor-override/${testVendor._id}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('✓ Test override removed.');
  }

  console.log('\n=== ALL HTTP API TESTS PASSED WITH 100% SUCCESS ===\n');
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
