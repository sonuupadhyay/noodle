import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import { User, CustomerProfile, DeliveryAddress, OtpRequest } from '../models/index.js';

async function apiRequest(baseUrl, path, { method = 'POST', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json();
  return { status: res.status, data };
}

test('Customer Registration, Login, OTP Security, Refresh Token & Logout Workflow', async (t) => {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const unregPhone = '9898980001';
  const regPhone = '9898980002';
  const inactivePhone = '9898980003';
  const testPhones = [unregPhone, regPhone, inactivePhone];

  async function cleanupTestRecords() {
    const users = await User.find({ phone: { $in: testPhones } }).select('_id');
    const userIds = users.map((u) => u._id);
    if (userIds.length > 0) {
      await CustomerProfile.deleteMany({ user: { $in: userIds } });
      await DeliveryAddress.deleteMany({ customer: { $in: userIds } });
    }
    await OtpRequest.deleteMany({ phone: { $in: testPhones } });
    await User.deleteMany({ phone: { $in: testPhones } });
  }

  await cleanupTestRecords();

  t.after(async () => {
    await cleanupTestRecords();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  });

  let issuedRegistrationToken = '';
  let accessToken = '';
  let refreshToken = '';

  await t.test('1. Unregistered customer login send-otp and verify-otp are blocked without creating account', async () => {
    const sendRes = await apiRequest(baseUrl, '/auth/customer/login/send-otp', {
      body: { phone: unregPhone }
    });
    assert.equal(sendRes.status, 404);
    assert.equal(sendRes.data.success, false);
    assert.match(sendRes.data.message, /You don't have an account yet\. Please register first\./i);

    const legacyVerifyRes = await apiRequest(baseUrl, '/auth/verify-otp', {
      body: { phone: unregPhone, otp: '1234', role: 'CUSTOMER' }
    });
    assert.equal(legacyVerifyRes.status, 404);
    assert.equal(legacyVerifyRes.data.success, false);
    assert.match(legacyVerifyRes.data.message, /Please register first/i);

    const createdUser = await User.findOne({ phone: unregPhone });
    assert.equal(createdUser, null, 'Login attempt must never auto-create customer account');
  });

  await t.test('2. New customer checks phone, verifies registration OTP, and completes registration', async () => {
    const checkRes = await apiRequest(baseUrl, '/auth/customer/check-phone', {
      body: { phone: regPhone }
    });
    assert.equal(checkRes.status, 200);
    assert.equal(checkRes.data.data.exists, false);

    const otpRes = await apiRequest(baseUrl, '/auth/customer/register/send-otp', {
      body: { phone: regPhone }
    });
    assert.equal(otpRes.status, 200);
    assert.ok(/^\d{4}$/.test(otpRes.data.data.devOtp), 'Non-prod OTP should be generated');

    const verifyRes = await apiRequest(baseUrl, '/auth/customer/register/verify-otp', {
      body: { phone: regPhone, otp: otpRes.data.data.devOtp }
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.data.verified, true);
    assert.ok(verifyRes.data.data.registrationToken);
    issuedRegistrationToken = verifyRes.data.data.registrationToken;

    // Account must not exist before step 3 submission
    assert.equal(await User.findOne({ phone: regPhone }), null);

    const completeRes = await apiRequest(baseUrl, '/auth/customer/register/complete', {
      body: {
        registrationToken: issuedRegistrationToken,
        phone: regPhone,
        name: 'Aarav Jain',
        email: 'aarav.jain@example.com',
        password: 'password123',
        street: '42 Ahimsa Enclave',
        locality: 'MP Nagar',
        city: 'Bhopal',
        state: 'Madhya Pradesh',
        landmark: 'Near Mandir',
        pincode: '462011',
        addressLabel: 'Home'
      }
    });
    assert.equal(completeRes.status, 201);
    assert.equal(completeRes.data.success, true);
    assert.ok(completeRes.data.data.token);
    assert.ok(completeRes.data.data.refreshToken);
    assert.equal(completeRes.data.data.user.isActive, true);
    assert.equal(completeRes.data.data.user.isVerified, true);

    const savedUser = await User.findOne({ phone: regPhone });
    assert.ok(savedUser);
    assert.equal(savedUser.role, 'CUSTOMER');
    assert.equal(savedUser.isActive, true);
    assert.equal(savedUser.isVerified, true);

    const savedProfile = await CustomerProfile.findOne({ user: savedUser._id });
    assert.ok(savedProfile);
    assert.equal(savedProfile.savedAddresses.length, 1);

    const savedAddress = await DeliveryAddress.findOne({ customer: savedUser._id });
    assert.ok(savedAddress);
    assert.equal(savedAddress.pincode, '462011');
  });

  await t.test('3. Duplicate mobile number on registration check, send-otp, and complete is rejected with 409', async () => {
    const checkExisting = await apiRequest(baseUrl, '/auth/customer/check-phone', {
      body: { phone: regPhone }
    });
    assert.equal(checkExisting.status, 200);
    assert.equal(checkExisting.data.data.exists, true);
    assert.match(checkExisting.data.message, /already registered\. Please log in/i);

    const dupOtpRes = await apiRequest(baseUrl, '/auth/customer/register/send-otp', {
      body: { phone: regPhone }
    });
    assert.equal(dupOtpRes.status, 409);
    assert.match(dupOtpRes.data.message, /already registered\. Please log in/i);

    const dupCompleteRes = await apiRequest(baseUrl, '/auth/customer/register/complete', {
      body: {
        registrationToken: issuedRegistrationToken,
        phone: regPhone,
        name: 'Duplicate User',
        email: 'dup@example.com',
        password: 'password123',
        street: '10 Main Road',
        locality: 'Arera Colony',
        city: 'Bhopal',
        pincode: '462016'
      }
    });
    assert.equal(dupCompleteRes.status, 409);
    assert.match(dupCompleteRes.data.message, /already registered\. Please log in/i);
  });

  await t.test('4. Incorrect OTP and expired OTP on login are rejected cleanly', async () => {
    const sendRes = await apiRequest(baseUrl, '/auth/customer/login/send-otp', {
      body: { phone: regPhone }
    });
    assert.equal(sendRes.status, 200);
    const validOtp = sendRes.data.data.devOtp;
    const wrongOtp = validOtp === '0000' ? '9999' : '0000';

    const badVerify = await apiRequest(baseUrl, '/auth/customer/login/verify-otp', {
      body: { phone: regPhone, otp: wrongOtp }
    });
    assert.equal(badVerify.status, 400);
    assert.match(badVerify.data.message, /Invalid OTP|Incorrect OTP/i);

    // Expire the active OTP request in MongoDB and verify expiration rejection
    await OtpRequest.updateMany(
      { phone: regPhone, purpose: 'LOGIN', isVerified: false },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } }
    );

    const expiredVerify = await apiRequest(baseUrl, '/auth/customer/login/verify-otp', {
      body: { phone: regPhone, otp: validOtp }
    });
    assert.equal(expiredVerify.status, 400);
    assert.match(expiredVerify.data.message, /expired/i);
  });

  await t.test('5. Inactive or unverified customer account cannot log in', async () => {
    await User.create({
      phone: inactivePhone,
      name: 'Inactive Customer',
      role: 'CUSTOMER',
      isActive: false,
      isVerified: false
    });

    const inactiveLogin = await apiRequest(baseUrl, '/auth/customer/login/send-otp', {
      body: { phone: inactivePhone }
    });
    assert.equal(inactiveLogin.status, 403);
    assert.match(inactiveLogin.data.message, /inactive or unverified/i);
  });

  await t.test('6. Registered active customer login OTP succeeds and protected route rejects unauthenticated calls', async () => {
    const unauthProfile = await apiRequest(baseUrl, '/customer/profile', { method: 'GET' });
    assert.equal(unauthProfile.status, 401);

    const sendRes = await apiRequest(baseUrl, '/auth/customer/login/send-otp', {
      body: { phone: regPhone }
    });
    assert.equal(sendRes.status, 200);
    const otp = sendRes.data.data.devOtp;

    const verifyRes = await apiRequest(baseUrl, '/auth/customer/login/verify-otp', {
      body: { phone: regPhone, otp }
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.success, true);
    assert.ok(verifyRes.data.data.token);
    assert.ok(verifyRes.data.data.refreshToken);
    accessToken = verifyRes.data.data.token;
    refreshToken = verifyRes.data.data.refreshToken;
  });

  await t.test('7. Session restoration, refresh token rotation, and logout tokenVersion invalidation', async () => {
    const meRes = await apiRequest(baseUrl, '/auth/me', {
      method: 'GET',
      token: accessToken
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data.user.phone, regPhone);

    const refreshRes = await apiRequest(baseUrl, '/auth/refresh-token', {
      body: { refreshToken }
    });
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.data.data.token);
    assert.ok(refreshRes.data.data.refreshToken);

    const refreshedAccess = refreshRes.data.data.token;
    const latestRefresh = refreshRes.data.data.refreshToken;

    const logoutRes = await apiRequest(baseUrl, '/auth/logout', {
      method: 'POST',
      token: refreshedAccess
    });
    assert.equal(logoutRes.status, 200);

    // Both previously issued access token and refresh token must now be invalid
    const staleMeRes = await apiRequest(baseUrl, '/auth/me', {
      method: 'GET',
      token: refreshedAccess
    });
    assert.equal(staleMeRes.status, 401);

    const staleRefreshRes = await apiRequest(baseUrl, '/auth/refresh-token', {
      body: { refreshToken: latestRefresh }
    });
    assert.equal(staleRefreshRes.status, 401);
  });
});
