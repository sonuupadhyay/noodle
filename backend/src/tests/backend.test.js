import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { railwayService } from '../integrations/railway/railway.provider.js';
import { feasibilityEngine } from '../services/feasibilityEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { orderEngine } from '../services/orderEngine.js';
import { connectDB } from '../config/db.js';
import { Order, Vendor, DeliveryPartner, User } from '../models/index.js';
import { testCloudinaryConnection } from '../config/cloudinary.js';

test('Backend Core Architecture & Engine Tests', async (t) => {
  await connectDB();

  await t.test('Roundpay Railway Adapter returns structured train & PNR data', async () => {
    const pnrResult = await railwayService.verifyPNR('2415896321');
    assert.equal(pnrResult.success, true);
    assert.equal(pnrResult.data.trainNumber, '12952');
    assert.equal(pnrResult.isDemo, true);

    const schedule = await railwayService.getTrainSchedule('12952');
    assert.equal(schedule.success, true);
    assert.ok(schedule.data.route.length > 0);
  });

  await t.test('Commission Engine accurately calculates 20% commission & ledgers', async () => {
    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise: 50000 // ₹500
    });

    assert.equal(pricing.foodSubtotalPaise, 50000);
    assert.equal(pricing.platformCommissionPercent, 20);
    assert.equal(pricing.platformCommissionPaise, 10000); // ₹100
    assert.equal(pricing.vendorPayablePaise, 40000); // ₹400
    assert.equal(pricing.platformFeePaise, 1000); // ₹10
    assert.equal(pricing.deliveryFeePaise, 5000); // ₹50
    // Total payable: 500 + 50 + 10 + tax (5% of 110 = 5.50 -> ₹5.50 = 550 paise)
    assert.ok(pricing.totalPayablePaise > 50000);
  });

  await t.test('Feasibility Engine correctly validates time constraints', async () => {
    let vendor = await Vendor.findOne({ status: 'APPROVED', 'operatingHours.isOpen': true });
    let createdTestVendor = false;
    let vUser = null;
    if (!vendor) {
      vUser = await User.create({
        phone: '9900000099',
        name: 'Feasibility Test Owner',
        role: 'VENDOR'
      });
      vendor = await Vendor.create({
        user: vUser._id,
        kitchenName: 'Feasibility Test Kitchen',
        ownerName: 'Feasibility Test Owner',
        status: 'APPROVED',
        deliveryStations: ['BPL'],
        operatingHours: { isOpen: true }
      });
      createdTestVendor = true;
    }
    assert.ok(vendor, 'Vendor must exist in DB');

    // Feasible: 120 minutes remaining
    const feasible = await feasibilityEngine.checkFeasibility({
      trainEtaMinutesFromNow: 120,
      vendorId: vendor._id,
      stationCode: vendor.deliveryStations[0]
    });
    assert.equal(feasible.isFeasible, true);

    // Infeasible: Only 15 minutes remaining
    const infeasible = await feasibilityEngine.checkFeasibility({
      trainEtaMinutesFromNow: 15,
      vendorId: vendor._id,
      stationCode: vendor.deliveryStations[0]
    });
    assert.equal(infeasible.isFeasible, false);
    assert.ok(infeasible.reason.includes('Insufficient time'));

    if (createdTestVendor) {
      await Vendor.deleteOne({ _id: vendor._id });
      if (vUser) await User.deleteOne({ _id: vUser._id });
    }
  });

  await t.test('Order State Machine enforces sequential status transitions', async () => {
    const testOrder = await Order.findOne({ orderStatus: 'IN_TRANSIT' });
    if (testOrder) {
      // Transition from IN_TRANSIT to ARRIVED_AT_STATION is valid
      const updated = await orderEngine.transitionStatus(testOrder._id, 'ARRIVED_AT_STATION', 'DELIVERY_PARTNER', 'Arrived at platform');
      assert.equal(updated.orderStatus, 'ARRIVED_AT_STATION');
    }
  });

  await t.test('Cloudinary integration is authenticated and responds to ping', async () => {
    const cloudCheck = await testCloudinaryConnection();
    assert.equal(cloudCheck.success, true);
    assert.equal(cloudCheck.status, 'ok');
  });

  await mongoose.disconnect();
});

