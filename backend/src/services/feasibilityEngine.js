import { SystemSetting } from '../models/SystemSetting.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { Order } from '../models/Order.js';
import { calculateDistanceKm } from '../utils/helpers.js';

export class FeasibilityEngine {
  /**
   * Check whether an order can be prepared and delivered to the customer's address
   */
  async checkFeasibility({
    vendorId,
    deliveryAddress = {},
    orderQuantity = 1,
    foodSubtotalPaise = 0,
    customPrepTimeMinutes = null
  }) {
    const settings = (await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' })) || {
      bookingRules: {
        defaultPrepBufferMinutes: 20,
        defaultPackingBufferMinutes: 5,
        defaultDeliveryBufferMinutes: 15,
        maxOrdersPerHourPerVendor: 25
      }
    };

    const rules = settings.bookingRules || {};

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return {
        isFeasible: false,
        reason: 'Selected restaurant does not exist or is no longer active.'
      };
    }

    if (vendor.status !== 'APPROVED') {
      return {
        isFeasible: false,
        reason: `Restaurant is currently ${vendor.status.replace('_', ' ').toLowerCase()} and cannot accept orders.`
      };
    }

    if (!vendor.operatingHours?.isOpen) {
      return {
        isFeasible: false,
        reason: 'Restaurant kitchen is currently closed for orders.'
      };
    }

    if (vendor.minOrderPaise && foodSubtotalPaise > 0 && foodSubtotalPaise < vendor.minOrderPaise) {
      return {
        isFeasible: false,
        reason: `Minimum order value for ${vendor.kitchenName} is ₹${(vendor.minOrderPaise / 100).toFixed(0)}.`
      };
    }

    // Real serviceability verification: distance radius OR city/pincode/locality coverage
    const reqPincode = String(deliveryAddress?.pincode || '').trim();
    const reqCity = String(deliveryAddress?.city || '').trim().toLowerCase();
    const reqLocality = String(deliveryAddress?.locality || '').trim().toLowerCase();
    const reqCoords = Array.isArray(deliveryAddress?.coordinates) ? deliveryAddress.coordinates : null;
    const vendorCoords = Array.isArray(vendor.address?.location?.coordinates)
      ? vendor.address.location.coordinates
      : null;

    let distanceKm = null;
    if (reqCoords?.length === 2 && vendorCoords?.length === 2) {
      distanceKm = calculateDistanceKm(reqCoords[1], reqCoords[0], vendorCoords[1], vendorCoords[0]);
    }

    const radiusKm = vendor.deliveryRadiusKm || 10;
    const servicePincodes = (vendor.servicePincodes || []).map((p) => String(p).trim()).filter(Boolean);
    const serviceCities = (vendor.serviceCities || []).map((c) => String(c).trim().toLowerCase()).filter(Boolean);
    const serviceLocalities = (vendor.serviceLocalities || []).map((l) => String(l).trim().toLowerCase()).filter(Boolean);

    let isServiceable = true;
    let unserviceableReason = '';

    if (distanceKm !== null && distanceKm > radiusKm) {
      const pincodeCovered = reqPincode && (servicePincodes.includes(reqPincode) || vendor.address?.pincode === reqPincode);
      if (!pincodeCovered) {
        isServiceable = false;
        unserviceableReason = `Your location is ${distanceKm} km away, outside ${vendor.kitchenName}'s ${radiusKm} km delivery radius.`;
      }
    } else if (reqPincode && servicePincodes.length > 0) {
      const pincodeCovered = servicePincodes.includes(reqPincode) || vendor.address?.pincode === reqPincode;
      if (!pincodeCovered && distanceKm === null) {
        isServiceable = false;
        unserviceableReason = `${vendor.kitchenName} does not currently deliver to PIN code ${reqPincode}.`;
      }
    } else if (reqCity) {
      const vendorCity = String(vendor.address?.city || '').trim().toLowerCase();
      const cityMatched =
        vendorCity === reqCity ||
        serviceCities.includes(reqCity) ||
        (reqLocality && serviceLocalities.includes(reqLocality));
      if (!cityMatched && (vendorCity || serviceCities.length > 0)) {
        isServiceable = false;
        unserviceableReason = `${vendor.kitchenName} delivers in ${vendor.address?.city || serviceCities[0]} and does not serve ${deliveryAddress.city}.`;
      }
    }

    if (!isServiceable) {
      return {
        isFeasible: false,
        reason: unserviceableReason,
        details: { distanceKm, radiusKm }
      };
    }

    // Check Vendor Capacity within the current hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const activeOrdersInSlot = await Order.countDocuments({
      vendor: vendorId,
      createdAt: { $gte: oneHourAgo },
      orderStatus: { $in: ['PENDING', 'ORDER_PLACED', 'PAYMENT_CONFIRMED', 'CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING'] }
    });

    const maxCapacity = vendor.cookingCapacity?.maxOrdersPerHour || rules.maxOrdersPerHourPerVendor || 25;
    if (activeOrdersInSlot + orderQuantity > maxCapacity) {
      return {
        isFeasible: false,
        reason: `Kitchen is currently busy (${activeOrdersInSlot}/${maxCapacity} active orders this hour). Please try again shortly.`
      };
    }

    const prepTime = customPrepTimeMinutes || vendor.cookingCapacity?.defaultPrepTimeMinutes || rules.defaultPrepBufferMinutes || 20;
    const packingTime = vendor.cookingCapacity?.defaultPackingTimeMinutes || rules.defaultPackingBufferMinutes || 5;
    const travelTime =
      distanceKm !== null
        ? Math.max(10, Math.round(distanceKm * 3.5))
        : (vendor.cookingCapacity?.deliveryBufferMinutes || rules.defaultDeliveryBufferMinutes || 15);

    const estimatedDeliveryMinutes = prepTime + packingTime + travelTime;

    const cityFilter = reqCity || String(vendor.address?.city || '').trim();
    const activePartnersCount = await DeliveryPartner.countDocuments({
      ...(cityFilter ? { operatingCity: new RegExp(`^${cityFilter}$`, 'i') } : {}),
      status: 'APPROVED',
      isOnline: true
    });

    return {
      isFeasible: true,
      reason: 'Restaurant delivers to your address.',
      details: {
        distanceKm,
        estimatedDeliveryMinutes,
        prepTime,
        packingTime,
        travelTime,
        activePartnersAvailable: activePartnersCount
      }
    };
  }
}

export const feasibilityEngine = new FeasibilityEngine();
