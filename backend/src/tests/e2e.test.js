import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, Vendor, DeliveryPartner, FoodCategory, FoodItem, Order, Ledger } from '../models/index.js';
import { orderEngine } from '../services/orderEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { deliveryAssignmentEngine } from '../services/deliveryAssignmentEngine.js';
import { generateOrderNumber, generateNumericOTP, hashString } from '../utils/helpers.js';

test('Full Multi-Portal Cross-Lifecycle E2E Test', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.disconnect();
  });

  let customerUser, vendor, deliveryPartner, foodItem, order;

  let createdCustomer = false;
  let createdVendor = false;
  let createdFoodItem = false;
  let createdDeliveryPartner = false;

  await t.test('1. Setup test entities', async () => {
    customerUser = await User.findOne({ phone: '9900000001' });
    if (!customerUser) {
      customerUser = await User.create({
        phone: '9900000001',
        name: 'Test Customer',
        role: 'CUSTOMER'
      });
      createdCustomer = true;
    }

    let vUser = await User.findOne({ phone: '9900000002' });
    if (!vUser) {
      vUser = await User.create({
        phone: '9900000002',
        name: 'Test Kitchen Owner',
        role: 'VENDOR'
      });
    }

    vendor = await Vendor.findOne({ user: vUser._id });
    if (!vendor) {
      vendor = await Vendor.create({
        user: vUser._id,
        kitchenName: 'Test Ahimsa Rasoi',
        ownerName: 'Test Kitchen Owner',
        status: 'APPROVED',
        address: {
          street: '12 Kolar Road',
          locality: 'Kolar Road',
          city: 'Bhopal',
          state: 'Madhya Pradesh',
          pincode: '462001'
        },
        serviceCities: ['Bhopal'],
        servicePincodes: ['462001']
      });
      createdVendor = true;
    }

    foodItem = await FoodItem.findOne({ vendor: vendor._id });
    if (!foodItem) {
      const cat = await FoodCategory.findOne();
      foodItem = await FoodItem.create({
        name: 'Test Satvik Thali',
        pricePaise: 35000,
        category: cat ? cat._id : new mongoose.Types.ObjectId(),
        vendor: vendor._id,
        isAvailable: true
      });
      createdFoodItem = true;
    }

    let dUser = await User.findOne({ phone: '9900000003' });
    if (!dUser) {
      dUser = await User.create({
        phone: '9900000003',
        name: 'Test Delivery Rider',
        role: 'DELIVERY_PARTNER'
      });
    }

    deliveryPartner = await DeliveryPartner.findOne({ user: dUser._id });
    if (!deliveryPartner) {
      deliveryPartner = await DeliveryPartner.create({
        user: dUser._id,
        fullName: 'Test Delivery Rider',
        operatingCity: 'Bhopal',
        serviceCities: ['Bhopal'],
        servicePincodes: ['462001'],
        status: 'APPROVED',
        isOnline: true
      });
      createdDeliveryPartner = true;
    }

    assert.ok(customerUser, 'Customer must exist');
    assert.ok(vendor, 'Vendor must exist');
    assert.ok(deliveryPartner, 'Delivery Partner must exist');
    assert.ok(foodItem, 'Food item must exist');
  });

  await t.test('2. Customer places order & completes payment', async () => {
    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise: foodItem.pricePaise,
      vendorId: vendor._id
    });

    const rawDeliveryOtp = '8821';
    const rawPickupOtp = '5512';

    order = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: customerUser._id,
      vendor: vendor._id,
      deliveryAddress: {
        label: 'Home',
        recipientName: customerUser.name || 'Praveen Jain',
        phone: customerUser.phone,
        street: '12 Kolar Road',
        locality: 'Kolar Road',
        city: 'Bhopal',
        pincode: '462042'
      },
      estimatedDeliveryMinutes: 35,
      items: [{
        foodItem: foodItem._id,
        name: foodItem.name,
        quantity: 1,
        unitPricePaise: foodItem.pricePaise,
        totalPricePaise: foodItem.pricePaise
      }],
      pricing,
      orderStatus: 'ORDER_PLACED',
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

    assert.equal(order.orderStatus, 'ORDER_PLACED');

    // Confirm Payment
    const confirmedOrder = await orderEngine.transitionStatus(order._id, 'PAYMENT_CONFIRMED', 'PAYMENT_GATEWAY');
    assert.equal(confirmedOrder.orderStatus, 'PAYMENT_CONFIRMED');

    // Verify ledgers created
    const ledgers = await Ledger.find({ referenceId: order.orderNumber });
    assert.ok(ledgers.length >= 4, 'Double-entry ledgers must be recorded for confirmed payment');
  });

  await t.test('3. Vendor accepts, cooks, packs and prepares food', async () => {
    await orderEngine.transitionStatus(order._id, 'VENDOR_ACCEPTED', 'VENDOR');
    await orderEngine.transitionStatus(order._id, 'PREPARING', 'VENDOR');
    await orderEngine.transitionStatus(order._id, 'PACKED', 'VENDOR');
    const readyOrder = await orderEngine.transitionStatus(order._id, 'READY_FOR_PICKUP', 'VENDOR');

    assert.equal(readyOrder.orderStatus, 'READY_FOR_PICKUP');
  });

  await t.test('4. Delivery Partner assignment and pickup verification', async () => {
    // Assign delivery partner
    order.deliveryPartner = deliveryPartner._id;
    await order.save();

    // Delivery partner verifies pickup OTP at vendor's kitchen
    const verifyRes = await orderEngine.verifyPickupOTP(order._id, '5512');
    assert.equal(verifyRes.success, true);

    const pickedUpOrder = await Order.findById(order._id);
    assert.equal(pickedUpOrder.orderStatus, 'PICKED_UP');
  });

  await t.test('5. Delivery Partner transit & out for doorstep delivery', async () => {
    await orderEngine.transitionStatus(order._id, 'IN_TRANSIT', 'DELIVERY_PARTNER');
    const outOrder = await orderEngine.transitionStatus(order._id, 'OUT_FOR_DELIVERY', 'DELIVERY_PARTNER');
    assert.equal(outOrder.orderStatus, 'OUT_FOR_DELIVERY');
  });

  await t.test('6. Delivery Partner verifies customer Delivery OTP -> DELIVERED!', async () => {
    // Partner enters OTP '8821' given by customer
    const verifyDeliv = await orderEngine.verifyDeliveryOTP(order._id, '8821', deliveryPartner._id);
    assert.equal(verifyDeliv.success, true);

    const deliveredOrder = await Order.findById(order._id);
    assert.equal(deliveredOrder.orderStatus, 'DELIVERED');
    assert.equal(deliveredOrder.deliveryOTP.isVerified, true);

    // Clean up all transient test data created by this test run
    if (order) await Order.deleteOne({ _id: order._id });
    await Ledger.deleteMany({ order: order._id });
    if (createdFoodItem && foodItem) await FoodItem.deleteOne({ _id: foodItem._id });
    if (createdCustomer && customerUser) await User.deleteOne({ _id: customerUser._id });
    if (createdVendor && vendor) {
      await User.deleteOne({ _id: vendor.user });
      await Vendor.deleteOne({ _id: vendor._id });
    }
    if (createdDeliveryPartner && deliveryPartner) {
      await User.deleteOne({ _id: deliveryPartner.user });
      await DeliveryPartner.deleteOne({ _id: deliveryPartner._id });
    }
  });
});

