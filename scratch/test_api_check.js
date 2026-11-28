async function run() {
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrPhone: '8319955741', password: 'AdminPassword@2026' })
    }).then(r => r.json());

    console.log('Login result:', loginRes.success ? 'SUCCESS' : 'FAILED', loginRes.message || '');
    if (!loginRes.success) {
      console.log('Login failed with:', loginRes);
      return;
    }
    const token = loginRes.data.token;
    console.log('Role:', loginRes.data.user?.role);

    const dashRes = await fetch('http://localhost:5000/api/admin/settlements/dashboard', {
      headers: { 'Authorization': 'Bearer ' + token }
    }).then(r => r.json());

    console.log('Dashboard success:', dashRes.success);
    console.log('KPIs:', dashRes.data.kpis);
    console.log('Vendors count:', dashRes.data.vendors.length);
    if (dashRes.data.vendors.length > 0) {
      const v = dashRes.data.vendors[0];
      console.log('First vendor:', v.kitchenName, 'City:', v.city, 'Pending: Rs', v.pendingSettlementRupees, 'Status:', v.settlementStatus);
      
      const detRes = await fetch('http://localhost:5000/api/admin/settlements/vendor/' + v.vendorId, {
        headers: { 'Authorization': 'Bearer ' + token }
      }).then(r => r.json());
      console.log('Vendor details success:', detRes.success, 'Orders:', detRes.data.orders.length, 'Settlements:', detRes.data.settlementHistory.length);
    }
  } catch (err) {
    console.error('Error running test:', err);
  }
}
run();
