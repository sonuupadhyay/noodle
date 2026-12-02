import mongoose from 'mongoose';
import { PlatformFeeConfig } from '../models/PlatformFeeConfig.js';
import { VendorFeeOverride } from '../models/VendorFeeOverride.js';
import { PlatformFeeTransaction } from '../models/PlatformFeeTransaction.js';
import { PlatformFeeAuditLog } from '../models/PlatformFeeAuditLog.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { Order } from '../models/Order.js';
import { Vendor } from '../models/Vendor.js';
import { auditService } from './auditService.js';
import { broadcastEvent } from '../utils/socket.js';

function getIsoWeekLabel(dateObj) {
  const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export class PlatformFeeService {
  /**
   * Ensure at least one PlatformFeeConfig exists in DB by migrating legacy SystemSetting once.
   */
  async ensureInitialized() {
    let activeConfig = await PlatformFeeConfig.findOne({ isActive: true }).sort({ version: -1 });
    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' }).lean();

    if (!activeConfig) {
      const legacyCfg = settings?.financial?.platformFeeConfig || {};
      const fixedPaise = legacyCfg.fixedPaise !== undefined
        ? Math.max(0, Math.round(legacyCfg.fixedPaise))
        : Math.max(0, Math.round(settings?.financial?.platformFeePaise || 0));

      activeConfig = await PlatformFeeConfig.create({
        version: 1,
        mode: legacyCfg.mode || 'FIXED',
        fixedPaise,
        percentRate: Number(legacyCfg.percentRate || 0),
        effectiveDate: legacyCfg.effectiveFrom ? new Date(legacyCfg.effectiveFrom) : (settings?.financial?.effectiveDate || new Date()),
        effectiveUntil: legacyCfg.effectiveUntil ? new Date(legacyCfg.effectiveUntil) : undefined,
        minOrderPaiseForFee: Math.max(0, Math.round(legacyCfg.minOrderPaiseForFee || 0)),
        waiveAboveOrderPaise: Math.max(0, Math.round(legacyCfg.waiveAboveOrderPaise || 0)),
        gstApplicable: Boolean(legacyCfg.gstApplicable),
        gstPercent: Number(legacyCfg.gstPercent || 0),
        isActive: true,
        auditReason: 'Initial baseline migrated from system financial settings',
        updatedByName: 'System Bootstrap'
      });

      // Migrate any legacy vendorSpecificFees
      if (Array.isArray(legacyCfg.vendorSpecificFees)) {
        for (const vf of legacyCfg.vendorSpecificFees) {
          if (!vf.vendor) continue;
          await VendorFeeOverride.findOneAndUpdate(
            { vendor: vf.vendor },
            {
              $setOnInsert: {
                vendor: vf.vendor,
                vendorName: vf.vendorName || 'Kitchen Vendor',
                mode: vf.mode || 'FIXED',
                fixedPaise: Math.max(0, Math.round(vf.fixedPaise || 0)),
                percentRate: Number(vf.percentRate || 0),
                effectiveDate: vf.effectiveFrom ? new Date(vf.effectiveFrom) : new Date(),
                effectiveUntil: vf.effectiveUntil ? new Date(vf.effectiveUntil) : undefined,
                isActive: vf.enabled !== false,
                reason: vf.reason || 'Migrated vendor platform fee override'
              }
            },
            { upsert: true }
          ).catch(() => {});
        }
      }
    }

    // Backfill historical PAID orders into PlatformFeeTransaction idempotently if any lack a transaction row
    const existingCount = await PlatformFeeTransaction.countDocuments();
    if (existingCount === 0) {
      const paidOrders = await Order.find({ paymentStatus: 'PAID' }).lean();
      for (const ord of paidOrders) {
        const feeP = Math.max(0, Math.round(ord.pricing?.platformFeePaise || 0));
        const gstP = Math.max(0, Math.round(ord.pricing?.feeGstPaise || 0));
        await PlatformFeeTransaction.findOneAndUpdate(
          { order: ord._id },
          {
            $setOnInsert: {
              transactionId: `PFEE-${ord.orderNumber}`,
              order: ord._id,
              orderNumber: ord.orderNumber,
              vendor: ord.vendor,
              customer: ord.customer,
              configVersion: ord.pricing?.platformFeeSnapshot?.configVersion || 1,
              appliedSource: ord.pricing?.platformFeeSnapshot?.appliedSource || 'LEGACY',
              appliedMode: ord.pricing?.platformFeeSnapshot?.appliedMode || 'FIXED',
              feePercent: ord.pricing?.platformFeeSnapshot?.feePercent || 0,
              fixedPaise: ord.pricing?.platformFeeSnapshot?.fixedPaise ?? feeP,
              originalOrderValuePaise: ord.pricing?.foodSubtotalPaise || 0,
              platformFeePaise: feeP,
              gstPercent: ord.pricing?.platformFeeSnapshot?.gstPercent || 0,
              gstAmountPaise: gstP,
              finalFeePaise: feeP + gstP,
              refundAdjustedPaise: 0,
              netFeePaise: feeP + gstP,
              status: feeP === 0 ? 'WAIVED' : 'CAPTURED',
              calculatedAt: ord.createdAt
            }
          },
          { upsert: true }
        ).catch(() => {});
      }
    }

    return activeConfig;
  }

  /**
   * Resolve active global or vendor-specific rule applicable right now or at target date
   */
  async resolveActiveRuleForVendor(vendorId = null, targetDate = new Date()) {
    const activeConfig = await this.ensureInitialized();
    const target = new Date(targetDate);

    let vendorOverride = null;
    if (vendorId && mongoose.Types.ObjectId.isValid(vendorId)) {
      const candidate = await VendorFeeOverride.findOne({ vendor: vendorId, isActive: true }).lean();
      if (candidate) {
        const from = candidate.effectiveDate ? new Date(candidate.effectiveDate) : null;
        const until = candidate.effectiveUntil ? new Date(candidate.effectiveUntil) : null;
        if ((!from || target >= from) && (!until || target <= until)) {
          vendorOverride = candidate;
        }
      }
    }

    return {
      globalConfig: activeConfig.toObject ? activeConfig.toObject() : activeConfig,
      vendorOverride,
      effectiveRule: vendorOverride ? {
        source: 'VENDOR_OVERRIDE',
        configVersion: activeConfig.version,
        mode: vendorOverride.mode,
        fixedPaise: vendorOverride.fixedPaise,
        percentRate: vendorOverride.percentRate,
        minOrderPaiseForFee: activeConfig.minOrderPaiseForFee || 0,
        waiveAboveOrderPaise: activeConfig.waiveAboveOrderPaise || 0,
        gstApplicable: Boolean(activeConfig.gstApplicable),
        gstPercent: activeConfig.gstApplicable ? Number(activeConfig.gstPercent || 0) : 0,
        reason: vendorOverride.reason || `Custom rule for ${vendorOverride.vendorName}`
      } : {
        source: 'GLOBAL_CONFIG',
        configVersion: activeConfig.version,
        mode: activeConfig.mode,
        fixedPaise: activeConfig.fixedPaise,
        percentRate: activeConfig.percentRate,
        minOrderPaiseForFee: activeConfig.minOrderPaiseForFee || 0,
        waiveAboveOrderPaise: activeConfig.waiveAboveOrderPaise || 0,
        gstApplicable: Boolean(activeConfig.gstApplicable),
        gstPercent: activeConfig.gstApplicable ? Number(activeConfig.gstPercent || 0) : 0,
        reason: activeConfig.auditReason || 'Global platform fee configuration'
      }
    };
  }

  /**
   * Single Source of Truth Platform Fee Calculation Engine
   * Never trusts frontend amounts. Used by checkout preview & order pricing.
   */
  async calculatePlatformFee({ foodSubtotalPaise = 0, vendorId = null, orderDate = new Date() }) {
    const baseOrderValuePaise = Math.max(0, Math.round(Number(foodSubtotalPaise || 0)));
    const resolved = await this.resolveActiveRuleForVendor(vendorId, orderDate);
    const rule = resolved.effectiveRule;
    const gCfg = resolved.globalConfig;
    const target = new Date(orderDate);

    // Check effective dates on global config (if no vendor override matched)
    if (rule.source === 'GLOBAL_CONFIG') {
      const from = gCfg.effectiveDate ? new Date(gCfg.effectiveDate) : null;
      const until = gCfg.effectiveUntil ? new Date(gCfg.effectiveUntil) : null;
      if ((from && target < from) || (until && target > until)) {
        return {
          configVersion: gCfg.version || 1,
          appliedSource: 'WAIVED',
          appliedMode: gCfg.mode || 'FIXED',
          feePercent: 0,
          fixedPaise: 0,
          originalOrderValuePaise: baseOrderValuePaise,
          platformFeePaise: 0,
          gstApplicable: false,
          gstPercent: 0,
          gstAmountPaise: 0,
          finalFeePaise: 0,
          waivedReason: 'Outside configured effective date range',
          calculatedAt: new Date()
        };
      }
    }

    // Threshold / empty-cart check
    if (baseOrderValuePaise <= 0) {
      return {
        configVersion: rule.configVersion || 1,
        appliedSource: 'WAIVED',
        appliedMode: rule.mode || 'FIXED',
        feePercent: rule.percentRate || 0,
        fixedPaise: rule.fixedPaise || 0,
        originalOrderValuePaise: 0,
        platformFeePaise: 0,
        gstApplicable: Boolean(rule.gstApplicable),
        gstPercent: Number(rule.gstPercent || 0),
        gstAmountPaise: 0,
        finalFeePaise: 0,
        waivedReason: 'Zero order value',
        calculatedAt: new Date()
      };
    }

    if (rule.waiveAboveOrderPaise > 0 && baseOrderValuePaise >= rule.waiveAboveOrderPaise) {
      return {
        configVersion: rule.configVersion || 1,
        appliedSource: 'WAIVED',
        appliedMode: rule.mode || 'FIXED',
        feePercent: rule.percentRate || 0,
        fixedPaise: rule.fixedPaise || 0,
        originalOrderValuePaise: baseOrderValuePaise,
        platformFeePaise: 0,
        gstApplicable: Boolean(rule.gstApplicable),
        gstPercent: Number(rule.gstPercent || 0),
        gstAmountPaise: 0,
        finalFeePaise: 0,
        waivedReason: `Waived on orders ≥ ₹${(rule.waiveAboveOrderPaise / 100).toFixed(2)}`,
        calculatedAt: new Date()
      };
    }

    if (rule.minOrderPaiseForFee > 0 && baseOrderValuePaise < rule.minOrderPaiseForFee) {
      return {
        configVersion: rule.configVersion || 1,
        appliedSource: 'WAIVED',
        appliedMode: rule.mode || 'FIXED',
        feePercent: rule.percentRate || 0,
        fixedPaise: rule.fixedPaise || 0,
        originalOrderValuePaise: baseOrderValuePaise,
        platformFeePaise: 0,
        gstApplicable: Boolean(rule.gstApplicable),
        gstPercent: Number(rule.gstPercent || 0),
        gstAmountPaise: 0,
        finalFeePaise: 0,
        waivedReason: `Exempt below ₹${(rule.minOrderPaiseForFee / 100).toFixed(2)}`,
        calculatedAt: new Date()
      };
    }

    let rawFeePaise = 0;
    if (rule.mode === 'PERCENTAGE') {
      rawFeePaise = Math.round((baseOrderValuePaise * Number(rule.percentRate || 0)) / 100);
    } else if (rule.mode === 'HYBRID') {
      rawFeePaise = Math.max(0, Math.round(rule.fixedPaise || 0)) + Math.round((baseOrderValuePaise * Number(rule.percentRate || 0)) / 100);
    } else {
      rawFeePaise = Math.max(0, Math.round(rule.fixedPaise || 0));
    }

    const gstPct = rule.gstApplicable ? Math.max(0, Math.min(28, Number(rule.gstPercent || 0))) : 0;
    const gstAmountPaise = rawFeePaise > 0 && gstPct > 0
      ? Math.round((rawFeePaise * gstPct) / 100)
      : 0;

    return {
      configVersion: rule.configVersion || 1,
      appliedSource: rule.source,
      appliedMode: rule.mode || 'FIXED',
      feePercent: Number(rule.percentRate || 0),
      fixedPaise: Math.max(0, Math.round(rule.fixedPaise || 0)),
      originalOrderValuePaise: baseOrderValuePaise,
      platformFeePaise: rawFeePaise,
      gstApplicable: Boolean(rule.gstApplicable && gstPct > 0),
      gstPercent: gstPct,
      gstAmountPaise,
      finalFeePaise: rawFeePaise + gstAmountPaise,
      waivedReason: '',
      calculatedAt: new Date()
    };
  }

  /**
   * Save Global Platform Fee Rules (versioned, audited, mirrored to SystemSetting, real-time broadcast)
   */
  async saveGlobalConfig({
    mode = 'FIXED',
    fixedRupees = 0,
    percentRate = 0,
    effectiveDate,
    effectiveUntil,
    minOrderRupeesForFee = 0,
    waiveAboveOrderRupees = 0,
    gstApplicable = false,
    gstPercent = 0,
    auditReason = '',
    adminUser,
    ipAddress = ''
  }) {
    const cleanMode = String(mode || 'FIXED').toUpperCase();
    if (!['FIXED', 'PERCENTAGE', 'HYBRID'].includes(cleanMode)) {
      throw Object.assign(new Error('Invalid fee calculation mode. Must be FIXED, PERCENTAGE, or HYBRID.'), { statusCode: 400 });
    }
    const fixedNum = Number(fixedRupees ?? 0);
    const pctNum = Number(percentRate ?? 0);
    const gstNum = Number(gstPercent ?? 0);
    const waiveNum = Number(waiveAboveOrderRupees ?? 0);
    const minNum = Number(minOrderRupeesForFee ?? 0);

    if (!Number.isFinite(fixedNum) || fixedNum < 0) throw Object.assign(new Error('Fixed fee amount must be ≥ ₹0.'), { statusCode: 400 });
    if (!Number.isFinite(pctNum) || pctNum < 0 || pctNum > 100) throw Object.assign(new Error('Percentage rate must be between 0% and 100%.'), { statusCode: 400 });
    if (!Number.isFinite(gstNum) || gstNum < 0 || gstNum > 28) throw Object.assign(new Error('GST percentage must be between 0% and 28%.'), { statusCode: 400 });
    if (!Number.isFinite(waiveNum) || waiveNum < 0) throw Object.assign(new Error('Threshold waiver amount must be ≥ ₹0.'), { statusCode: 400 });

    const fixedPaise = Math.round(fixedNum * 100);
    const waiveAboveOrderPaise = Math.round(waiveNum * 100);
    const minOrderPaiseForFee = Math.round(minNum * 100);
    const previous = await this.ensureInitialized();
    const nextVersion = (previous.version || 1) + 1;

    await PlatformFeeConfig.updateMany({ isActive: true }, { $set: { isActive: false } });

    const newConfig = await PlatformFeeConfig.create({
      version: nextVersion,
      mode: cleanMode,
      fixedPaise,
      percentRate: pctNum,
      effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
      effectiveUntil: effectiveUntil ? new Date(effectiveUntil) : undefined,
      minOrderPaiseForFee,
      waiveAboveOrderPaise,
      gstApplicable: Boolean(gstApplicable),
      gstPercent: Boolean(gstApplicable) ? gstNum : 0,
      isActive: true,
      auditReason: String(auditReason || '').trim() || `Global platform fee rules v${nextVersion}`,
      updatedBy: adminUser?._id,
      updatedByName: adminUser?.name || 'Super Admin'
    });

    // Mirror into SystemSetting.financial seamlessly for full backward compatibility
    let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    if (!settings) settings = new SystemSetting({ key: 'GLOBAL_SETTINGS' });
    const prevLegacy = settings.financial?.platformFeeConfig || {};
    const feeHistory = Array.isArray(prevLegacy.feeHistory) ? [...prevLegacy.feeHistory] : [];
    feeHistory.unshift({
      mode: cleanMode,
      fixedPaise,
      percentRate: pctNum,
      gstApplicable: Boolean(gstApplicable),
      gstPercent: Boolean(gstApplicable) ? gstNum : 0,
      effectiveFrom: newConfig.effectiveDate,
      reason: newConfig.auditReason,
      adminName: newConfig.updatedByName,
      createdAt: new Date()
    });
    settings.financial.platformFeePaise = fixedPaise;
    settings.financial.platformFeeConfig = {
      ...prevLegacy,
      mode: cleanMode,
      fixedPaise,
      percentRate: pctNum,
      gstApplicable: Boolean(gstApplicable),
      gstPercent: Boolean(gstApplicable) ? gstNum : 0,
      effectiveFrom: newConfig.effectiveDate,
      effectiveUntil: newConfig.effectiveUntil,
      minOrderPaiseForFee,
      waiveAboveOrderPaise,
      feeHistory: feeHistory.slice(0, 50)
    };
    settings.markModified('financial.platformFeeConfig');
    await settings.save();

    await PlatformFeeAuditLog.create({
      action: 'CONFIG_UPDATED',
      entityType: 'PlatformFeeConfig',
      entityId: String(newConfig._id),
      adminId: adminUser?._id,
      adminName: newConfig.updatedByName,
      previousValue: {
        version: previous.version,
        mode: previous.mode,
        fixedPaise: previous.fixedPaise,
        percentRate: previous.percentRate,
        waiveAboveOrderPaise: previous.waiveAboveOrderPaise,
        gstApplicable: previous.gstApplicable,
        gstPercent: previous.gstPercent
      },
      newValue: {
        version: newConfig.version,
        mode: newConfig.mode,
        fixedPaise: newConfig.fixedPaise,
        percentRate: newConfig.percentRate,
        waiveAboveOrderPaise: newConfig.waiveAboveOrderPaise,
        gstApplicable: newConfig.gstApplicable,
        gstPercent: newConfig.gstPercent
      },
      reason: newConfig.auditReason,
      ipAddress
    });

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: newConfig.updatedByName,
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'UPDATE_PLATFORM_FEE_CONFIG',
      entity: 'PlatformFeeConfig',
      entityId: newConfig._id,
      previousValue: { version: previous.version, fixedPaise: previous.fixedPaise, percentRate: previous.percentRate },
      newValue: { version: newConfig.version, mode: cleanMode, fixedPaise, percentRate: pctNum, gstApplicable: Boolean(gstApplicable), gstPercent: gstNum },
      ipAddress
    });

    const eventPayload = {
      version: newConfig.version,
      mode: cleanMode,
      fixedPaise,
      percentRate: pctNum,
      gstApplicable: Boolean(gstApplicable),
      gstPercent: Boolean(gstApplicable) ? gstNum : 0,
      waiveAboveOrderPaise,
      updatedAt: new Date().toISOString()
    };
    broadcastEvent('platformFee:updated', eventPayload);
    broadcastEvent('finance:updated', { trigger: 'platform_fee_updated', ...eventPayload });

    return newConfig;
  }

  /**
   * Create Vendor-Specific Fee Override (Duplicate-Protected)
   */
  async createVendorOverride({ vendorId, mode = 'FIXED', fixedRupees = 0, percentRate = 0, effectiveDate, effectiveUntil, reason = '', adminUser, ipAddress = '' }) {
    if (!vendorId || !mongoose.Types.ObjectId.isValid(vendorId)) {
      throw Object.assign(new Error('Valid vendor selection is required.'), { statusCode: 400 });
    }
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) throw Object.assign(new Error('Vendor not found.'), { statusCode: 404 });

    const existing = await VendorFeeOverride.findOne({ vendor: vendorId });
    if (existing) {
      throw Object.assign(new Error(`Duplicate vendor override blocked: ${vendor.kitchenName} already has a configured override. Edit or toggle the existing override instead.`), { statusCode: 409 });
    }

    const cleanMode = String(mode || 'FIXED').toUpperCase();
    const fixedNum = Number(fixedRupees ?? 0);
    const pctNum = Number(percentRate ?? 0);
    if (!['FIXED', 'PERCENTAGE', 'HYBRID'].includes(cleanMode)) throw Object.assign(new Error('Invalid override fee mode.'), { statusCode: 400 });
    if (!Number.isFinite(fixedNum) || fixedNum < 0) throw Object.assign(new Error('Override fixed fee must be ≥ ₹0.'), { statusCode: 400 });
    if (!Number.isFinite(pctNum) || pctNum < 0 || pctNum > 100) throw Object.assign(new Error('Override percentage must be 0%–100%.'), { statusCode: 400 });

    const doc = await VendorFeeOverride.create({
      vendor: vendor._id,
      vendorName: vendor.kitchenName,
      mode: cleanMode,
      fixedPaise: Math.round(fixedNum * 100),
      percentRate: pctNum,
      effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
      effectiveUntil: effectiveUntil ? new Date(effectiveUntil) : undefined,
      isActive: true,
      reason: String(reason || '').trim() || `Vendor override for ${vendor.kitchenName}`,
      updatedBy: adminUser?._id,
      updatedByName: adminUser?.name || 'Super Admin'
    });

    await PlatformFeeAuditLog.create({
      action: 'OVERRIDE_CREATED',
      entityType: 'VendorFeeOverride',
      entityId: String(doc._id),
      adminId: adminUser?._id,
      adminName: doc.updatedByName,
      newValue: doc.toObject(),
      reason: doc.reason,
      ipAddress
    });

    broadcastEvent('platformFee:overrideUpdated', { action: 'CREATED', vendorId: String(vendor._id), override: doc });
    broadcastEvent('finance:updated', { trigger: 'platform_fee_override_updated', vendorId: String(vendor._id) });
    return doc;
  }

  /**
   * Update Existing Vendor Override
   */
  async updateVendorOverride({ overrideId, mode = 'FIXED', fixedRupees = 0, percentRate = 0, effectiveDate, effectiveUntil, isActive = true, reason = '', adminUser, ipAddress = '' }) {
    const doc = await VendorFeeOverride.findById(overrideId);
    if (!doc) throw Object.assign(new Error('Vendor fee override not found.'), { statusCode: 404 });

    const prev = doc.toObject();
    const cleanMode = String(mode || doc.mode).toUpperCase();
    const fixedNum = Number(fixedRupees ?? 0);
    const pctNum = Number(percentRate ?? 0);
    if (!Number.isFinite(fixedNum) || fixedNum < 0) throw Object.assign(new Error('Override fixed fee must be ≥ ₹0.'), { statusCode: 400 });
    if (!Number.isFinite(pctNum) || pctNum < 0 || pctNum > 100) throw Object.assign(new Error('Override percentage must be 0%–100%.'), { statusCode: 400 });

    doc.mode = cleanMode;
    doc.fixedPaise = Math.round(fixedNum * 100);
    doc.percentRate = pctNum;
    doc.effectiveDate = effectiveDate ? new Date(effectiveDate) : doc.effectiveDate;
    doc.effectiveUntil = effectiveUntil ? new Date(effectiveUntil) : undefined;
    doc.isActive = Boolean(isActive);
    doc.reason = String(reason || doc.reason || '').trim();
    doc.updatedBy = adminUser?._id;
    doc.updatedByName = adminUser?.name || 'Super Admin';
    await doc.save();

    await PlatformFeeAuditLog.create({
      action: 'OVERRIDE_UPDATED',
      entityType: 'VendorFeeOverride',
      entityId: String(doc._id),
      adminId: adminUser?._id,
      adminName: doc.updatedByName,
      previousValue: prev,
      newValue: doc.toObject(),
      reason: doc.reason,
      ipAddress
    });

    broadcastEvent('platformFee:overrideUpdated', { action: 'UPDATED', vendorId: String(doc.vendor), override: doc });
    broadcastEvent('finance:updated', { trigger: 'platform_fee_override_updated', vendorId: String(doc.vendor) });
    return doc;
  }

  /**
   * Toggle Activate / Deactivate Vendor Override
   */
  async toggleVendorOverride({ overrideId, adminUser, ipAddress = '' }) {
    const doc = await VendorFeeOverride.findById(overrideId);
    if (!doc) throw Object.assign(new Error('Vendor fee override not found.'), { statusCode: 404 });

    const prevActive = doc.isActive;
    doc.isActive = !prevActive;
    doc.updatedBy = adminUser?._id;
    doc.updatedByName = adminUser?.name || 'Super Admin';
    await doc.save();

    await PlatformFeeAuditLog.create({
      action: 'OVERRIDE_TOGGLED',
      entityType: 'VendorFeeOverride',
      entityId: String(doc._id),
      adminId: adminUser?._id,
      adminName: doc.updatedByName,
      previousValue: { vendorName: doc.vendorName, isActive: prevActive },
      newValue: { vendorName: doc.vendorName, isActive: doc.isActive },
      reason: `Toggled override status to ${doc.isActive ? 'ACTIVE' : 'INACTIVE'}`,
      ipAddress
    });

    broadcastEvent('platformFee:overrideUpdated', { action: 'TOGGLED', vendorId: String(doc.vendor), isActive: doc.isActive });
    broadcastEvent('finance:updated', { trigger: 'platform_fee_override_updated', vendorId: String(doc.vendor) });
    return doc;
  }

  /**
   * Delete Vendor Override
   */
  async deleteVendorOverride({ overrideId, adminUser, ipAddress = '' }) {
    const doc = await VendorFeeOverride.findById(overrideId);
    if (!doc) throw Object.assign(new Error('Vendor fee override not found.'), { statusCode: 404 });

    const snapshot = doc.toObject();
    await VendorFeeOverride.deleteOne({ _id: doc._id });

    await PlatformFeeAuditLog.create({
      action: 'OVERRIDE_DELETED',
      entityType: 'VendorFeeOverride',
      entityId: String(overrideId),
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      previousValue: snapshot,
      reason: `Deleted vendor override for ${snapshot.vendorName}`,
      ipAddress
    });

    broadcastEvent('platformFee:overrideUpdated', { action: 'DELETED', vendorId: String(snapshot.vendor) });
    broadcastEvent('finance:updated', { trigger: 'platform_fee_override_updated', vendorId: String(snapshot.vendor) });
    return snapshot;
  }

  /**
   * Idempotently persist immutable PlatformFeeTransaction snapshot for an order
   */
  async recordOrderFeeTransaction({ order, journalId = '' }) {
    if (!order?._id) return null;
    const existing = await PlatformFeeTransaction.findOne({ order: order._id });
    if (existing) return existing;

    const snap = order.pricing?.platformFeeSnapshot || {};
    const feePaise = Math.max(0, Math.round(snap.platformFeePaise ?? order.pricing?.platformFeePaise ?? 0));
    const gstPaise = Math.max(0, Math.round(snap.gstAmountPaise ?? order.pricing?.feeGstPaise ?? 0));
    const finalFeePaise = feePaise + gstPaise;

    const doc = await PlatformFeeTransaction.create({
      transactionId: `PFEE-${order.orderNumber}`,
      order: order._id,
      orderNumber: order.orderNumber,
      vendor: order.vendor?._id || order.vendor,
      customer: order.customer?._id || order.customer,
      configVersion: snap.configVersion || 1,
      appliedSource: snap.appliedSource || 'GLOBAL_CONFIG',
      appliedMode: snap.appliedMode || 'FIXED',
      feePercent: snap.feePercent || 0,
      fixedPaise: snap.fixedPaise ?? feePaise,
      originalOrderValuePaise: snap.originalOrderValuePaise ?? order.pricing?.foodSubtotalPaise ?? 0,
      platformFeePaise: feePaise,
      gstPercent: snap.gstPercent || 0,
      gstAmountPaise: gstPaise,
      finalFeePaise,
      refundAdjustedPaise: 0,
      refundGstAdjustedPaise: 0,
      netFeePaise: finalFeePaise,
      waivedReason: snap.waivedReason || '',
      status: finalFeePaise === 0 ? 'WAIVED' : 'CAPTURED',
      journalId,
      calculatedAt: snap.calculatedAt || order.createdAt || new Date()
    });

    await PlatformFeeAuditLog.create({
      action: 'TRANSACTION_CREATED',
      entityType: 'PlatformFeeTransaction',
      entityId: doc.transactionId,
      newValue: {
        orderNumber: order.orderNumber,
        platformFeePaise: feePaise,
        gstAmountPaise: gstPaise,
        finalFeePaise,
        appliedSource: doc.appliedSource
      },
      reason: `Recorded immutable platform fee snapshot for Order #${order.orderNumber}`
    }).catch(() => {});

    broadcastEvent('platformFee:transactionCreated', {
      transactionId: doc.transactionId,
      orderNumber: order.orderNumber,
      vendorId: String(doc.vendor),
      platformFeePaise: feePaise,
      gstAmountPaise: gstPaise,
      finalFeePaise
    });

    return doc;
  }

  /**
   * Adjust PlatformFeeTransaction proportionally upon refund without mutating original snapshot
   */
  async adjustFeeOnRefund({ order, refund, journalId = '', adminUser = null, ipAddress = '' }) {
    if (!order?._id) return null;
    const tx = await PlatformFeeTransaction.findOne({ order: order._id });
    if (!tx) return null;

    const totalPayable = order.pricing?.totalPayablePaise || refund.amountPaise || 0;
    const refundPaise = Math.max(0, Math.round(refund.amountPaise || 0));
    const ratio = totalPayable > 0 ? Math.min(1, refundPaise / totalPayable) : 1;

    const addFeeAdj = Math.round((tx.platformFeePaise || 0) * ratio);
    const addGstAdj = Math.round((tx.gstAmountPaise || 0) * ratio);

    const prev = {
      refundAdjustedPaise: tx.refundAdjustedPaise,
      netFeePaise: tx.netFeePaise,
      status: tx.status
    };

    tx.refundAdjustedPaise = Math.min(tx.platformFeePaise, (tx.refundAdjustedPaise || 0) + addFeeAdj);
    tx.refundGstAdjustedPaise = Math.min(tx.gstAmountPaise, (tx.refundGstAdjustedPaise || 0) + addGstAdj);
    const totalReversed = tx.refundAdjustedPaise + tx.refundGstAdjustedPaise;
    tx.netFeePaise = Math.max(0, tx.finalFeePaise - totalReversed);
    tx.status = tx.finalFeePaise === 0
      ? 'WAIVED'
      : tx.netFeePaise === 0
        ? 'REFUNDED'
        : totalReversed > 0
          ? 'PARTIALLY_REFUNDED'
          : 'CAPTURED';
    await tx.save();

    await PlatformFeeAuditLog.create({
      action: 'REFUND_ADJUSTED',
      entityType: 'PlatformFeeTransaction',
      entityId: tx.transactionId,
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'SYSTEM',
      previousValue: prev,
      newValue: {
        refundAdjustedPaise: tx.refundAdjustedPaise,
        refundGstAdjustedPaise: tx.refundGstAdjustedPaise,
        netFeePaise: tx.netFeePaise,
        status: tx.status,
        journalId
      },
      reason: `Refund adjustment for Order #${order.orderNumber} (${refund.refundId || 'REFUND'})`,
      ipAddress
    }).catch(() => {});

    broadcastEvent('platformFee:refundAdjusted', {
      transactionId: tx.transactionId,
      orderNumber: order.orderNumber,
      vendorId: String(tx.vendor),
      refundAdjustedPaise: tx.refundAdjustedPaise,
      netFeePaise: tx.netFeePaise,
      status: tx.status
    });

    return tx;
  }

  /**
   * Comprehensive Admin Dashboard for Module 42
   */
  async getAdminDashboard({ search = '', mode = 'ALL', status = 'ALL', source = 'ALL', startDate = '', endDate = '' } = {}) {
    const activeConfig = await this.ensureInitialized();

    const [
      configHistory,
      vendorOverrides,
      allTransactions,
      auditLogs,
      vendors
    ] = await Promise.all([
      PlatformFeeConfig.find().sort({ version: -1 }).limit(50).lean(),
      VendorFeeOverride.find().sort({ createdAt: -1 }).lean(),
      PlatformFeeTransaction.find()
        .populate('vendor', 'kitchenName ownerName status')
        .populate('customer', 'name phone')
        .populate('order', 'orderNumber orderStatus paymentStatus deliveryStationCode')
        .sort({ calculatedAt: -1 })
        .lean(),
      PlatformFeeAuditLog.find().sort({ createdAt: -1 }).limit(100).lean(),
      Vendor.find().select('kitchenName ownerName status').sort({ kitchenName: 1 }).lean()
    ]);

    const q = String(search || '').trim().toLowerCase();
    const startObj = startDate ? new Date(startDate) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = endDate ? new Date(endDate) : null;
    if (endObj) endObj.setHours(23, 59, 59, 999);

    const filteredTransactions = allTransactions.filter((t) => {
      if (mode && mode !== 'ALL' && t.appliedMode !== mode) return false;
      if (status && status !== 'ALL' && t.status !== status) return false;
      if (source && source !== 'ALL' && t.appliedSource !== source) return false;
      if (startObj && endObj) {
        const dt = new Date(t.calculatedAt || t.createdAt);
        if (dt < startObj || dt > endObj) return false;
      }
      if (q) {
        return (
          String(t.transactionId || '').toLowerCase().includes(q) ||
          String(t.orderNumber || '').toLowerCase().includes(q) ||
          String(t.vendor?.kitchenName || '').toLowerCase().includes(q) ||
          String(t.customer?.name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    // Global & filtered metrics (strictly integer paise -> rupees)
    const collectedTotalPaise = filteredTransactions.reduce((s, t) => s + (t.platformFeePaise || 0), 0);
    const gstTotalPaise = filteredTransactions.reduce((s, t) => s + (t.gstAmountPaise || 0), 0);
    const finalTotalPaise = filteredTransactions.reduce((s, t) => s + (t.finalFeePaise || 0), 0);
    const refundAdjustedTotalPaise = filteredTransactions.reduce((s, t) => s + (t.refundAdjustedPaise || 0) + (t.refundGstAdjustedPaise || 0), 0);
    const netTotalPaise = filteredTransactions.reduce((s, t) => s + (t.netFeePaise ?? t.finalFeePaise ?? 0), 0);
    const waivedCount = filteredTransactions.filter((t) => t.status === 'WAIVED').length;

    // Daily, Weekly, Monthly analytics derived from genuine PlatformFeeTransaction rows
    const dailyMap = new Map();
    const weeklyMap = new Map();
    const monthlyMap = new Map();
    for (const tx of allTransactions) {
      const dt = new Date(tx.calculatedAt || tx.createdAt);
      const dKey = dt.toISOString().slice(0, 10);
      const wKey = getIsoWeekLabel(dt);
      const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;

      const add = (map, k) => {
        if (!map.has(k)) map.set(k, { name: k, feeRupees: 0, gstRupees: 0, count: 0 });
        const b = map.get(k);
        b.feeRupees = Number((b.feeRupees + (tx.platformFeePaise || 0) / 100).toFixed(2));
        b.gstRupees = Number((b.gstRupees + (tx.gstAmountPaise || 0) / 100).toFixed(2));
        b.count += 1;
      };
      add(dailyMap, dKey);
      add(weeklyMap, wKey);
      add(monthlyMap, mKey);
    }

    return {
      config: activeConfig.toObject ? activeConfig.toObject() : activeConfig,
      configHistory,
      vendorOverrides,
      overrideHistory: auditLogs.filter((l) => l.entityType === 'VendorFeeOverride'),
      auditLogs,
      vendors,
      transactions: filteredTransactions,
      summary: {
        collectedTotalPaise,
        gstTotalPaise,
        finalTotalPaise,
        refundAdjustedTotalPaise,
        netTotalPaise,
        waivedCount,
        ordersCount: filteredTransactions.length
      },
      analytics: {
        daily: Array.from(dailyMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
        weekly: Array.from(weeklyMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
        monthly: Array.from(monthlyMap.values()).sort((a, b) => a.name.localeCompare(b.name))
      }
    };
  }
}

export const platformFeeService = new PlatformFeeService();
