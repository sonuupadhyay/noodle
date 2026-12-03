import { Vendor } from '../models/Vendor.js';
import { FoodItem } from '../models/FoodItem.js';

export class VendorAssignmentEngine {
  /**
   * Find all verified, open restaurants serving a given city or pincode who have active menu items
   */
  async findEligibleVendors({ city = '', pincode = '' } = {}) {
    const query = {
      status: 'APPROVED',
      'operatingHours.isOpen': true
    };
    const ors = [];
    if (city) {
      const rx = new RegExp(`^${String(city).trim()}$`, 'i');
      ors.push({ 'address.city': rx }, { serviceCities: rx });
    }
    if (pincode) {
      const pin = String(pincode).trim();
      ors.push({ 'address.pincode': pin }, { servicePincodes: pin });
    }
    if (ors.length > 0) query.$or = ors;

    const vendors = await Vendor.find(query).populate('user', 'name phone email');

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
