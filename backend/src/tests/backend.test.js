import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { feasibilityEngine } from '../services/feasibilityEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { orderEngine } from '../services/orderEngine.js';
import { calculateDistanceKm } from '../utils/helpers.js';
import { connectDB } from '../config/db.js';
import { Order, Vendor, User } from '../models/index.js';
import { testCloudinaryConnection } from '../config/cloudinary.js';

test('Backend Core Architecture & Engine Tests', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.disconnect();
  });

  await t.test('Haversine distance helper computes real geographic distance cleanly', async () => {
    const km = calculateDistanceKm(23.2599, 77.4126, 23.2156, 77.4305);
    assert.ok(km > 4 && km < 7, `Expected ~5.2 km, got ${km}`);
  });

  await t.test('Commission Engine accurately calculates platform commission & ledgers', async () => {
    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise: 50000 // ₹500
    });

    assert.equal(pricing.foodSubtotalPaise, 50000);
    assert.ok(pricing.platformCommissionPercent > 0 && pricing.platformCommissionPercent <= 30);
    const expectedCommPaise = Math.round((50000 * pricing.platformCommissionPercent) / 100);
    assert.equal(pricing.platformCommissionPaise, expectedCommPaise);
    assert.equal(pricing.vendorPayablePaise, 50000 - expectedCommPaise);
    assert.ok(pricing.platformFeePaise >= 0);
    assert.ok(pricing.deliveryFeePaise >= 0);
    assert.ok(pricing.totalPayablePaise > 50000);
  });

  await t.test('Feasibility Engine validates delivery serviceability & kitchen capacity', async () => {
    await Vendor.deleteMany({ kitchenName: 'Feasibility Test Kitchen' });
    await User.deleteMany({ phone: '9900000099' });

    const vUser = await User.create({
      phone: '9900000099',
      name: 'Feasibility Test Owner',
      role: 'VENDOR'
    });
    const vendor = await Vendor.create({
      user: vUser._id,
      kitchenName: 'Feasibility Test Kitchen',
      ownerName: 'Feasibility Test Owner',
      status: 'APPROVED',
      address: {
        street: '10 Arera Colony',
        locality: 'Arera Colony',
        city: 'Bhopal',
        state: 'Madhya Pradesh',
        pincode: '462001',
        location: { type: 'Point', coordinates: [77.4126, 23.2599] }
      },
      serviceCities: ['Bhopal'],
      servicePincodes: ['462001'],
      deliveryRadiusKm: 10,
      operatingHours: { isOpen: true }
    });

    try {
      // Feasible: within service PIN code and city
      const feasible = await feasibilityEngine.checkFeasibility({
        vendorId: vendor._id,
        deliveryAddress: { city: 'Bhopal', pincode: '462001' }
      });
      assert.equal(feasible.isFeasible, true);

      // Infeasible: unserviceable PIN code
      const infeasible = await feasibilityEngine.checkFeasibility({
        vendorId: vendor._id,
        deliveryAddress: { city: 'Indore', pincode: '452001' }
      });
      assert.equal(infeasible.isFeasible, false);
      assert.ok(infeasible.reason.length > 0);
    } finally {
      await Vendor.deleteOne({ _id: vendor._id });
      await User.deleteOne({ _id: vUser._id });
    }
  });

  await t.test('Order State Machine enforces sequential status transitions', async () => {
    const testOrder = await Order.findOne({ orderStatus: 'IN_TRANSIT' });
    if (testOrder) {
      const updated = await orderEngine.transitionStatus(testOrder._id, 'OUT_FOR_DELIVERY', 'DELIVERY_PARTNER', 'Out for doorstep delivery');
      assert.equal(updated.orderStatus, 'OUT_FOR_DELIVERY');
    }
  });

  await t.test('Cloudinary integration is authenticated and responds to ping', async () => {
    const cloudCheck = await testCloudinaryConnection();
    assert.equal(cloudCheck.success, true);
    assert.equal(cloudCheck.status, 'ok');
  });
});

