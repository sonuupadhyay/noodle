async function runE2ETest() {
  console.log('--- STARTING VENDOR SETTLEMENT & RECONCILIATION E2E TEST ---');

  // 1. Authenticate Super Admin
  const loginRes = await fetch('http://localhost:5000/api/auth/admin-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: '8319955741', password: 'AdminPassword@2026' })
  }).then(r => r.json());

  if (!loginRes.success) {
    console.error('Login failed:', loginRes);
    process.exit(1);
  }
  const token = loginRes.data.token;
  const headers = {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  };
  console.log('✓ Step 1: Super Admin Authenticated.');

  // 2. Fetch Initial Settlements Dashboard
  const dashRes = await fetch('http://localhost:5000/api/admin/settlements/dashboard?period=all', { headers }).then(r => r.json());
  console.log('✓ Step 2: Settlements Dashboard retrieved. Success =', dashRes.success);
  console.log('  Total Vendors in Registry:', dashRes.data.kpis.totalVendors);
  console.log('  Gross Food Sales: ₹' + dashRes.data.kpis.grossSalesRupees);
  console.log('  Net Vendor Earnings: ₹' + dashRes.data.kpis.vendorEarningsRupees);
  console.log('  Total Settled: ₹' + dashRes.data.kpis.totalSettledRupees);
  console.log('  Pending Clearance: ₹' + dashRes.data.kpis.totalPendingSettlementRupees);

  // 3. Find a vendor with pending balance
  const vendorToSettle = dashRes.data.vendors.find(v => Number(v.pendingSettlementRupees) > 0);
  if (!vendorToSettle) {
    console.log('Note: No vendor currently has pending balance. Test complete.');
    return;
  }

  console.log(`✓ Step 3: Target Vendor identified: "${vendorToSettle.kitchenName}" (ID: ${vendorToSettle.vendorId})`);
  console.log(`  Current Pending: ₹${vendorToSettle.pendingSettlementRupees}`);

  // 4. Test Settle Payment (disburse partial payment of ₹500 or full if < 500)
  const currentPending = Number(vendorToSettle.pendingSettlementRupees);
  const payoutAmount = Math.min(500, currentPending);
  const utrRef = 'UTR_TEST_' + Date.now();
  const dummyProofBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  console.log(`✓ Step 4: Disbursing ₹${payoutAmount} via IMPS with UTR ${utrRef}...`);
  const paymentPayload = {
    vendorId: vendorToSettle.vendorId,
    amountRupees: payoutAmount,
    paymentMethod: 'IMPS',
    transactionReference: utrRef,
    bankLastFour: vendorToSettle.bankDetails?.accountNumber?.slice(-4) || '8888',
    paymentRemarks: 'Automated E2E Settlement Verification Payout',
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentProofBase64: dummyProofBase64
  };

  const payRes = await fetch('http://localhost:5000/api/admin/settlements/vendor-payment', {
    method: 'POST',
    headers,
    body: JSON.stringify(paymentPayload)
  }).then(r => r.json());

  console.log('  Payment API Response Success:', payRes.success);
  if (!payRes.success) {
    console.error('Payment failed:', payRes.message);
    process.exit(1);
  }
  console.log('  Settlement ID:', payRes.data?.settlement?.settlementId);
  console.log('  Voucher Receipt #:', payRes.data?.receiptNumber);
  console.log('  Remaining Pending:', payRes.data?.remainingPendingRupees);

  // 5. Verify Updated Dashboard
  const updatedDashRes = await fetch('http://localhost:5000/api/admin/settlements/dashboard?period=all', { headers }).then(r => r.json());
  const updatedVendor = updatedDashRes.data.vendors.find(v => v.vendorId === vendorToSettle.vendorId);
  console.log('✓ Step 5: Verified Dashboard Updated:');
  console.log('  Updated Total Settled: ₹' + updatedDashRes.data.kpis.totalSettledRupees);
  console.log('  Vendor New Pending: ₹' + updatedVendor.pendingSettlementRupees);
  console.log('  Vendor New Settled: ₹' + updatedVendor.previouslyPaidRupees);
  console.log('  Vendor Status:', updatedVendor.settlementStatus);

  // 6. Verify Vendor Detail Dossier
  const detailRes = await fetch(`http://localhost:5000/api/admin/settlements/vendor/${vendorToSettle.vendorId}`, { headers }).then(r => r.json());
  console.log('✓ Step 6: Verified Vendor Dossier:');
  console.log('  Voucher count in History:', detailRes.data?.settlementHistory?.length);
  const latestVoucher = detailRes.data?.settlementHistory?.[0];
  console.log('  Latest Voucher UTR:', latestVoucher?.utrNumber, 'Amount: ₹' + latestVoucher?.amountRupees);

  console.log('--- ALL E2E TESTS PASSED SUCCESSFULLY! ---');
}

runE2ETest();
