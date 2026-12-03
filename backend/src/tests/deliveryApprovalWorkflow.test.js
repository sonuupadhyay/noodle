import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, DeliveryPartner } from '../models/index.js';
import { checkDeliveryPartnerStatus, updateDeliveryProfile, getDeliveryProfile } from '../controllers/deliveryController.js';
import { sendOtp, verifyOtp } from '../controllers/authController.js';

test('Delivery Partner Application Admin Review & Approval Login Workflow', async (t) => {
  await connectDB();

  const testPhone = '9900000088';
  let testUser, testPartner;

  // Clean up any existing records for testPhone
  await DeliveryPartner.deleteMany({ fullName: 'Ahimsa Fleet Runner Test' });
  await User.deleteMany({ phone: testPhone });

  await t.test('1. Setup applicant user and PENDING delivery partner application', async () => {
    testUser = await User.create({
      phone: testPhone,
      name: 'Ahimsa Fleet Runner Test',
      role: 'DELIVERY_PARTNER',
      isActive: false
    });

    testPartner = await DeliveryPartner.create({
      user: testUser._id,
      fullName: 'Ahimsa Fleet Runner Test',
      status: 'PENDING',
      workMode: 'CITY_WIDE',
      operatingCity: 'Bhopal',
      serviceCities: ['Bhopal'],
      servicePincodes: ['462001'],
      vehicle: {
        vehicleType: 'Motorcycle',
        vehicleNumber: 'MP04AB9999'
      }
    });

    assert.equal(testPartner.status, 'PENDING');
  });

  await t.test('2. Public status check reports PENDING and not approved', async () => {
    const req = { query: { phone: testPhone } };
    let responseData = null;
    const res = {
      status(code) { this.statusCode = code; return this; },
      json(data) { responseData = data; return this; }
    };

    await checkDeliveryPartnerStatus(req, res, (err) => { if (err) throw err; });
    assert.equal(responseData.success, true);
    assert.equal(responseData.data.status, 'PENDING');
    assert.equal(responseData.data.isApproved, false);
  });

  await t.test('3. Login blocked while application is PENDING admin review', async () => {
    const req = {
      body: {
        phone: testPhone,
        role: 'DELIVERY_PARTNER',
        purpose: 'LOGIN'
      }
    };
    let responseData = null;
    const res = {
      status(code) { this.statusCode = code; return this; },
      json(data) { responseData = data; return this; }
    };

    await sendOtp(req, res, (err) => { if (err) throw err; });
    assert.equal(res.statusCode, 403);
    assert.equal(responseData.success, false);
    assert.match(responseData.message, /under review by the Admin team/i);
    assert.equal(responseData.data.status, 'PENDING');
    assert.equal(responseData.data.isApproved, false);
  });

  await t.test('4. Admin accepts/approves the delivery partner application', async () => {
    testPartner.status = 'APPROVED';
    await testPartner.save();
    testUser.isActive = true;
    await testUser.save();

    const freshPartner = await DeliveryPartner.findById(testPartner._id);
    assert.equal(freshPartner.status, 'APPROVED');
  });

  await t.test('5. Public status check now reports APPROVED', async () => {
    const req = { query: { phone: testPhone } };
    let responseData = null;
    const res = {
      status(code) { this.statusCode = code; return this; },
      json(data) { responseData = data; return this; }
    };

    await checkDeliveryPartnerStatus(req, res, (err) => { if (err) throw err; });
    assert.equal(responseData.success, true);
    assert.equal(responseData.data.status, 'APPROVED');
    assert.equal(responseData.data.isApproved, true);
  });

  await t.test('6. Delivery partner can now send OTP and log in successfully', async () => {
    const req = {
      body: {
        phone: testPhone,
        role: 'DELIVERY_PARTNER',
        purpose: 'LOGIN'
      }
    };
    let responseData = null;
    const res = {
      status(code) { this.statusCode = code; return this; },
      json(data) { responseData = data; return this; }
    };

    await sendOtp(req, res, (err) => { if (err) throw err; });
    assert.equal(responseData.success, true);
    assert.ok(responseData.data.devOtp);

    // Verify OTP
    const verifyReq = {
      body: {
        phone: testPhone,
        otp: responseData.data.devOtp,
        role: 'DELIVERY_PARTNER'
      }
    };
    let verifyResponse = null;
    const verifyRes = {
      status(code) { this.statusCode = code; return this; },
      json(data) { verifyResponse = data; return this; }
    };

    await verifyOtp(verifyReq, verifyRes, (err) => { if (err) throw err; });
    assert.equal(verifyResponse.success, true);
    assert.ok(verifyResponse.data.token);
    assert.equal(verifyResponse.data.user.role, 'DELIVERY_PARTNER');
  });

  await t.test('7. Delivery partner updates profile photo and it is saved & visible on profile', async () => {
    const testPhotoUrl = 'https://res.cloudinary.com/oxftoxwi/image/upload/v12345/pavitra-jain-meals/delivery-partners/rider_face.jpg';
    const updateReq = {
      user: { _id: testUser._id },
      body: {
        profilePhotoUrl: testPhotoUrl
      }
    };
    let updateResponse = null;
    const updateRes = {
      status(code) { this.statusCode = code; return this; },
      json(data) { updateResponse = data; return this; }
    };

    await updateDeliveryProfile(updateReq, updateRes, (err) => { if (err) throw err; });
    assert.equal(updateResponse.success, true);
    assert.equal(updateResponse.data.profilePhotoUrl, testPhotoUrl);
    assert.equal(updateResponse.data.documents.profilePhotoUrl, testPhotoUrl);

    // Verify GET /delivery/profile returns the photo
    const getReq = { user: { _id: testUser._id } };
    let getResponse = null;
    const getRes = {
      status(code) { this.statusCode = code; return this; },
      json(data) { getResponse = data; return this; }
    };

    await getDeliveryProfile(getReq, getRes, (err) => { if (err) throw err; });
    assert.equal(getResponse.success, true);
    assert.equal(getResponse.data.profilePhotoUrl, testPhotoUrl);
    assert.equal(getResponse.data.user.profilePhoto, testPhotoUrl);
  });

  // Cleanup
  await DeliveryPartner.deleteMany({ fullName: 'Ahimsa Fleet Runner Test' });
  await User.deleteMany({ phone: testPhone });
  await mongoose.disconnect();
});
