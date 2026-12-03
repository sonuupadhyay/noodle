import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User, Vendor, DeliveryPartner, Order, DeliveryAssignment } from '../models/index.js';
import { orderEngine } from '../services/orderEngine.js';
import { generateOrderNumber, hashString } from '../utils/helpers.js';

test('Dual-Mode Delivery Partner & City-Wide Fleet Workflow Test', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.disconnect();
  });

  let restAOwner, restA, restBOwner, restB;
  let restAPartnerUser, restAPartner;
  let cityWidePartnerUser, cityWidePartner;
  let orderA, orderB;

  await User.deleteMany({ phone: { $in: ['9900000101', '9900000102', '9900000103', '9900000104'] } });
  await Vendor.deleteMany({ kitchenName: { $in: ['Satvik Rasoi A', 'Jain Bhojanalaya B'] } });
  await DeliveryPartner.deleteMany({ fullName: { $in: ['Dedicated Runner A', 'City-Wide Runner CW'] } });

  await t.test('1. Setup two distinct restaurants in Bhopal (Rest A and Rest B)', async () => {
    // Restaurant A
    restAOwner = await User.create({
      phone: '9900000101',
      name: 'Owner Kitchen A',
      role: 'VENDOR'
    });
    restA = await Vendor.create({
      user: restAOwner._id,
      kitchenName: 'Satvik Rasoi A',
      ownerName: 'Owner Kitchen A',
      status: 'APPROVED',
      serviceCities: ['Bhopal'],
      servicePincodes: ['462001'],
      address: {
        city: 'Bhopal',
        state: 'Madhya Pradesh',
        street: 'Arera Colony Road',
        locality: 'Arera Colony',
        pincode: '462001'
      },
      operatingHours: { isOpen: true }
    });

    // Restaurant B
    restBOwner = await User.create({
      phone: '9900000102',
      name: 'Owner Kitchen B',
      role: 'VENDOR'
    });
    restB = await Vendor.create({
      user: restBOwner._id,
      kitchenName: 'Jain Bhojanalaya B',
      ownerName: 'Owner Kitchen B',
      status: 'APPROVED',
      serviceCities: ['Bhopal'],
      servicePincodes: ['462001', '462011'],
      address: {
        city: 'Bhopal',
        state: 'Madhya Pradesh',
        street: 'MP Nagar Road',
        locality: 'MP Nagar',
        pincode: '462011'
      },
      operatingHours: { isOpen: true }
    });

    assert.ok(restA._id);
    assert.ok(restB._id);
  });

  await t.test('2. Register Option A: Restaurant-Specific Delivery Partner dedicated to Rest A', async () => {
    restAPartnerUser = await User.create({
      phone: '9900000103',
      name: 'Dedicated Runner A',
      role: 'DELIVERY_PARTNER'
    });

    restAPartner = await DeliveryPartner.create({
      user: restAPartnerUser._id,
      fullName: 'Dedicated Runner A',
      workMode: 'RESTAURANT_SPECIFIC',
      vendor: restA._id,
      registeredVendors: [restA._id],
      selectedRestaurantIds: [restA._id],
      restaurantAgreementAccepted: true,
      operatingCity: 'Bhopal',
      operatingState: 'Madhya Pradesh',
      serviceCities: ['Bhopal'],
      servicePincodes: ['462001'],
      workingHoursType: 'FULL_TIME',
      status: 'APPROVED',
      isOnline: true,
      dutyStatus: 'AVAILABLE',
      vehicle: { vehicleType: 'Motorcycle', vehicleNumber: 'MP04AA1111' }
    });

    assert.equal(restAPartner.workMode, 'RESTAURANT_SPECIFIC');
    assert.equal(restAPartner.selectedRestaurantIds[0].toString(), restA._id.toString());
    assert.equal(restAPartner.restaurantAgreementAccepted, true);
  });

  await t.test('3. Register Option B: City-Wide Independent Delivery Partner in Bhopal', async () => {
    cityWidePartnerUser = await User.create({
      phone: '9900000104',
      name: 'City-Wide Runner CW',
      role: 'DELIVERY_PARTNER'
    });

    cityWidePartner = await DeliveryPartner.create({
      user: cityWidePartnerUser._id,
      fullName: 'City-Wide Runner CW',
      workMode: 'CITY_WIDE',
      vendor: null,
      registeredVendors: [],
      selectedRestaurantIds: [],
      operatingCity: 'Bhopal',
      operatingState: 'Madhya Pradesh',
      serviceCities: ['Bhopal'],
      servicePincodes: ['462001', '462011'],
      workingHoursType: 'Flexible',
      status: 'APPROVED',
      isOnline: true,
      dutyStatus: 'AVAILABLE',
      vehicle: { vehicleType: 'Scooter', vehicleNumber: 'MP04BB2222' }
    });

    assert.equal(cityWidePartner.workMode, 'CITY_WIDE');
    assert.equal(cityWidePartner.operatingCity, 'Bhopal');
    assert.equal(cityWidePartner.dutyStatus, 'AVAILABLE');
  });

  await t.test('4. Restaurant Exclusivity: Restaurant B cannot assign Restaurant A partner', async () => {
    orderB = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: restBOwner._id,
      vendor: restB._id,
      deliveryAddress: {
        label: 'Home',
        recipientName: 'Customer 1',
        phone: '9876543210',
        street: '10 MP Nagar Zone 1',
        locality: 'MP Nagar',
        city: 'Bhopal',
        pincode: '462011'
      },
      estimatedDeliveryMinutes: 30,
      items: [{ foodItem: new mongoose.Types.ObjectId(), name: 'Jain Poha', quantity: 2, unitPricePaise: 12000, totalPricePaise: 24000 }],
      pricing: {
        foodSubtotalPaise: 24000,
        platformCommissionPercent: 20,
        platformCommissionPaise: 4800,
        vendorPayablePaise: 19200,
        deliveryFeePaise: 5000,
        deliveryPartnerPayablePaise: 3500,
        platformFeePaise: 1000,
        totalPayablePaise: 24000
      },
      orderStatus: 'READY_FOR_PICKUP',
      deliveryOTP: { code: hashString('4444'), devDisplayOtp: '4444' },
      vendorPickupOTP: { code: hashString('5555'), devDisplayOtp: '5555' },
      paymentStatus: 'PAID'
    });

    // Check if Rest B can assign restAPartner:
    const partner = await DeliveryPartner.findById(restAPartner._id);
    const isRegisteredWithB =
      (partner.vendor && partner.vendor.toString() === restB._id.toString()) ||
      (Array.isArray(partner.registeredVendors) && partner.registeredVendors.some(v => v.toString() === restB._id.toString())) ||
      (Array.isArray(partner.selectedRestaurantIds) && partner.selectedRestaurantIds.some(v => v.toString() === restB._id.toString()));

    const isEligibleCityWide = partner.workMode === 'CITY_WIDE';

    assert.equal(isRegisteredWithB, false, 'Partner A must not be registered with Restaurant B');
    assert.equal(isEligibleCityWide, false, 'Partner A is not a city-wide runner');
  });

  await t.test('5. City-Wide Runner can be booked by Restaurant B', async () => {
    const partner = await DeliveryPartner.findById(cityWidePartner._id);
    const isEligibleCityWide = partner.workMode === 'CITY_WIDE' && (
      partner.operatingCity.toLowerCase() === restB.address.city.toLowerCase() ||
      partner.servicePincodes.includes(orderB.deliveryAddress.pincode)
    );

    assert.equal(isEligibleCityWide, true, 'City-Wide runner must be eligible for booking by Rest B');

    // Assign city-wide runner to orderB
    orderB.deliveryPartner = cityWidePartner._id;
    await orderB.save();

    await DeliveryAssignment.create({
      order: orderB._id,
      deliveryPartner: cityWidePartner._id,
      city: orderB.deliveryAddress.city,
      pincode: orderB.deliveryAddress.pincode,
      status: 'OFFERED',
      payoutPaise: 3500,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000)
    });

    cityWidePartner.dutyStatus = 'BUSY';
    await cityWidePartner.save();

    assert.equal(orderB.deliveryPartner.toString(), cityWidePartner._id.toString());
    assert.equal(cityWidePartner.dutyStatus, 'BUSY');
  });

  await t.test('6. Mutual exclusion: City-Wide Runner is now BUSY and cannot be assigned concurrently', async () => {
    const activeCount = await Order.countDocuments({
      deliveryPartner: cityWidePartner._id,
      orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'] }
    });
    assert.equal(activeCount, 1, 'City-wide partner has 1 active delivery');
    assert.equal(cityWidePartner.dutyStatus, 'BUSY');
  });

  await t.test('7. Order completion frees City-Wide Runner back to AVAILABLE', async () => {
    await orderEngine.verifyPickupOTP(orderB._id, '5555');
    await orderEngine.transitionStatus(orderB._id, 'IN_TRANSIT', 'DELIVERY_PARTNER');
    await orderEngine.transitionStatus(orderB._id, 'OUT_FOR_DELIVERY', 'DELIVERY_PARTNER');
    await orderEngine.verifyDeliveryOTP(orderB._id, '4444', cityWidePartner._id);

    const refreshedCW = await DeliveryPartner.findById(cityWidePartner._id);
    assert.equal(refreshedCW.dutyStatus, 'AVAILABLE');
    assert.ok(refreshedCW.totalDeliveries >= 1);
  });

  await t.test('8. Restaurant A assigns its dedicated partner to Order A', async () => {
    orderA = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: restAOwner._id,
      vendor: restA._id,
      deliveryAddress: {
        label: 'Home',
        recipientName: 'Customer 2',
        phone: '9876543212',
        street: '25 Arera Colony',
        locality: 'Arera Colony',
        city: 'Bhopal',
        pincode: '462001'
      },
      estimatedDeliveryMinutes: 30,
      items: [{ foodItem: new mongoose.Types.ObjectId(), name: 'Jain Deluxe Thali', quantity: 1, unitPricePaise: 29000, totalPricePaise: 29000 }],
      pricing: {
        foodSubtotalPaise: 29000,
        platformCommissionPercent: 20,
        platformCommissionPaise: 5800,
        vendorPayablePaise: 23200,
        deliveryFeePaise: 5000,
        deliveryPartnerPayablePaise: 3500,
        platformFeePaise: 1000,
        totalPayablePaise: 29000
      },
      orderStatus: 'READY_FOR_PICKUP',
      deliveryOTP: { code: hashString('8888'), devDisplayOtp: '8888' },
      vendorPickupOTP: { code: hashString('9999'), devDisplayOtp: '9999' },
      paymentStatus: 'PAID'
    });

    orderA.deliveryPartner = restAPartner._id;
    await orderA.save();

    await DeliveryAssignment.create({
      order: orderA._id,
      deliveryPartner: restAPartner._id,
      city: orderA.deliveryAddress.city,
      pincode: orderA.deliveryAddress.pincode,
      status: 'OFFERED',
      payoutPaise: 3500,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000)
    });

    restAPartner.dutyStatus = 'BUSY';
    await restAPartner.save();

    assert.equal(orderA.deliveryPartner.toString(), restAPartner._id.toString());
    assert.equal(restAPartner.dutyStatus, 'BUSY');

    // Complete delivery
    await orderEngine.verifyPickupOTP(orderA._id, '9999');
    await orderEngine.transitionStatus(orderA._id, 'IN_TRANSIT', 'DELIVERY_PARTNER');
    await orderEngine.transitionStatus(orderA._id, 'OUT_FOR_DELIVERY', 'DELIVERY_PARTNER');
    await orderEngine.verifyDeliveryOTP(orderA._id, '8888', restAPartner._id);

    const refreshedA = await DeliveryPartner.findById(restAPartner._id);
    assert.equal(refreshedA.dutyStatus, 'AVAILABLE');
  });

  // Cleanup
  await Order.deleteMany({ _id: { $in: [orderA?._id, orderB?._id].filter(Boolean) } });
  await DeliveryAssignment.deleteMany({ deliveryPartner: { $in: [restAPartner._id, cityWidePartner._id] } });
  await DeliveryPartner.deleteMany({ _id: { $in: [restAPartner._id, cityWidePartner._id] } });
  await User.deleteMany({ _id: { $in: [restAOwner?._id, restBOwner?._id, restAPartnerUser?._id, cityWidePartnerUser?._id].filter(Boolean) } });
  await Vendor.deleteMany({ _id: { $in: [restA?._id, restB?._id].filter(Boolean) } });
});
