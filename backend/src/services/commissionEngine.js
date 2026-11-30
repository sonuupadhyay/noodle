import { CommissionTransaction } from '../models/CommissionTransaction.js';
import { Ledger } from '../models/Ledger.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { Vendor } from '../models/Vendor.js';

export class CommissionEngine {
  /**
   * Resolve applicable commission rate based on hierarchy:
   * 1. Active vendor-specific override
   * 2. Vendor specific baseline rate (if set)
   * 3. Active Global Platform Setting
   * 4. System default (20%)
   */
  async resolveCommissionRate({ vendorId, orderDate = new Date() }) {
    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    const globalRate = typeof settings?.financial?.defaultCommissionPercent === 'number'
      ? settings.financial.defaultCommissionPercent
      : 20;

    const calculationBasis = settings?.financial?.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL';

    if (!vendorId) {
      return {
        ratePercent: globalRate,
        vendorSharePercent: Math.max(0, 100 - globalRate),
        isCustom: false,
        source: 'GLOBAL_SETTING',
        calculationBasis
      };
    }

    try {
      const vendor = await Vendor.findById(vendorId);
      if (vendor) {
        // 1. Check custom commission override
        if (vendor.customCommission && vendor.customCommission.enabled) {
          const from = vendor.customCommission.effectiveFrom ? new Date(vendor.customCommission.effectiveFrom) : null;
          const until = vendor.customCommission.effectiveUntil ? new Date(vendor.customCommission.effectiveUntil) : null;
          const target = new Date(orderDate);

          const isValidFrom = !from || target >= from;
          const isValidUntil = !until || target <= until;

          if (isValidFrom && isValidUntil && typeof vendor.customCommission.ratePercent === 'number') {
            const rate = Math.max(0, Math.min(100, vendor.customCommission.ratePercent));
            return {
              ratePercent: rate,
              vendorSharePercent: Math.max(0, 100 - rate),
              isCustom: true,
              source: 'VENDOR_OVERRIDE',
              reason: vendor.customCommission.reason || 'Vendor-specific negotiated commission',
              calculationBasis
            };
          }
        }

        // 2. Check vendor baseline rate
        if (typeof vendor.commissionRatePercent === 'number' && vendor.commissionRatePercent !== 20 && !vendor.customCommission?.enabled) {
          const rate = Math.max(0, Math.min(100, vendor.commissionRatePercent));
          return {
            ratePercent: rate,
            vendorSharePercent: Math.max(0, 100 - rate),
            isCustom: true,
            source: 'VENDOR_BASELINE',
            reason: 'Assigned vendor baseline rate',
            calculationBasis
          };
        }
      }
    } catch (err) {
      console.warn('Error resolving vendor commission rate, falling back to global:', err.message);
    }

    return {
      ratePercent: globalRate,
      vendorSharePercent: Math.max(0, 100 - globalRate),
      isCustom: false,
      source: 'GLOBAL_SETTING',
      calculationBasis
    };
  }

  /**
   * Calculate complete decimal-safe order pricing breakdown
   * Commission is calculated strictly on eligible food subtotal, NOT on delivery fees or taxes.
   */
  async calculateOrderPricing({
    foodSubtotalPaise,
    vendorId,
    customDiscountPaise = 0,
    configuredDeliveryFeePaise = null,
    orderDate = new Date(),
    mrpPaise = null,
    itemDiscountPaise = null
  }) {
    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' }) || {
      financial: {
        defaultCommissionPercent: 20,
        platformFeePaise: 0,
        deliveryFeePaise: 5000,
        deliveryPartnerSharePaise: 3500,
        gstPercent: 0,
        calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL'
      }
    };

    const rateInfo = await this.resolveCommissionRate({ vendorId, orderDate });
    const commissionPercent = rateInfo.ratePercent;

