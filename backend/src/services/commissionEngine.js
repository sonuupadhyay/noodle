import { CommissionTransaction } from '../models/CommissionTransaction.js';
import { Ledger } from '../models/Ledger.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { Vendor } from '../models/Vendor.js';

export class CommissionEngine {
  /**
   * Calculate complete order pricing breakdown
   */
  async calculateOrderPricing({ foodSubtotalPaise, vendorId, customDiscountPaise = 0, configuredDeliveryFeePaise = null }) {
    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' }) || {
      financial: {
        defaultCommissionPercent: 20,
        platformFeePaise: 1000,
        deliveryFeePaise: 5000,
        deliveryPartnerSharePaise: 3500,
        gstPercent: 5
      }
    };

    let commissionPercent = settings.financial.defaultCommissionPercent;

    if (vendorId) {
      const vendor = await Vendor.findById(vendorId);
      if (vendor && typeof vendor.commissionRatePercent === 'number') {
        commissionPercent = vendor.commissionRatePercent;
      }
    }

    const platformCommissionPaise = Math.round((foodSubtotalPaise * commissionPercent) / 100);
    const vendorPayablePaise = foodSubtotalPaise - platformCommissionPaise;

    // Dynamic Delivery Fee: sum of configured delivery charges for dishes ordered
    const deliveryFeePaise = (configuredDeliveryFeePaise !== null && configuredDeliveryFeePaise !== undefined)
      ? Math.max(0, Math.round(Number(configuredDeliveryFeePaise)))
      : (settings.financial?.deliveryFeePaise ?? 5000);

    // Delivery Partner receives the exact customer delivery charge
    const deliveryPartnerPayablePaise = deliveryFeePaise;
    const platformFeePaise = settings.financial?.platformFeePaise ?? 1000;

    // GST calculated on commissionable services (Platform fee + commission)
    const taxableServicesPaise = platformCommissionPaise + platformFeePaise;
    const taxPaise = Math.round((taxableServicesPaise * (settings.financial?.gstPercent ?? 5)) / 100);

    const discountPaise = Math.min(customDiscountPaise, foodSubtotalPaise);
    const totalPayablePaise = foodSubtotalPaise + deliveryFeePaise + platformFeePaise + taxPaise - discountPaise;

    return {
      foodSubtotalPaise,
      platformCommissionPercent: commissionPercent,
      platformCommissionPaise,
      vendorPayablePaise,
      deliveryFeePaise,
      deliveryPartnerPayablePaise,
      platformFeePaise,
      taxPaise,
      discountPaise,
      totalPayablePaise
    };
  }

  /**
   * Record transactions and multi-entry ledgers when order is confirmed
   */
  async recordOrderLedgers(order) {
    const { orderNumber, pricing, vendor } = order;

    // 1. Record Commission Transaction
    await CommissionTransaction.create({
      order: order._id,
      vendor: vendor._id || vendor,
      foodAmountPaise: pricing.foodSubtotalPaise,
      commissionRatePercent: pricing.platformCommissionPercent,
      commissionAmountPaise: pricing.platformCommissionPaise,
      vendorSharePaise: pricing.vendorPayablePaise
    });

    // 2. Create double-entry bookkeeping records
    const ledgerEntries = [
      // Customer payment received
      {
        entryType: 'FOOD_REVENUE',
        direction: 'CREDIT',
        amountPaise: pricing.foodSubtotalPaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'CUSTOMER',
        partyId: order.customer.toString(),
        description: `Customer payment for food items: ${orderNumber}`
      },
      // Platform Commission
      {
        entryType: 'COMMISSION_REVENUE',
        direction: 'CREDIT',
        amountPaise: pricing.platformCommissionPaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Platform commission (${pricing.platformCommissionPercent}%): ${orderNumber}`
      },
      // Vendor Payable Liability
      {
        entryType: 'VENDOR_PAYABLE',
        direction: 'CREDIT',
        amountPaise: pricing.vendorPayablePaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'VENDOR',
        partyId: vendor.toString(),
        description: `Payable to vendor after commission: ${orderNumber}`
      },
      // Delivery Charge
      {
        entryType: 'DELIVERY_CHARGE',
        direction: 'CREDIT',
        amountPaise: pricing.deliveryFeePaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'CUSTOMER',
        partyId: order.customer.toString(),
        description: `Delivery charge collected: ${orderNumber}`
      },
      // Delivery Partner Payable Liability
      {
        entryType: 'DELIVERY_PAYABLE',
        direction: 'CREDIT',
        amountPaise: pricing.deliveryPartnerPayablePaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'DELIVERY_PARTNER',
        partyId: order.deliveryPartner ? order.deliveryPartner.toString() : 'UNASSIGNED',
        description: `Payable to delivery partner: ${orderNumber}`
      },
      // Platform Convenience Fee
      {
        entryType: 'PLATFORM_FEE',
        direction: 'CREDIT',
        amountPaise: pricing.platformFeePaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Platform technology & handling fee: ${orderNumber}`
      },
      // Tax / GST
      {
        entryType: 'TAX_GST',
        direction: 'CREDIT',
        amountPaise: pricing.taxPaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'PLATFORM',
        partyId: 'TAX_AUTHORITY',
        description: `GST collected on services: ${orderNumber}`
      }
    ];

    await Ledger.insertMany(ledgerEntries);
  }
}

export const commissionEngine = new CommissionEngine();

