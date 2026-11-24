import { SystemSetting } from '../models/SystemSetting.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { Order } from '../models/Order.js';

export class FeasibilityEngine {
  /**
   * Check whether an order can be prepared and delivered safely before train departure
   */
  async checkFeasibility({
    trainEtaMinutesFromNow,
    vendorId,
    stationCode,
    orderQuantity = 1,
    customPrepTimeMinutes = null
  }) {
    // 1. Load System Setting configuration for buffers
    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' }) || {
      bookingRules: {
        minAdvanceBookingMinutes: 60,
        defaultPrepBufferMinutes: 25,
        defaultPackingBufferMinutes: 5,
        defaultTravelBufferMinutes: 20,
        minSafetyBufferMinutes: 15,
        maxOrdersPerHourPerVendor: 25
      }
    };

    const rules = settings.bookingRules;

    // 2. Fetch vendor details
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return {
        isFeasible: false,
        reason: 'Selected vendor does not exist or has been removed.'
      };
    }

    if (vendor.status !== 'APPROVED') {
      return {
        isFeasible: false,
        reason: `Vendor is currently ${vendor.status.replace('_', ' ').toLowerCase()} and cannot accept orders.`
      };
    }

    if (!vendor.operatingHours.isOpen) {
      return {
        isFeasible: false,
        reason: 'Vendor kitchen is currently closed.'
      };
    }

    // Check station support
    const requestedStation = (stationCode || vendor.deliveryStations?.[0] || '').trim().toUpperCase();
    if (requestedStation && vendor.deliveryStations && vendor.deliveryStations.length > 0) {
      const match = vendor.deliveryStations.some(s => s.trim().toUpperCase() === requestedStation);
      if (!match) {
        return {
          isFeasible: false,
          reason: `Vendor does not service station ${requestedStation}.`
        };
      }
    }

    // 3. Compute Required Time
    const prepTime = customPrepTimeMinutes || vendor.cookingCapacity?.defaultPrepTimeMinutes || rules.defaultPrepBufferMinutes;
    const packingTime = vendor.cookingCapacity?.defaultPackingTimeMinutes || rules.defaultPackingBufferMinutes;
    const travelTime = vendor.cookingCapacity?.stationTravelBufferMinutes || rules.defaultTravelBufferMinutes;
    const safetyBuffer = rules.minSafetyBufferMinutes;

    const totalRequiredMinutes = prepTime + packingTime + travelTime + safetyBuffer;
    const availableMinutes = trainEtaMinutesFromNow;

    if (availableMinutes < totalRequiredMinutes) {
      return {
        isFeasible: false,
        reason: `Insufficient time for pure & fresh preparation. Required: ${totalRequiredMinutes} mins, Train arriving in: ${availableMinutes} mins.`,
        details: {
          availableMinutes,
          totalRequiredMinutes,
          prepTime,
          packingTime,
          travelTime,
          safetyBuffer
        }
      };
    }

    // 4. Check Vendor Capacity within the current hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const activeOrdersInSlot = await Order.countDocuments({
      vendor: vendorId,
      createdAt: { $gte: oneHourAgo },
      orderStatus: { $in: ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING'] }
    });

    const maxCapacity = vendor.cookingCapacity?.maxOrdersPerHour || rules.maxOrdersPerHourPerVendor;
    if (activeOrdersInSlot + orderQuantity > maxCapacity) {
      return {
        isFeasible: false,
        reason: `Vendor kitchen is currently operating at maximum capacity (${activeOrdersInSlot}/${maxCapacity} orders in current slot). Please choose another station or vendor.`
      };
    }

    // 5. Check Delivery Partner availability for this station
    const activePartnersCount = await DeliveryPartner.countDocuments({
      preferredStations: stationCode.toUpperCase(),
      status: 'APPROVED',
      isOnline: true
    });

    return {
      isFeasible: true,
      reason: 'Delivery is feasible within safe time limits.',
      details: {
        availableMinutes,
        totalRequiredMinutes,
        prepTime,
        packingTime,
        travelTime,
        safetyBuffer,
        activePartnersAvailable: activePartnersCount
      }
    };
  }
}

export const feasibilityEngine = new FeasibilityEngine();

