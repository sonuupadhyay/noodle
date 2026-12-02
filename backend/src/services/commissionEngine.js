import { CommissionTransaction } from '../models/CommissionTransaction.js';
import { Ledger } from '../models/Ledger.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { Vendor } from '../models/Vendor.js';
import { platformFeeService } from './platformFeeService.js';

export class CommissionEngine {
  /**
   * Generate a unique balanced accounting journal ID
   */
  generateJournalId(prefix = 'JRN') {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  /**
   * Enforces double-entry accounting equation: Total Debits === Total Credits
   * Never creates unbalanced journals.
   */
  async postBalancedJournal({ entries = [], referenceType = 'ADJUSTMENT', referenceId, description = '', adminUser = null, isReversal = false, reversedJournalId = null, session = null }) {
    if (!Array.isArray(entries) || entries.length === 0) {
      throw new Error('Cannot post empty accounting journal.');
    }

    let debitTotal = 0;
    let creditTotal = 0;
    for (const e of entries) {
      const amt = Math.round(Number(e.amountPaise || 0));
      if (amt < 0) throw new Error('Negative ledger amount is prohibited.');
      if (e.direction === 'DEBIT') debitTotal += amt;
      else if (e.direction === 'CREDIT') creditTotal += amt;
      else throw new Error(`Invalid ledger direction: ${e.direction}`);
    }

    if (debitTotal !== creditTotal) {
      throw new Error(`Accounting equation violated: Total Debits (${debitTotal}) != Total Credits (${creditTotal})`);
    }

    const nonZeroEntries = entries.filter((e) => Math.round(Number(e.amountPaise || 0)) > 0);
    if (nonZeroEntries.length === 0) return { journalId: null, entries: [] };

    const journalId = this.generateJournalId(isReversal ? 'REV' : 'JRN');
    const docs = nonZeroEntries.map((e) => ({
      journalId,
      entryType: e.entryType,
      ledgerAccount: e.ledgerAccount || 'GENERAL',
      accountName: e.accountName || e.ledgerAccount || e.entryType,
      direction: e.direction,
      amountPaise: Math.round(Number(e.amountPaise)),
      referenceType: e.referenceType || referenceType,
      referenceId: String(e.referenceId || referenceId),
      partyType: e.partyType || 'PLATFORM',
      partyId: e.partyId ? String(e.partyId) : 'PLATFORM_MAIN',
      description: e.description || description,
      isReversal: Boolean(isReversal),
      reversedJournalId: reversedJournalId || undefined,
      createdBy: adminUser?._id || undefined,
      createdByName: adminUser?.name || (adminUser ? 'Admin' : 'SYSTEM'),
      metadata: e.metadata || undefined
    }));

    const inserted = await Ledger.insertMany(docs, session ? { session } : undefined);
    return { journalId, entries: inserted };
  }

  /**
   * Resolve applicable commission rate based on hierarchy:
   * 1. Active vendor-specific custom override (within effective dates)
   * 2. Active category-specific commission rule (within effective dates)
   * 3. Vendor baseline rate
   * 4. Active Global Platform Setting
   * 5. System default (20%)
   */
  async resolveCommissionRate({ vendorId, categoryId = null, categoryIds = [], orderDate = new Date() }) {
    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    const globalRate = typeof settings?.financial?.defaultCommissionPercent === 'number'
      ? settings.financial.defaultCommissionPercent
      : 20;

    const calculationBasis = settings?.financial?.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL';
    const target = new Date(orderDate);

    // Prepare lookup set for category IDs
    const catList = [
      ...(categoryId ? [String(categoryId)] : []),
      ...(Array.isArray(categoryIds) ? categoryIds.map((c) => String(c)) : [])
    ].filter(Boolean);

    if (vendorId) {
      try {
        const vendor = await Vendor.findById(vendorId);
        if (vendor) {
          // 1. Check custom commission override
          if (vendor.customCommission && vendor.customCommission.enabled) {
            const from = vendor.customCommission.effectiveFrom ? new Date(vendor.customCommission.effectiveFrom) : null;
            const until = vendor.customCommission.effectiveUntil ? new Date(vendor.customCommission.effectiveUntil) : null;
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

          // 2. Check category-specific commission rule
          const catRules = settings?.financial?.categoryCommissionRules || [];
          if (catList.length > 0 && catRules.length > 0) {
            const matchedRule = catRules.find((r) => {
              if (!r.enabled || !r.category) return false;
              if (!catList.includes(String(r.category))) return false;
              const from = r.effectiveFrom ? new Date(r.effectiveFrom) : null;
              const until = r.effectiveUntil ? new Date(r.effectiveUntil) : null;
              return (!from || target >= from) && (!until || target <= until);
            });
            if (matchedRule && typeof matchedRule.ratePercent === 'number') {
              const rate = Math.max(0, Math.min(100, matchedRule.ratePercent));
              return {
                ratePercent: rate,
                vendorSharePercent: Math.max(0, 100 - rate),
                isCustom: true,
                source: 'CATEGORY_RULE',
                reason: matchedRule.reason || `Category rule (${matchedRule.categoryName || 'Category'})`,
                calculationBasis
              };
            }
          }

          // 3. Check vendor baseline rate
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
    }

    // Check category rule even when vendorId isn't matched above
    const catRules = settings?.financial?.categoryCommissionRules || [];
    if (catList.length > 0 && catRules.length > 0) {
      const matchedRule = catRules.find((r) => {
        if (!r.enabled || !r.category) return false;
        if (!catList.includes(String(r.category))) return false;
        const from = r.effectiveFrom ? new Date(r.effectiveFrom) : null;
        const until = r.effectiveUntil ? new Date(r.effectiveUntil) : null;
        return (!from || target >= from) && (!until || target <= until);
      });
      if (matchedRule && typeof matchedRule.ratePercent === 'number') {
        const rate = Math.max(0, Math.min(100, matchedRule.ratePercent));
        return {
          ratePercent: rate,
          vendorSharePercent: Math.max(0, 100 - rate),
          isCustom: true,
          source: 'CATEGORY_RULE',
          reason: matchedRule.reason || `Category rule (${matchedRule.categoryName || 'Category'})`,
          calculationBasis
        };
      }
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
   * Resolve active platform fee in paise (Fixed, Percentage, Hybrid + Vendor-specific + Waiver thresholds)
   */
  resolvePlatformFeePaise({ settings, foodSubtotalPaise = 0, vendorId = null, orderDate = new Date() }) {
    const legacyFee = settings?.financial?.platformFeePaise ?? 0;
    const cfg = settings?.financial?.platformFeeConfig;
    if (!cfg) return legacyFee;

    const target = new Date(orderDate);
    if (cfg.waiveAboveOrderPaise > 0 && foodSubtotalPaise >= cfg.waiveAboveOrderPaise) {
      return 0;
    }
    if (cfg.minOrderPaiseForFee > 0 && foodSubtotalPaise < cfg.minOrderPaiseForFee) {
      return 0;
    }

    if (vendorId && Array.isArray(cfg.vendorSpecificFees)) {
      const vRule = cfg.vendorSpecificFees.find((v) => {
        if (!v.enabled || !v.vendor || String(v.vendor) !== String(vendorId)) return false;
        const from = v.effectiveFrom ? new Date(v.effectiveFrom) : null;
        const until = v.effectiveUntil ? new Date(v.effectiveUntil) : null;
        return (!from || target >= from) && (!until || target <= until);
      });
      if (vRule) {
        if (vRule.mode === 'PERCENTAGE') return Math.round((foodSubtotalPaise * (vRule.percentRate || 0)) / 100);
        if (vRule.mode === 'HYBRID') return Math.round(vRule.fixedPaise || 0) + Math.round((foodSubtotalPaise * (vRule.percentRate || 0)) / 100);
        return Math.round(vRule.fixedPaise || 0);
      }
    }

    const from = cfg.effectiveFrom ? new Date(cfg.effectiveFrom) : null;
    const until = cfg.effectiveUntil ? new Date(cfg.effectiveUntil) : null;
    if ((from && target < from) || (until && target > until)) {
      return legacyFee;
    }

    if (cfg.mode === 'PERCENTAGE') {
      return Math.round((foodSubtotalPaise * (cfg.percentRate || 0)) / 100);
    }
    if (cfg.mode === 'HYBRID') {
      return Math.round(cfg.fixedPaise || legacyFee) + Math.round((foodSubtotalPaise * (cfg.percentRate || 0)) / 100);
    }
    return cfg.fixedPaise !== undefined && cfg.fixedPaise !== null ? Math.round(cfg.fixedPaise) : legacyFee;
  }

  /**
   * Calculate complete decimal-safe order pricing breakdown
   * Commission is calculated strictly on eligible food subtotal, NOT on delivery fees or taxes.
   */
  async calculateOrderPricing({
    foodSubtotalPaise,
    vendorId,
    categoryId = null,
    categoryIds = [],
    customDiscountPaise = 0,
    configuredDeliveryFeePaise = null,
    stationCode = null,
    trainNumber = null,
    distanceKm = null,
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

    const rateInfo = await this.resolveCommissionRate({ vendorId, categoryId, categoryIds, orderDate });
    const commissionPercent = rateInfo.ratePercent;

    // Platform Commission = Eligible Food Subtotal * Commission Percentage / 100
    const platformCommissionPaise = Math.round((foodSubtotalPaise * commissionPercent) / 100);
    // Vendor Payable = Eligible Food Subtotal - Platform Commission
    const vendorPayablePaise = foodSubtotalPaise - platformCommissionPaise;

    // Dynamic Delivery Fee
    const dCfg = settings.financial?.deliveryChargeConfig;
    let deliveryFeePaise = settings.financial?.deliveryFeePaise ?? 5000;
    if (configuredDeliveryFeePaise !== null && configuredDeliveryFeePaise !== undefined) {
      deliveryFeePaise = Math.max(0, Math.round(Number(configuredDeliveryFeePaise)));
    } else if (dCfg) {
      deliveryFeePaise = Math.max(0, Math.round(dCfg.defaultFixedPaise ?? deliveryFeePaise));
      if (dCfg.mode === 'DISTANCE_BASED' && distanceKm != null && distanceKm > (dCfg.baseDistanceKm || 0)) {
        const extraKm = Math.max(0, Number(distanceKm) - (dCfg.baseDistanceKm || 0));
        deliveryFeePaise += Math.round(extraKm * (dCfg.perKmPaise || 0));
      }
      if (stationCode && Array.isArray(dCfg.stationCharges)) {
        const stMatch = dCfg.stationCharges.find((s) => s.enabled && String(s.stationCode).toUpperCase() === String(stationCode).toUpperCase());
        if (stMatch && typeof stMatch.chargePaise === 'number') {
          deliveryFeePaise = Math.max(0, Math.round(stMatch.chargePaise));
        }
      }
      if (trainNumber && Array.isArray(dCfg.trainCharges)) {
        const trMatch = dCfg.trainCharges.find((t) => t.enabled && String(t.trainNumber) === String(trainNumber));
        if (trMatch && typeof trMatch.surchargePaise === 'number') {
          deliveryFeePaise += Math.max(0, Math.round(trMatch.surchargePaise));
        }
      }
      if (dCfg.additionalAdjustmentsPaise) {
        deliveryFeePaise = Math.max(0, deliveryFeePaise + Math.round(dCfg.additionalAdjustmentsPaise));
      }
    }

    // Delivery Partner Payable
    let deliveryPartnerPayablePaise = deliveryFeePaise;
    if (dCfg?.partnerShareMode === 'FIXED') {
      deliveryPartnerPayablePaise = Math.max(0, Math.round(dCfg.partnerFixedPaise ?? deliveryFeePaise));
    } else if (dCfg?.partnerShareMode === 'PERCENT') {
      deliveryPartnerPayablePaise = Math.round((deliveryFeePaise * (dCfg.partnerSharePercent ?? 100)) / 100);
    }
    if (dCfg && stationCode && Array.isArray(dCfg.stationCharges)) {
      const stMatch = dCfg.stationCharges.find((s) => s.enabled && String(s.stationCode).toUpperCase() === String(stationCode).toUpperCase());
      if (stMatch?.partnerBonusPaise) {
        deliveryPartnerPayablePaise += Math.round(stMatch.partnerBonusPaise);
      }
    }

    const feeSnapshot = await platformFeeService.calculatePlatformFee({
      foodSubtotalPaise,
      vendorId,
      orderDate
    });
    const platformFeePaise = feeSnapshot.platformFeePaise;
    const feeGstPaise = feeSnapshot.gstAmountPaise;

    // Tax / GST calculation (never hardcoded; combines fee GST cleanly without double-taxing)
    const tCfg = settings.financial?.taxConfig;
    let extraTaxPaise = 0;
    if (tCfg?.gstEnabled) {
      const foodTax = Math.round((foodSubtotalPaise * (tCfg.foodGstPercent || 0)) / 100);
      const feeTax = feeGstPaise > 0 ? feeGstPaise : Math.round((platformFeePaise * (tCfg.platformFeeGstPercent || 0)) / 100);
      const commTax = Math.round((platformCommissionPaise * (tCfg.commissionGstPercent || 0)) / 100);
      const delTax = Math.round((deliveryFeePaise * (tCfg.deliveryGstPercent || 0)) / 100);
      extraTaxPaise = foodTax + commTax + delTax;
      const totalTax = feeTax + extraTaxPaise;
      // Preserve feeGstPaise & total taxPaise accurately
      var taxPaise = totalTax;
    } else {
      const legacyGst = settings.financial?.gstPercent ?? 0;
      const commTax = legacyGst > 0 ? Math.round((platformCommissionPaise * legacyGst) / 100) : 0;
      const legacyFeeTax = feeGstPaise > 0 ? feeGstPaise : Math.round((platformFeePaise * legacyGst) / 100);
      var taxPaise = commTax + legacyFeeTax;
    }

    // 5-Row Order Pricing Calculations:
    const totalMrpPaise = (mrpPaise !== null && mrpPaise !== undefined) ? Math.max(0, Math.round(Number(mrpPaise))) : foodSubtotalPaise;
    const calculatedItemDiscountPaise = (itemDiscountPaise !== null && itemDiscountPaise !== undefined)
      ? Math.max(0, Math.round(Number(itemDiscountPaise)))
      : Math.max(0, totalMrpPaise - foodSubtotalPaise);
    const couponDiscountPaise = Math.min(Math.max(0, customDiscountPaise), foodSubtotalPaise);
    const totalDiscountPaise = calculatedItemDiscountPaise + couponDiscountPaise;
    const subtotalPaise = Math.max(0, totalMrpPaise - totalDiscountPaise);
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
      feeGstPaise,
      platformFeeSnapshot: feeSnapshot,
      taxPaise,
      discountPaise: totalDiscountPaise,
      totalPayablePaise,
      commissionSource: rateInfo.source,
      calculationBasis: rateInfo.calculationBasis
    };
  }

  /**
   * Record balanced double-entry ledgers when order payment is confirmed
   * Enforces Total Debits === Total Credits
   */
  async recordOrderLedgers(order) {
    const { orderNumber, pricing, vendor } = order;
    if (!pricing) return;

    // 1. Idempotent CommissionTransaction upsert
    const existingComm = await CommissionTransaction.findOne({ order: order._id });
    if (!existingComm) {
      await CommissionTransaction.create({
        order: order._id,
        vendor: vendor._id || vendor,
        foodAmountPaise: pricing.foodSubtotalPaise || 0,
        commissionRatePercent: pricing.platformCommissionPercent || 0,
        commissionAmountPaise: pricing.platformCommissionPaise || 0,
        vendorSharePaise: pricing.vendorPayablePaise || 0,
        calculationBasis: pricing.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL'
      });
    }

    // Prevent duplicate order confirmation journals
    const existingOrderLedger = await Ledger.findOne({
      referenceType: 'ORDER',
      referenceId: orderNumber,
      journalId: { $exists: true, $ne: null }
    });
    if (existingOrderLedger) return;

    const totalPayablePaise = Math.max(0, Math.round(pricing.totalPayablePaise || 0));
    const couponDiscountPaise = Math.max(0, Math.round(pricing.couponDiscountPaise || 0));
    const commissionPaise = Math.max(0, Math.round(pricing.platformCommissionPaise || 0));
    const vendorPayablePaise = Math.max(0, Math.round(pricing.vendorPayablePaise || 0));
    const deliveryFeePaise = Math.max(0, Math.round(pricing.deliveryFeePaise || 0));
    const deliveryPartnerPayablePaise = Math.max(0, Math.round(pricing.deliveryPartnerPayablePaise ?? deliveryFeePaise));
    const platformFeePaise = Math.max(0, Math.round(pricing.platformFeePaise || 0));
    const taxPaise = Math.max(0, Math.round(pricing.taxPaise || 0));

    const deliveryMarginPaise = Math.max(0, deliveryFeePaise - deliveryPartnerPayablePaise);
    const deliverySubsidyPaise = Math.max(0, deliveryPartnerPayablePaise - deliveryFeePaise);

    // Ensure debits balance credits exactly even if pricing.subtotalPaise differed from foodSubtotal - couponDiscount
    const totalCredits = commissionPaise + vendorPayablePaise + deliveryPartnerPayablePaise + deliveryMarginPaise + platformFeePaise + taxPaise;
    const baseDebits = totalPayablePaise + couponDiscountPaise + deliverySubsidyPaise;
    const diff = totalCredits - baseDebits;

    const entries = [
      {
        entryType: 'CASH_RECEIPT',
        ledgerAccount: 'BANK',
        accountName: 'Gateway / Escrow Clearing Account',
        direction: 'DEBIT',
        amountPaise: totalPayablePaise,
        partyType: 'CUSTOMER',
        partyId: order.customer ? order.customer.toString() : 'UNKNOWN',
        description: `Customer checkout payment captured for order ${orderNumber}`
      }
    ];

    if (couponDiscountPaise > 0) {
      entries.push({
        entryType: 'ADJUSTMENT',
        ledgerAccount: 'PLATFORM_REVENUE',
        accountName: 'Promotional Coupon Subsidy',
        direction: 'DEBIT',
        amountPaise: couponDiscountPaise,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Coupon subsidy absorbed by platform for order ${orderNumber}`
      });
    }

    if (deliverySubsidyPaise > 0) {
      entries.push({
        entryType: 'ADJUSTMENT',
        ledgerAccount: 'PLATFORM_REVENUE',
        accountName: 'Delivery Runner Subsidy',
        direction: 'DEBIT',
        amountPaise: deliverySubsidyPaise,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Delivery payout subsidy on order ${orderNumber}`
      });
    }

    if (diff > 0) {
      entries.push({
        entryType: 'ADJUSTMENT',
        ledgerAccount: 'GENERAL',
        accountName: 'Pricing Rounding / Subsidy Offset',
        direction: 'DEBIT',
        amountPaise: diff,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Accounting offset balance on order ${orderNumber}`
      });
    } else if (diff < 0) {
      entries.push({
        entryType: 'FOOD_REVENUE',
        ledgerAccount: 'PLATFORM_REVENUE',
        accountName: 'Unallocated Order Surcharge',
        direction: 'CREDIT',
        amountPaise: Math.abs(diff),
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Additional surcharge recognized on order ${orderNumber}`
      });
    }

    if (commissionPaise > 0) {
      entries.push({
        entryType: 'COMMISSION_REVENUE',
        ledgerAccount: 'COMMISSION',
        accountName: 'Platform Commission Income',
        direction: 'CREDIT',
        amountPaise: commissionPaise,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Platform commission (${pricing.platformCommissionPercent}% on food value): ${orderNumber}`
      });
    }

    if (vendorPayablePaise > 0) {
      entries.push({
        entryType: 'VENDOR_PAYABLE',
        ledgerAccount: 'VENDOR',
        accountName: 'Vendor Kitchen Payable Liability',
        direction: 'CREDIT',
        amountPaise: vendorPayablePaise,
        partyType: 'VENDOR',
        partyId: (vendor._id || vendor).toString(),
        description: `Payable to vendor after ${pricing.platformCommissionPercent}% commission: ${orderNumber}`
      });
    }

    if (deliveryPartnerPayablePaise > 0) {
      entries.push({
        entryType: 'DELIVERY_PAYABLE',
        ledgerAccount: 'FLEET',
        accountName: 'Delivery Fleet Payable Liability',
        direction: 'CREDIT',
        amountPaise: deliveryPartnerPayablePaise,
        partyType: 'DELIVERY_PARTNER',
        partyId: order.deliveryPartner ? order.deliveryPartner.toString() : 'UNASSIGNED',
        description: `Payable to delivery partner: ${orderNumber}`
      });
    }

    if (deliveryMarginPaise > 0) {
      entries.push({
        entryType: 'DELIVERY_CHARGE',
        ledgerAccount: 'PLATFORM_REVENUE',
        accountName: 'Platform Delivery Margin',
        direction: 'CREDIT',
        amountPaise: deliveryMarginPaise,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Net delivery margin on order ${orderNumber}`
      });
    }

    if (platformFeePaise > 0) {
      entries.push({
        entryType: 'PLATFORM_FEE',
        ledgerAccount: 'PLATFORM_REVENUE',
        accountName: 'Platform Technology Fee Revenue',
        direction: 'CREDIT',
        amountPaise: platformFeePaise,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Platform technology & handling fee: ${orderNumber}`
      });
    }

    if (taxPaise > 0) {
      entries.push({
        entryType: 'TAX_GST',
        ledgerAccount: 'TAX',
        accountName: 'Output GST Payable Account',
        direction: 'CREDIT',
        amountPaise: taxPaise,
        partyType: 'PLATFORM',
        partyId: 'TAX_AUTHORITY',
        description: `GST collected on order services: ${orderNumber}`
      });
    }

    const journalRes = await this.postBalancedJournal({
      entries,
      referenceType: 'ORDER',
      referenceId: orderNumber,
      description: `Order payment confirmation journal for ${orderNumber}`
    });

    await platformFeeService.recordOrderFeeTransaction({
      order,
      journalId: journalRes?.journalId || ''
    }).catch((err) => console.warn('PlatformFeeTransaction record note:', err.message));
  }

  /**
   * Record balanced refund ledger adjustments when order is cancelled or refunded
   */
  async recordRefundLedgers(order, refund, adminUser = null) {
    const { orderNumber, pricing, vendor } = order;
    const totalPayable = pricing?.totalPayablePaise || refund.amountPaise || 0;
    const refundPaise = Math.max(0, Math.round(refund.amountPaise || totalPayable));
    if (refundPaise === 0) return null;

    const isFullRefund = totalPayable > 0 ? refundPaise >= totalPayable : true;
    const ratio = isFullRefund || totalPayable === 0 ? 1 : (refundPaise / totalPayable);

    let commReversalPaise = Math.round((pricing?.platformCommissionPaise || 0) * ratio);
    let vendorReversalPaise = Math.round((pricing?.vendorPayablePaise || 0) * ratio);
    const overheadSum = commReversalPaise + vendorReversalPaise;
    if (overheadSum > refundPaise) {
      // Cap reversals strictly to refundPaise
      vendorReversalPaise = Math.min(vendorReversalPaise, refundPaise);
      commReversalPaise = Math.max(0, refundPaise - vendorReversalPaise);
    }
    const customerOverheadRefundPaise = Math.max(0, refundPaise - vendorReversalPaise - commReversalPaise);

    const entries = [
      {
        entryType: 'BANK_CLEARING',
        ledgerAccount: 'BANK',
        accountName: 'Bank / Gateway Refund Outflow',
        direction: 'CREDIT',
        amountPaise: refundPaise,
        partyType: 'CUSTOMER',
        partyId: order.customer ? order.customer.toString() : 'UNKNOWN',
        description: `Refund payout issued for order ${orderNumber}`
      }
    ];

    if (vendorReversalPaise > 0) {
      entries.push({
        entryType: 'VENDOR_PAYABLE',
        ledgerAccount: 'VENDOR',
        accountName: 'Vendor Payable Liability Reversal',
        direction: 'DEBIT',
        amountPaise: vendorReversalPaise,
        partyType: 'VENDOR',
        partyId: (vendor?._id || vendor || 'UNKNOWN').toString(),
        description: `Reversal of vendor payable liability on refund: ${orderNumber}`
      });
    }

    if (commReversalPaise > 0) {
      entries.push({
        entryType: 'COMMISSION_REVENUE',
        ledgerAccount: 'COMMISSION',
        accountName: 'Platform Commission Refund Reversal',
        direction: 'DEBIT',
        amountPaise: commReversalPaise,
        partyType: 'PLATFORM',
        partyId: 'PLATFORM_MAIN',
        description: `Reversal of platform commission on refund: ${orderNumber}`
      });
    }

    if (customerOverheadRefundPaise > 0) {
      entries.push({
        entryType: 'REFUND',
        ledgerAccount: 'CUSTOMER_REFUND',
        accountName: 'Customer Refund Expenses / Delivery & Tax Reversal',
        direction: 'DEBIT',
        amountPaise: customerOverheadRefundPaise,
        partyType: 'CUSTOMER',
        partyId: order.customer ? order.customer.toString() : 'UNKNOWN',
        description: `Customer refund liability settled for ${orderNumber}`
      });
    }

    const journalRes = await this.postBalancedJournal({
      entries,
      referenceType: 'REFUND',
      referenceId: refund.refundId || orderNumber,
      description: `Refund settlement journal for ${orderNumber}`,
      adminUser
    });

    await platformFeeService.adjustFeeOnRefund({
      order,
      refund,
      journalId: journalRes?.journalId || '',
      adminUser
    }).catch((err) => console.warn('PlatformFee refund adjust note:', err.message));

    return journalRes;
  }

  /**
   * Simulate commission calculation for preview
   */
  simulateCalculation({ foodSubtotalRupees, commissionPercent, platformFeeRupees = 10, deliveryFeeRupees = 50, gstPercent = 5 }) {
    const foodPaise = Math.round(Number(foodSubtotalRupees || 0) * 100);
    const commPct = Math.max(0, Math.min(100, Number(commissionPercent ?? 20)));
    const commPaise = Math.round((foodPaise * commPct) / 100);
    const vendorPaise = foodPaise - commPaise;
    const techPaise = Math.round(Number(platformFeeRupees || 0) * 100);
    const delPaise = Math.round(Number(deliveryFeeRupees || 0) * 100);
    const gstPaise = Math.round(((commPaise + techPaise) * Number(gstPercent || 0)) / 100);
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
