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

async function testVendorEarnings() {
  console.log('=== VERIFYING VENDOR EARNINGS DYNAMIC DATA ===\n');

  const vendorPhone = '7890000000';
  console.log(`1. Requesting OTP for vendor ${vendorPhone}...`);
  const otpRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/send-otp',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { phone: vendorPhone, role: 'VENDOR' });

  const devOtp = otpRes.data?.data?.devOtp;
  console.log('OTP response status:', otpRes.status, 'devOtp:', devOtp);

  // Verify OTP
  console.log('2. Verifying OTP...');
  const verifyRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/verify-otp',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { phone: vendorPhone, otp: devOtp, role: 'VENDOR' });

  if (verifyRes.status !== 200 || !verifyRes.data.success) {
    console.error('Vendor verify OTP failed:', verifyRes);
    process.exit(1);
  }

  const vendorToken = verifyRes.data.data.token;
  console.log('✓ Vendor authenticated! Name:', verifyRes.data.data.user.name);

  // 3. Fetch Vendor Earnings
  console.log('\n3. Calling GET /api/vendor/earnings...');
  const earningsRes = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: '/api/vendor/earnings',
    method: 'GET',
    headers: { Authorization: `Bearer ${vendorToken}` }
  });

  console.log('Earnings response status:', earningsRes.status);
  const data = earningsRes.data?.data;
  if (data) {
    console.log('Current Platform Commission Rate:', data.currentCommissionPercent + '%');
    console.log('Current Vendor Share Rate:', data.currentVendorSharePercent + '%');
    console.log('Is Custom Commission:', data.isCustomCommission);
    console.log('Gross Sales:', '₹' + data.totalEarningsRupees);
    console.log('Platform Commission Deducted:', '₹' + data.platformCommissionRupees);
    console.log('Net Vendor Payable:', '₹' + data.vendorShareRupees);
    console.log('Delivered Orders count:', data.orderDeductions?.length || 0);

    if (data.orderDeductions?.length > 0) {
      console.log('Sample order deduction ledger item:', data.orderDeductions[0]);
    }
  }

  console.log('\n=== VENDOR EARNINGS DYNAMIC VERIFICATION COMPLETED ===');
}

testVendorEarnings().catch(console.error);
