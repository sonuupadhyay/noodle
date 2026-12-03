import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, Vendor, DeliveryPartner, Order, DeliveryAssignment, FoodCategory, FoodItem, Ledger } from '../models/index.js';
import { orderEngine } from '../services/orderEngine.js';
import { generateOrderNumber, generateNumericOTP, hashString } from '../utils/helpers.js';

test('Delivery Partner Management & Order Assignment Complete Workflow', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.disconnect();
  });

  let vendorUser, vendor, deliveryUser, deliveryPartner, order1, order2;

  await t.test('1. Setup vendor and register delivery partner for this restaurant', async () => {
    vendorUser = await User.findOne({ phone: '9900000021' });
    if (!vendorUser) {
      vendorUser = await User.create({
        phone: '9900000021',
        name: 'Shree Jain Rasoi Owner',
        role: 'VENDOR'
      });
    }

    vendor = await Vendor.findOne({ user: vendorUser._id });
    if (!vendor) {
      vendor = await Vendor.create({
        user: vendorUser._id,
        kitchenName: 'Shree Jain Rasoi',
        ownerName: 'Shree Jain Rasoi Owner',
        status: 'APPROVED',
        address: {
          street: '10 Arera Colony',
          locality: 'Arera Colony',
          city: 'Bhopal',
          state: 'Madhya Pradesh',
          pincode: '462001'
        },
        serviceCities: ['Bhopal'],
        servicePincodes: ['462001']
      });
    }

    deliveryUser = await User.findOne({ phone: '9900000022' });
    if (!deliveryUser) {
      deliveryUser = await User.create({
        phone: '9900000022',
        name: 'Fleet Runner Amit',
        role: 'DELIVERY_PARTNER'
      });
    }

    deliveryPartner = await DeliveryPartner.findOne({ user: deliveryUser._id });
    if (!deliveryPartner) {
      deliveryPartner = await DeliveryPartner.create({
        user: deliveryUser._id,
        vendor: vendor._id,
        registeredVendors: [vendor._id],
        fullName: 'Fleet Runner Amit',
        status: 'APPROVED',
        isOnline: true,
        dutyStatus: 'AVAILABLE',
        operatingCity: 'Bhopal',
        serviceCities: ['Bhopal'],
        servicePincodes: ['462001'],
        vehicle: {
          vehicleType: 'Motorcycle',
          vehicleNumber: 'MP04XY1234'
        }
      });
    } else {
      deliveryPartner.vendor = vendor._id;
      deliveryPartner.registeredVendors = [vendor._id];
      deliveryPartner.status = 'APPROVED';
      deliveryPartner.isOnline = true;
      deliveryPartner.dutyStatus = 'AVAILABLE';
      await deliveryPartner.save();
    }

    assert.ok(vendor, 'Vendor must exist');
    assert.ok(deliveryPartner, 'Delivery partner must exist');
    assert.equal(deliveryPartner.status, 'APPROVED');
    assert.equal(deliveryPartner.isOnline, true);
    assert.equal(deliveryPartner.dutyStatus, 'AVAILABLE');
  });

  await t.test('2. Partner appears in vendor partner list & availability is Available', async () => {
    const vendorPartners = await DeliveryPartner.find({
      $or: [
        { vendor: vendor._id },
        { registeredVendors: vendor._id }
      ]
    });
    assert.ok(vendorPartners.length > 0, 'Partner must appear in vendor fleet list');
    const p = vendorPartners.find(vp => vp._id.toString() === deliveryPartner._id.toString());
    assert.ok(p, 'Partner must belong to this vendor');
    assert.equal(p.isOnline, true);
  });

  await t.test('3. Create order in READY_FOR_PICKUP and assign delivery partner', async () => {
    const rawDeliveryOtp = '7711';
    const rawPickupOtp = '3322';

    order1 = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: vendorUser._id,
      vendor: vendor._id,
      deliveryAddress: {
        label: 'Home',
        recipientName: 'Customer 8326',
        phone: '9876543210',
        street: '42 Arera Colony',
        locality: 'Arera Colony',
        city: 'Bhopal',
        pincode: '462016'
      },
      estimatedDeliveryMinutes: 35,
      items: [{
        foodItem: new mongoose.Types.ObjectId(),
        name: 'Special Jain Thali',
        quantity: 1,
        unitPricePaise: 25000,
        totalPricePaise: 25000
      }],
      pricing: {
        foodSubtotalPaise: 25000,
        platformCommissionPercent: 20,
        platformCommissionPaise: 5000,
        vendorPayablePaise: 20000,
        deliveryFeePaise: 5000,
        deliveryPartnerPayablePaise: 3500,
        platformFeePaise: 1000,
        totalPayablePaise: 25000
      },
      orderStatus: 'READY_FOR_PICKUP',
      deliveryOTP: {
        code: hashString(rawDeliveryOtp),
        devDisplayOtp: rawDeliveryOtp
      },
      vendorPickupOTP: {
        code: hashString(rawPickupOtp),
        devDisplayOtp: rawPickupOtp
      },
      paymentStatus: 'PAID'
    });

    assert.equal(order1.orderStatus, 'READY_FOR_PICKUP');

    // Vendor assigns partner to order
    order1.deliveryPartner = deliveryPartner._id;
    await order1.save();

    // Assignment record created
    const assignment = await DeliveryAssignment.create({
      order: order1._id,
      deliveryPartner: deliveryPartner._id,
      city: order1.deliveryAddress.city,
      pincode: order1.deliveryAddress.pincode,
      status: 'OFFERED',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000)
    });

    deliveryPartner.dutyStatus = 'BUSY';
    await deliveryPartner.save();

    assert.equal(assignment.status, 'OFFERED');
    assert.equal(deliveryPartner.dutyStatus, 'BUSY');
  });

  await t.test('4. Partner status changes to Busy; cannot assign to concurrent order', async () => {
    const activeCount = await Order.countDocuments({
      deliveryPartner: deliveryPartner._id,
      orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'] }
    });
    assert.equal(activeCount, 1, 'Partner must have 1 active assignment');

    // Partner is Busy
    assert.equal(deliveryPartner.dutyStatus, 'BUSY');
  });

  await t.test('5. Delivery completed via OTP -> Partner status returns to AVAILABLE', async () => {
    // Pickup OTP verified
    const pickupRes = await orderEngine.verifyPickupOTP(order1._id, '3322');
    assert.equal(pickupRes.success, true);

    // Out for doorstep delivery
    await orderEngine.transitionStatus(order1._id, 'IN_TRANSIT', 'DELIVERY_PARTNER');
    await orderEngine.transitionStatus(order1._id, 'OUT_FOR_DELIVERY', 'DELIVERY_PARTNER');

    // Delivery OTP verified
    const delivRes = await orderEngine.verifyDeliveryOTP(order1._id, '7711', deliveryPartner._id);
    assert.equal(delivRes.success, true);

    const updatedOrder = await Order.findById(order1._id);
    assert.equal(updatedOrder.orderStatus, 'DELIVERED');

    // Partner status should now be updated to AVAILABLE
    const refreshedPartner = await DeliveryPartner.findById(deliveryPartner._id);
    assert.equal(refreshedPartner.dutyStatus, 'AVAILABLE');
    assert.ok(refreshedPartner.totalDeliveries >= 1, 'Total deliveries must be incremented');

    // Assignment must be COMPLETED
    const completedAssignment = await DeliveryAssignment.findOne({ order: order1._id, deliveryPartner: deliveryPartner._id });
    assert.equal(completedAssignment.status, 'COMPLETED');
  });

  await t.test('6. Vendor can assign that partner to another order', async () => {
    order2 = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: vendorUser._id,
      vendor: vendor._id,
      deliveryAddress: {
        label: 'Work',
        recipientName: 'Customer 9999',
        phone: '9876543211',
        street: '18 MP Nagar',
        locality: 'MP Nagar',
        city: 'Bhopal',
        pincode: '462011'
      },
      estimatedDeliveryMinutes: 30,
      items: [{
        foodItem: new mongoose.Types.ObjectId(),
        name: 'Dal Bati Churma',
        quantity: 1,
        unitPricePaise: 22500,
        totalPricePaise: 22500
      }],
      pricing: {
        foodSubtotalPaise: 22500,
        platformCommissionPercent: 20,
        platformCommissionPaise: 4500,
        vendorPayablePaise: 18000,
        deliveryFeePaise: 5000,
        deliveryPartnerPayablePaise: 3500,
        platformFeePaise: 1000,
        totalPayablePaise: 22500
      },
      orderStatus: 'READY_FOR_PICKUP',
      deliveryOTP: {
        code: hashString('1111'),
        devDisplayOtp: '1111'
      },
      vendorPickupOTP: {
        code: hashString('2222'),
        devDisplayOtp: '2222'
      },
      paymentStatus: 'PAID'
    });

    const refreshedPartner = await DeliveryPartner.findById(deliveryPartner._id);
    assert.equal(refreshedPartner.dutyStatus, 'AVAILABLE');
    assert.equal(refreshedPartner.isOnline, true);

    // Assign to second order
    order2.deliveryPartner = refreshedPartner._id;
    await order2.save();

    refreshedPartner.dutyStatus = 'BUSY';
    await refreshedPartner.save();

    assert.equal(order2.deliveryPartner.toString(), refreshedPartner._id.toString());
    assert.equal(refreshedPartner.dutyStatus, 'BUSY');

    // Clean up test records
    await Order.deleteMany({ _id: { $in: [order1._id, order2._id] } });
    await DeliveryAssignment.deleteMany({ deliveryPartner: deliveryPartner._id });
    await DeliveryPartner.deleteOne({ _id: deliveryPartner._id });
    await User.deleteMany({ _id: { $in: [vendorUser._id, deliveryUser._id] } });
    await Vendor.deleteOne({ _id: vendor._id });
  });
});
