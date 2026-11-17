import { Vendor } from '../models/Vendor.js';
import { FoodItem } from '../models/FoodItem.js';

export class VendorAssignmentEngine {
  /**
   * Find all verified, open vendors serving a given station who have active items
   */
  async findEligibleVendors(stationCode) {
    const code = stationCode.toUpperCase();
    const vendors = await Vendor.find({
      deliveryStations: code,
      status: 'APPROVED',
      'operatingHours.isOpen': true
    }).populate('user', 'name phone email');

    // Filter to vendors who have at least one active approved food item
    const eligible = [];
    for (const v of vendors) {
      const activeFoodCount = await FoodItem.countDocuments({
        vendor: v._id,
        isAvailable: true,
        approvalStatus: 'APPROVED'
      });
      if (activeFoodCount > 0) {
        eligible.push({
          vendor: v,
          activeFoodCount
        });
      }
    }

    return eligible;
  }
}

export const vendorAssignmentEngine = new VendorAssignmentEngine();

