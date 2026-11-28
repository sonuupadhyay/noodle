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

async function testOverrideVendor() {
  console.log('=== VERIFYING OVERRIDE VENDOR EARNINGS (MANOJ KITCHEN) ===\n');

  const vendorPhone = '9713665544';
  const otpRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/send-otp',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { phone: vendorPhone, role: 'VENDOR' });

  const devOtp = otpRes.data?.data?.devOtp;

  const verifyRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/verify-otp',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { phone: vendorPhone, otp: devOtp, role: 'VENDOR' });

  const vendorToken = verifyRes.data.data.token;
  console.log('✓ Vendor authenticated:', verifyRes.data.data.user.name);

  const earningsRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/vendor/earnings',
    method: 'GET',
    headers: { Authorization: `Bearer ${vendorToken}` }
  });

  const data = earningsRes.data?.data;
  console.log('Current Commission Rate:', data.currentCommissionPercent + '%');
  console.log('Current Vendor Share:', data.currentVendorSharePercent + '%');
  console.log('Is Custom Commission:', data.isCustomCommission);
  console.log('Commission Source:', data.commissionSource);
  console.log('Commission Reason:', data.commissionReason);

  if (data.currentCommissionPercent === 15 && data.isCustomCommission === true) {
    console.log('✓ SUCCESS: Vendor-specific override (15%) is strictly preserved despite global 3% setting!');
  } else {
    console.error('✗ Vendor override failed!');
    process.exit(1);
  }
}

testOverrideVendor().catch(console.error);
