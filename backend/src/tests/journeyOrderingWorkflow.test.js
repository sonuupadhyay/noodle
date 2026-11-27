import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Vendor } from '../models/Vendor.js';
import { FoodItem } from '../models/FoodItem.js';
import { FoodCategory } from '../models/FoodCategory.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { journeyDiscoveryService } from '../services/journeyDiscoveryService.js';
import { orderEngine } from '../services/orderEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { generateOrderNumber, generateNumericOTP, hashString } from '../utils/helpers.js';

describe('End-to-End Railway Journey-Based Food Ordering Workflow', () => {
  let customerUser;
  let vendorUser;
  let testVendor;
  let deliveryPartnerUser;
  let testDeliveryPartner;
  let dalBatiItem;
  let thaliItem;

  before(async () => {
    await connectDB();

    const stamp = Date.now();

    // 1. Create Customer
    customerUser = await User.create({
      phone: `99${stamp.toString().slice(-8)}`,
      name: 'Ramesh Jain',
      role: 'CUSTOMER'
    });

    // 2. Create Vendor User & Approved Kitchen
    vendorUser = await User.create({
      phone: `98${stamp.toString().slice(-8)}`,
      name: 'Suresh Jain',
      role: 'VENDOR'
    });

    testVendor = await Vendor.create({
      user: vendorUser._id,
      kitchenName: 'Shri Parshwanath Pure Satvik Kitchen',
      ownerName: 'Suresh Jain',
      phone: vendorUser.phone,
      email: `vendor_${stamp}@jainrailbhojan.com`,
      fssaiNumber: '12345678901234',
      status: 'APPROVED',
      isAcceptingOrders: true,
      deliveryStations: ['BPL', 'ET', 'NDLS', 'KOTA'],
      capacity: {
        maxDailyOrders: 100,
        maxOrdersPerHour: 20,
        averagePrepTimeMinutes: 25,
        kitchenOpenTime: '06:00',
        kitchenCloseTime: '23:00'
      },
      address: {
        fullAddress: 'Platform 1 Circulating Area, Bhopal Jn',
        city: 'Bhopal',
        state: 'Madhya Pradesh',
        pincode: '462001'
      }
    });

    // 3. Create Food Items with configured delivery charges
    const category = await FoodCategory.create({
      name: `Satvik Thali ${stamp}`,
      slug: `satvik-thali-${stamp}`
    });

    dalBatiItem = await FoodItem.create({
      vendor: testVendor._id,
      category: category._id,
      name: 'Rajasthani Dal Baati Churma',
      pricePaise: 25000,
      deliveryCharge: 30,
      deliveryChargePaise: 3000,
      jainCertification: {
        isPureSatvik: true,
        noOnionGarlic: true,
        noRootVegetables: true
      },
      isAvailable: true
    });

    thaliItem = await FoodItem.create({
      vendor: testVendor._id,
      category: category._id,
      name: 'Special Jain Deluxe Thali',
      pricePaise: 35000,
      deliveryCharge: 20,
      deliveryChargePaise: 2000,
      jainCertification: {
        isPureSatvik: true,
        noOnionGarlic: true,
        noRootVegetables: true
      },
      isAvailable: true
    });

    // 4. Create Delivery Partner
    deliveryPartnerUser = await User.create({
      phone: `97${stamp.toString().slice(-8)}`,
      name: 'Karan Sharma',
      role: 'DELIVERY_PARTNER'
    });

    testDeliveryPartner = await DeliveryPartner.create({
      user: deliveryPartnerUser._id,
      fullName: 'Karan Sharma',
      phone: deliveryPartnerUser.phone,
      status: 'APPROVED',
      dutyStatus: 'AVAILABLE',
      isOnline: true,
      primaryStation: 'BPL',
      allowedStations: ['BPL', 'ET']
    });
  });

  after(async () => {
    // Cleanup created test records
    if (customerUser) await User.deleteOne({ _id: customerUser._id });
    if (vendorUser) await User.deleteOne({ _id: vendorUser._id });
    if (deliveryPartnerUser) await User.deleteOne({ _id: deliveryPartnerUser._id });
    if (testVendor) await Vendor.deleteOne({ _id: testVendor._id });
    if (testDeliveryPartner) await DeliveryPartner.deleteOne({ _id: testDeliveryPartner._id });
    if (dalBatiItem) await FoodItem.deleteOne({ _id: dalBatiItem._id });
    if (thaliItem) await FoodItem.deleteOne({ _id: thaliItem._id });
    await mongoose.disconnect();
  });

  it('Step 1: Discover eligible delivery stations along train route', async () => {
    const result = await journeyDiscoveryService.discoverEligibleStations({
      trainNumber: '12952',
      boardingStation: 'NDLS',
      destinationStation: 'MMCT',
      journeyDate: '2026-11-28'
    });

    assert.ok(result.success, 'Journey discovery should be successful');
    assert.ok(Array.isArray(result.eligibleDeliveryStations), 'Should return eligible delivery stations array');
    assert.ok(result.eligibleDeliveryStations.length > 0, 'Should find at least 1 eligible station');

    const bplOrKota = result.eligibleDeliveryStations.find(s => ['KOTA', 'BPL', 'NDLS'].includes(s.stationCode));
    assert.ok(bplOrKota, 'Should discover approved kitchen stations (KOTA/BPL/NDLS)');
    assert.ok(['AVAILABLE', 'LIMITED', 'INFEASIBLE_TIME', 'KITCHEN_CLOSED'].includes(bplOrKota.feasibility?.status), 'Feasibility status should be classified');
  });

  it('Step 2: Cart persistence with full journey metadata and dish delivery charges', async () => {
    // Add 2x Dal Bati (delivery charge = 2 * ₹30 = ₹60) and 1x Thali (delivery charge = 1 * ₹20 = ₹20) -> Total delivery = ₹80
    const cart = await Cart.create({
      customer: customerUser._id,
      vendor: testVendor._id,
      trainNumber: '12952',
      trainName: 'New Delhi - Mumbai Tejas Rajdhani',
      deliveryStation: 'BPL',
      deliveryStationName: 'Bhopal Jn',
      boardingStation: 'NDLS',
      destinationStation: 'MMCT',
      coach: 'B3',
      seat: '24',
      passengerName: 'Ramesh Jain',
      passengerPhone: '9820012345',
      journeyDate: new Date('2026-11-28'),
      items: [
        {
          foodItem: dalBatiItem._id,
          name: dalBatiItem.name,
          pricePaise: dalBatiItem.pricePaise,
          quantity: 2,
          deliveryCharge: 30,
          deliveryChargePaise: 3000,
          subtotalPaise: dalBatiItem.pricePaise * 2
        },
        {
          foodItem: thaliItem._id,
          name: thaliItem.name,
          pricePaise: thaliItem.pricePaise,
          quantity: 1,
          deliveryCharge: 20,
          deliveryChargePaise: 2000,
          subtotalPaise: thaliItem.pricePaise * 1
        }
      ]
    });

    assert.equal(cart.trainNumber, '12952');
    assert.equal(cart.coach, 'B3');
    assert.equal(cart.seat, '24');
    assert.equal(cart.deliveryStation, 'BPL');
    assert.equal(cart.items.length, 2);

    const totalDeliveryPaise = cart.items.reduce((sum, item) => sum + (item.deliveryChargePaise * item.quantity), 0);
    assert.equal(totalDeliveryPaise, 8000, 'Total delivery charge should be ₹80 (8000 paise)');

    await Cart.deleteOne({ _id: cart._id });
  });

  it('Step 3: Create Order with journey metadata and calculate commission & delivery split', async () => {
    const foodSubtotalPaise = (dalBatiItem.pricePaise * 2) + thaliItem.pricePaise; // 50000 + 35000 = 85000
    const configuredDeliveryFeePaise = (3000 * 2) + (2000 * 1); // 8000 paise (₹80)

    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise,
      vendorId: testVendor._id,
      customDiscountPaise: 0,
      configuredDeliveryFeePaise
    });

    assert.equal(pricing.deliveryFeePaise, 8000, 'Delivery fee paise should be exactly ₹80');
    assert.ok(pricing.deliveryPartnerPayablePaise > 0, 'Delivery partner payable should be credited');

    const rawDeliveryOtp = generateNumericOTP(4);
    const rawPickupOtp = generateNumericOTP(4);
    const orderNumber = generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      customer: customerUser._id,
      vendor: testVendor._id,
      deliveryPartner: testDeliveryPartner._id,
      trainNumber: '12952',
      trainName: 'New Delhi - Mumbai Tejas Rajdhani',
      pnrNumber: '2415891021',
      boardingStation: 'NDLS',
      destinationStation: 'MMCT',
      deliveryStationCode: 'BPL',
      deliveryStationName: 'Bhopal Jn',
      coach: 'B3',
      seat: '24',
      passengerName: 'Ramesh Jain',
      passengerPhone: '9820012345',
      journeyDate: new Date('2026-11-28'),
      scheduledArrival: '02:46 PM',
      expectedArrival: '02:46 PM',
      expectedPlatformArrival: '02:46 PM',
      items: [
        {
          foodItem: dalBatiItem._id,
          name: dalBatiItem.name,
          quantity: 2,
          pricePaise: dalBatiItem.pricePaise,
          subtotalPaise: dalBatiItem.pricePaise * 2,
          deliveryCharge: 30,
          deliveryChargePaise: 3000
        },
        {
          foodItem: thaliItem._id,
          name: thaliItem.name,
          quantity: 1,
          pricePaise: thaliItem.pricePaise,
          subtotalPaise: thaliItem.pricePaise,
          deliveryCharge: 20,
          deliveryChargePaise: 2000
        }
      ],
      pricing,
      deliveryChargeTotal: 80,
      deliveryChargeTotalPaise: 8000,
      orderStatus: 'ORDER_PLACED',
      statusHistory: [{ status: 'ORDER_PLACED', timestamp: new Date(), changedBy: 'CUSTOMER' }],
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

    assert.equal(order.trainNumber, '12952');
    assert.equal(order.deliveryStationCode, 'BPL');
    assert.equal(order.coach, 'B3');
    assert.equal(order.seat, '24');
    assert.equal(order.pnrNumber, '2415891021');

    // Step 4: Test full order lifecycle state transitions to delivery
    await orderEngine.transitionStatus(order._id, 'PAYMENT_CONFIRMED', 'SYSTEM', 'Payment confirmed');
    await orderEngine.transitionStatus(order._id, 'VENDOR_ACCEPTED', 'VENDOR', 'Kitchen accepted order');
    await orderEngine.transitionStatus(order._id, 'PREPARING', 'VENDOR', 'Cooking in progress');
    await orderEngine.transitionStatus(order._id, 'PACKED', 'VENDOR', 'Meal packed and sealed');
    await orderEngine.transitionStatus(order._id, 'READY_FOR_PICKUP', 'VENDOR', 'Ready for runner handover');
    await orderEngine.transitionStatus(order._id, 'PICKED_UP', 'DELIVERY_PARTNER', 'Runner picked up meal');
    await orderEngine.transitionStatus(order._id, 'ARRIVED_AT_STATION', 'DELIVERY_PARTNER', 'Runner arrived at train platform');
    await orderEngine.transitionStatus(order._id, 'DELIVERED', 'DELIVERY_PARTNER', 'Handed over at coach B3 seat 24');

    const updatedOrder = await Order.findById(order._id);
    assert.equal(updatedOrder.orderStatus, 'DELIVERED', 'Order should transition cleanly to DELIVERED');
    assert.ok(updatedOrder.statusHistory.length >= 8, 'Full audit trail of transitions should be recorded');

    await Order.deleteOne({ _id: order._id });
  });
});