    // Platform Commission = Eligible Food Subtotal * Commission Percentage / 100
    const platformCommissionPaise = Math.round((foodSubtotalPaise * commissionPercent) / 100);
    // Vendor Payable = Eligible Food Subtotal - Platform Commission
    const vendorPayablePaise = foodSubtotalPaise - platformCommissionPaise;

    // Dynamic Delivery Fee: sum of configured delivery charges for dishes ordered
    const deliveryFeePaise = (configuredDeliveryFeePaise !== null && configuredDeliveryFeePaise !== undefined)
      ? Math.max(0, Math.round(Number(configuredDeliveryFeePaise)))
      : (settings.financial?.deliveryFeePaise ?? 5000);

    // Delivery Partner receives the exact customer delivery charge
    const deliveryPartnerPayablePaise = deliveryFeePaise;
    const platformFeePaise = settings.financial?.platformFeePaise ?? 0;

    // GST calculated on commissionable services (Platform fee + commission)
    const taxableServicesPaise = platformCommissionPaise + platformFeePaise;
    const taxPaise = Math.round((taxableServicesPaise * (settings.financial?.gstPercent ?? 0)) / 100);

    // 5-Row Order Pricing Calculations:
    // 1. MRP: Original item prices sum
    const totalMrpPaise = (mrpPaise !== null && mrpPaise !== undefined) ? Math.max(0, Math.round(Number(mrpPaise))) : foodSubtotalPaise;
    // 2. Item discount: difference between MRP and selling price
    const calculatedItemDiscountPaise = (itemDiscountPaise !== null && itemDiscountPaise !== undefined)
      ? Math.max(0, Math.round(Number(itemDiscountPaise)))
      : Math.max(0, totalMrpPaise - foodSubtotalPaise);
    // Coupon discount
    const couponDiscountPaise = Math.min(Math.max(0, customDiscountPaise), foodSubtotalPaise);
    // Total Discount = Item Discount + Coupon Discount
    const totalDiscountPaise = calculatedItemDiscountPaise + couponDiscountPaise;
    // 3. Sub Total = MRP - Total Discount
    const subtotalPaise = Math.max(0, totalMrpPaise - totalDiscountPaise);

    // 5. Grand Total Payable = Sub Total + Delivery Charges + any other customer charges
    const totalPayablePaise = subtotalPaise + deliveryFeePaise + platformFeePaise + taxPaise;

