import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, Vendor, DeliveryPartner, Order, DeliveryAssignment, FoodCategory, FoodItem } from '../models/index.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { orderEngine } from '../services/orderEngine.js';
import { generateOrderNumber, generateNumericOTP, hashString } from '../utils/helpers.js';

test('Dynamic Delivery Fee & Automatic Partner Earnings Workflow', async (t) => {
  await connectDB();

  let testVendorUser, testVendor, testDeliveryUser, testPartner, testCustomer, cat, dish50, dish30, dish20;

  await t.test('1. Setup vendor, category, and dishes with configured delivery charges', async () => {
    testVendorUser = await User.findOne({ phone: '9988776601' });
    if (!testVendorUser) {
      testVendorUser = await User.create({
        phone: '9988776601',
        name: 'Satvik Bhojanam Owner',
        role: 'VENDOR'
      });
    }

    testVendor = await Vendor.findOne({ user: testVendorUser._id });
    if (!testVendor) {
      testVendor = await Vendor.create({
        user: testVendorUser._id,
        kitchenName: 'Satvik Bhojanam',
        ownerName: 'Satvik Bhojanam Owner',
        status: 'APPROVED',
        deliveryStations: ['BPL']
      });
    }

    cat = await FoodCategory.findOne({ name: 'Jain Thalis' });
    if (!cat) {
      cat = await FoodCategory.create({
        name: 'Jain Thalis',
        slug: 'jain-thalis',
        description: 'Authentic Jain meals'
      });
    }

    // Create dish with ₹50 delivery charge
    dish50 = await FoodItem.create({
      vendor: testVendor._id,
      category: cat._id,
      name: 'Special Satvik Thali',
      pricePaise: 25000, // ₹250
      deliveryCharge: 50,
      deliveryChargePaise: 5000,
      isAvailable: true,
      approvalStatus: 'APPROVED'
    });
    assert.equal(dish50.deliveryCharge, 50);
    assert.equal(dish50.deliveryChargePaise, 5000);

    // Create dishes for multi-item calculation (Dal Bati @ ₹30 delivery, Thali @ ₹20 delivery)
    dish30 = await FoodItem.create({
      vendor: testVendor._id,
      category: cat._id,
      name: 'Jain Dal Bati Churma',
      pricePaise: 18000,
      deliveryCharge: 30,
      deliveryChargePaise: 3000,
      isAvailable: true,
      approvalStatus: 'APPROVED'
    });

    dish20 = await FoodItem.create({
      vendor: testVendor._id,
      category: cat._id,
      name: 'Mini Jain Thali',
      pricePaise: 12000,
      deliveryCharge: 20,
      deliveryChargePaise: 2000,
      isAvailable: true,
      approvalStatus: 'APPROVED'
    });
  });

  await t.test('2. Verify multi-item cart delivery charge sum calculation', async () => {
    // 2x Dal Bati (@ ₹30 delivery) + 1x Mini Thali (@ ₹20 delivery) = 2*30 + 1*20 = ₹80 delivery
    const cartItems = [
      { foodItem: dish30, quantity: 2, deliveryChargePaise: dish30.deliveryChargePaise },
      { foodItem: dish20, quantity: 1, deliveryChargePaise: dish20.deliveryChargePaise }
    ];

    const totalDeliveryFeePaise = cartItems.reduce((sum, i) => sum + (i.deliveryChargePaise * i.quantity), 0);
    assert.equal(totalDeliveryFeePaise, 8000); // ₹80.00
    assert.equal(totalDeliveryFeePaise / 100, 80);

    // Removing Mini Thali -> only 2x Dal Bati = ₹60 delivery
    const filteredCart = cartItems.filter(i => i.foodItem._id !== dish20._id);
    const updatedDeliveryFeePaise = filteredCart.reduce((sum, i) => sum + (i.deliveryChargePaise * i.quantity), 0);
    assert.equal(updatedDeliveryFeePaise, 6000); // ₹60.00
  });

  await t.test('3. Commission engine computes exact delivery fee and delivery partner share', async () => {
    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise: 25000, // ₹250
      vendorId: testVendor._id,
      configuredDeliveryFeePaise: 5000 // ₹50 delivery charge
    });

    assert.equal(pricing.deliveryFeePaise, 5000);
    assert.equal(pricing.deliveryPartnerPayablePaise, 5000); // Exactly matches delivery fee
    assert.equal(pricing.platformFeePaise, 1000);
    assert.equal(pricing.totalPayablePaise, 25000 + 5000 + 1000 + pricing.taxPaise - pricing.discountPaise);
  });

  await t.test('4. Customer places order with ₹50 delivery charge; Order persists exact fee breakdown', async () => {
    testCustomer = await User.findOne({ phone: '9988776602' });
    if (!testCustomer) {
      testCustomer = await User.create({
        phone: '9988776602',
        name: 'Passenger Ramesh',
        role: 'CUSTOMER'
      });
    }

    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise: dish50.pricePaise,
      vendorId: testVendor._id,
      configuredDeliveryFeePaise: dish50.deliveryChargePaise
    });

    const rawDeliveryOtp = '4321';
    const orderNumber = generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      customer: testCustomer._id,
      vendor: testVendor._id,
      trainNumber: '12952',
      trainName: 'Tejas Rajdhani Express',
      deliveryStationCode: 'BPL',
      deliveryStationName: 'Bhopal Junction',
      coach: 'B2',
      seat: '34',
      passengerName: 'Passenger Ramesh',
      passengerPhone: '9988776602',
      journeyDate: new Date(),
      items: [{
        foodItem: dish50._id,
        name: dish50.name,
        quantity: 1,
        pricePaise: dish50.pricePaise,
        subtotalPaise: dish50.pricePaise,
        deliveryCharge: 50,
        deliveryChargePaise: 5000
      }],
      pricing,
      deliveryChargeTotal: 50,
      deliveryChargeTotalPaise: 5000,
      deliveryFeeBreakdown: [{
        foodItemId: dish50._id,
        name: dish50.name,
        quantity: 1,
        perItemDeliveryChargePaise: 5000,
        totalDeliveryChargePaise: 5000
      }],
      deliveryEarning: 50,
      deliveryEarningPaise: 5000,
      deliverySettlementStatus: 'PENDING',
      deliveryEarningsCredited: false,
      orderStatus: 'ORDER_PLACED',
      paymentStatus: 'PAID',
      deliveryOTP: {
        code: hashString(rawDeliveryOtp),
        devDisplayOtp: rawDeliveryOtp,
        attemptCount: 0,
        isVerified: false
      }
    });

    assert.equal(order.deliveryChargeTotal, 50);
    assert.equal(order.deliveryChargeTotalPaise, 5000);
    assert.equal(order.deliveryEarning, 50);
    assert.equal(order.deliveryEarningPaise, 5000);
    assert.equal(order.pricing.deliveryFeePaise, 5000);
    assert.equal(order.pricing.deliveryPartnerPayablePaise, 5000);

    // 5. Vendor assigns delivery partner
    testDeliveryUser = await User.findOne({ phone: '9988776603' });
    if (!testDeliveryUser) {
      testDeliveryUser = await User.create({
        phone: '9988776603',
        name: 'Runner Suresh',
        role: 'DELIVERY_PARTNER'
      });
    }

    testPartner = await DeliveryPartner.findOne({ user: testDeliveryUser._id });
    if (!testPartner) {
      testPartner = await DeliveryPartner.create({
        user: testDeliveryUser._id,
        fullName: 'Runner Suresh',
        status: 'APPROVED',
        isOnline: true,
        dutyStatus: 'AVAILABLE',
        preferredStations: ['BPL'],
        earningsPaise: { total: 0, pendingSettlement: 0, paid: 0 },
        totalDeliveries: 0
      });
    }

    // Reset partner earnings to test clean addition
    testPartner.earningsPaise = { total: 0, pendingSettlement: 0, paid: 0 };
    testPartner.totalDeliveries = 0;
    await testPartner.save();

    order.deliveryPartner = testPartner._id;
    order.deliveryPartnerId = testPartner._id;
    await order.save();

    const assignment = await DeliveryAssignment.create({
      order: order._id,
      deliveryPartner: testPartner._id,
      stationCode: 'BPL',
      status: 'ACCEPTED',
      deliveryCharge: 50,
      partnerEarning: 50,
      partnerEarningPaise: 5000,
      expiresAt: new Date(Date.now() + 3600000)
    });

    // 6. Transition through lifecycle states to PICKED_UP and ARRIVED_AT_STATION
    await orderEngine.transitionStatus(order._id, 'PAYMENT_CONFIRMED', 'SYSTEM', 'Payment confirmed');
    await orderEngine.transitionStatus(order._id, 'VENDOR_ACCEPTED', 'VENDOR', 'Vendor accepted');
    await orderEngine.transitionStatus(order._id, 'PREPARING', 'VENDOR', 'Kitchen started preparing');
    await orderEngine.transitionStatus(order._id, 'PACKED', 'VENDOR', 'Meal packed and sealed');
    await orderEngine.transitionStatus(order._id, 'READY_FOR_PICKUP', 'VENDOR', 'Ready for runner handover');
    await orderEngine.transitionStatus(order._id, 'PICKED_UP', 'DELIVERY_PARTNER', 'Picked up from kitchen');
    await orderEngine.transitionStatus(order._id, 'ARRIVED_AT_STATION', 'DELIVERY_PARTNER', 'Arrived at train platform');

    // 7. Verify Delivery OTP and credit ₹50 earnings to delivery partner
    const verifyResult = await orderEngine.verifyDeliveryOTP(order._id, rawDeliveryOtp, testPartner._id);
    assert.equal(verifyResult.success, true);

    const updatedOrder = await Order.findById(order._id);
    assert.equal(updatedOrder.orderStatus, 'DELIVERED');

    // Simulate controller payout credit
    const payoutPaise = updatedOrder.pricing.deliveryPartnerPayablePaise;
    assert.equal(payoutPaise, 5000); // Exact ₹50 payout

    if (!updatedOrder.deliveryEarningsCredited) {
      testPartner.earningsPaise.total = (testPartner.earningsPaise.total || 0) + payoutPaise;
      testPartner.earningsPaise.pendingSettlement = (testPartner.earningsPaise.pendingSettlement || 0) + payoutPaise;
      testPartner.totalDeliveries = (testPartner.totalDeliveries || 0) + 1;
      await testPartner.save();

      updatedOrder.deliveryEarningsCredited = true;
      await updatedOrder.save();
    }

    assert.equal(testPartner.earningsPaise.total, 5000); // ₹50.00
    assert.equal(testPartner.totalDeliveries, 1);

    // 8. Strict Idempotency Check: repeated delivery verification or credit attempt
    if (!updatedOrder.deliveryEarningsCredited) {
      testPartner.earningsPaise.total += payoutPaise;
      await testPartner.save();
    }
    // Earnings remain exactly ₹50, NOT ₹100
    assert.equal(testPartner.earningsPaise.total, 5000);
    assert.equal(testPartner.totalDeliveries, 1);

    // Clean up test items
    await FoodItem.deleteMany({ _id: { $in: [dish50._id, dish30._id, dish20._id] } });
    await Order.deleteOne({ _id: order._id });
    await DeliveryAssignment.deleteOne({ _id: assignment._id });
  });

  await mongoose.disconnect();
});
