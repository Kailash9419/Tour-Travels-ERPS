const http = require('http');
const app = require('./index');

const server = app.listen(5055, async () => {
  console.log('Test Server listening on port 5055...');

  try {
    // 1. Health Check
    console.log('\n--- Test 1: Health Check ---');
    const health = await makeRequest('/api/health');
    console.log('Health response:', health.data);
    assert(health.statusCode === 200, 'Health check failed');
    assert(health.data.status === 'healthy', 'Status should be healthy');

    // 2. Auth Login (Super Admin)
    console.log('\n--- Test 2: Admin Login ---');
    const loginRes = await makeRequest('/api/v1/auth/login', 'POST', {
      email: 'kundan@mvdtravels.com',
      password: 'Kundan@MVD2026!'
    });
    console.log('Login response:', loginRes.data.user);
    assert(loginRes.statusCode === 200, 'Login failed');
    assert(loginRes.data.token, 'Token should be returned');
    const token = loginRes.data.token;

    // 3. Public Routes API
    console.log('\n--- Test 3: Public Routes API ---');
    const routesRes = await makeRequest('/api/v1/public/routes');
    console.log('Routes count:', routesRes.data.count);
    assert(routesRes.statusCode === 200, 'Routes API failed');
    assert(routesRes.data.count >= 6, 'Should have at least 6 default routes');

    // 4. Public Enquiry Ingestion
    console.log('\n--- Test 4: Public Enquiry Ingestion ---');
    const enqRes = await makeRequest('/api/v1/public/enquiries', 'POST', {
      name: 'Test Passenger',
      phone: '+919999988888',
      route: 'Delhi to Nainital',
      dates: '2026-10-28',
      vehicleType: 'Sedan'
    });
    console.log('Enquiry response:', enqRes.data.enquiry.id);
    assert(enqRes.statusCode === 201, 'Enquiry submission failed');
    assert(enqRes.data.whatsappRedirectUrl.includes('wa.me'), 'WhatsApp link missing');

    // 5. Admin Overview (Protected by JWT)
    console.log('\n--- Test 5: Admin Overview (Protected) ---');
    const overviewRes = await makeRequest('/api/v1/admin/overview', 'GET', null, {
      'Authorization': `Bearer ${token}`
    });
    console.log('Admin KPI:', overviewRes.data.kpi);
    assert(overviewRes.statusCode === 200, 'Admin overview failed');
    assert(overviewRes.data.kpi.totalRevenue > 0, 'Revenue should be positive');

    // 6. Conflict Detection in Booking Allocation
    console.log('\n--- Test 6: Conflict Check on Booking ---');
    // First booking
    const b1 = await makeRequest('/api/v1/admin/bookings/allocate', 'POST', {
      customerName: 'Test Booking 1',
      phone: '+918888877777',
      route: 'Haldwani to Delhi',
      pickupDate: '2026-11-01',
      vehiclePlate: 'UK 04 TA 2401',
      driverName: 'Kundan Singh Ji',
      fareQuoted: 3800
    }, { 'Authorization': `Bearer ${token}` });
    assert(b1.statusCode === 201, 'First booking should succeed');

    // Second booking on SAME date with SAME vehicle (Must trigger 409 Conflict!)
    const b2 = await makeRequest('/api/v1/admin/bookings/allocate', 'POST', {
      customerName: 'Test Booking 2 (Conflicting)',
      phone: '+917777766666',
      route: 'Haldwani to Nainital',
      pickupDate: '2026-11-01',
      vehiclePlate: 'UK 04 TA 2401',
      driverName: 'Manish Joshi Ji',
      fareQuoted: 1200
    }, { 'Authorization': `Bearer ${token}` });
    console.log('Conflict status:', b2.statusCode, b2.data.error);
    assert(b2.statusCode === 409, 'Conflict should return 409 status code');
    assert(b2.data.conflictDetected === true, 'conflictDetected should be true');

    console.log('\n=========================================');
    console.log('🎉 ALL BACKEND API TESTS PASSED 100%! 🎉');
    console.log('=========================================\n');
  } catch (err) {
    console.error('❌ Test Failure:', err.message);
  } finally {
    server.close();
  }
});

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function makeRequest(path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      ...headers,
      ...(payload ? {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      } : {})
    };

    const req = http.request({
      hostname: 'localhost',
      port: 5055,
      path,
      method,
      headers: reqHeaders
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: JSON.parse(data)
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data
          });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}