    return {
      mrpPaise: totalMrpPaise,
      itemDiscountPaise: calculatedItemDiscountPaise,
      couponDiscountPaise,
      totalDiscountPaise,
      subtotalPaise,
      foodSubtotalPaise,
      platformCommissionPercent: commissionPercent,
      platformCommissionPaise,
      vendorPayablePaise,
      deliveryFeePaise,
      deliveryPartnerPayablePaise,
      platformFeePaise,
      taxPaise,
      discountPaise: totalDiscountPaise,
      totalPayablePaise,
      commissionSource: rateInfo.source,
      calculationBasis: rateInfo.calculationBasis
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
      vendorSharePaise: pricing.vendorPayablePaise,
      calculationBasis: pricing.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL'
    });

    // 2. Create double-entry bookkeeping records
    const ledgerEntries = [
      // Customer payment received for food
      {
        entryType: 'FOOD_REVENUE',
        direction: 'CREDIT',
        amountPaise: pricing.foodSubtotalPaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'CUSTOMER',
        partyId: order.customer ? order.customer.toString() : 'UNKNOWN',
        description: `Customer payment for food items: ${orderNumber}`
      },
      // Platform Commission Revenue
      {
        entryType: 'COMMISSION_REVENUE',
        direction: 'CREDIT',
        amountPaise: pricing.platformCommissionPaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Platform commission (${pricing.platformCommissionPercent}% on food value): ${orderNumber}`
      },
      // Vendor Payable Liability (80% or custom share)
      {
        entryType: 'VENDOR_PAYABLE',
        direction: 'CREDIT',
        amountPaise: pricing.vendorPayablePaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'VENDOR',
        partyId: (vendor._id || vendor).toString(),
        description: `Payable to vendor after ${pricing.platformCommissionPercent}% commission: ${orderNumber}`
      },
      // Delivery Charge
      {
        entryType: 'DELIVERY_CHARGE',
        direction: 'CREDIT',
        amountPaise: pricing.deliveryFeePaise,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        partyType: 'CUSTOMER',
        partyId: order.customer ? order.customer.toString() : 'UNKNOWN',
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
      // Platform Technology Fee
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

  /**
   * Record refund ledger adjustments when order is cancelled or refunded
   */
  async recordRefundLedgers(order, refund) {
    const { orderNumber, pricing, vendor } = order;
    const refundPaise = refund.amountPaise || pricing.totalPayablePaise;
    const isFullRefund = refundPaise >= pricing.totalPayablePaise;

    // Proportional ratio for partial refunds
    const ratio = isFullRefund ? 1 : (refundPaise / pricing.totalPayablePaise);
    const commReversalPaise = Math.round((pricing.platformCommissionPaise || 0) * ratio);
    const vendorReversalPaise = Math.round((pricing.vendorPayablePaise || 0) * ratio);

    const ledgerEntries = [
      {
        entryType: 'REFUND',
        direction: 'DEBIT',
        amountPaise: refundPaise,
        referenceType: 'REFUND',
        referenceId: orderNumber,
        partyType: 'CUSTOMER',
        partyId: order.customer ? order.customer.toString() : 'UNKNOWN',
        description: `Refund issued to customer for order ${orderNumber}`
      },
      {
        entryType: 'COMMISSION_REVENUE',
        direction: 'DEBIT',
        amountPaise: commReversalPaise,
        referenceType: 'REFUND',
        referenceId: orderNumber,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Reversal of platform commission (${commReversalPaise} paise) on refund: ${orderNumber}`
      },
      {
        entryType: 'VENDOR_PAYABLE',
        direction: 'DEBIT',
        amountPaise: vendorReversalPaise,
        referenceType: 'REFUND',
        referenceId: orderNumber,
        partyType: 'VENDOR',
        partyId: (vendor._id || vendor).toString(),
        description: `Reversal of vendor payable liability on refund: ${orderNumber}`
      }
    ];

    await Ledger.insertMany(ledgerEntries);
  }

  /**
   * Simulate commission calculation for preview
   */
  simulateCalculation({ foodSubtotalRupees, commissionPercent, platformFeeRupees = 10, deliveryFeeRupees = 50 }) {
    const foodPaise = Math.round(Number(foodSubtotalRupees || 0) * 100);
    const commPct = Math.max(0, Math.min(100, Number(commissionPercent || 20)));
    const commPaise = Math.round((foodPaise * commPct) / 100);
    const vendorPaise = foodPaise - commPaise;
    const techPaise = Math.round(Number(platformFeeRupees || 0) * 100);
    const delPaise = Math.round(Number(deliveryFeeRupees || 0) * 100);
    const gstPaise = Math.round(((commPaise + techPaise) * 5) / 100);
    const totalCustomerPaise = foodPaise + techPaise + delPaise + gstPaise;

    return {
      foodSubtotalRupees: (foodPaise / 100).toFixed(2),
      commissionPercent: commPct,
      vendorSharePercent: 100 - commPct,
      platformCommissionRupees: (commPaise / 100).toFixed(2),
      vendorEarningsRupees: (vendorPaise / 100).toFixed(2),
      platformFeeRupees: (techPaise / 100).toFixed(2),
      deliveryFeeRupees: (delPaise / 100).toFixed(2),
      gstRupees: (gstPaise / 100).toFixed(2),
      totalCustomerRupees: (totalCustomerPaise / 100).toFixed(2)
    };
  }
}

export const commissionEngine = new CommissionEngine();
