import { financeService } from '../services/financeService.js';
import { platformFeeService } from '../services/platformFeeService.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

function getIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
}

export async function getFinanceDashboardController(req, res, next) {
  try {
    const data = await financeService.getFinanceDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getPaymentsDirectoryController(req, res, next) {
  try {
    const data = await financeService.getPaymentsDirectory(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getExtendedCommissionController(req, res, next) {
  try {
    const data = await financeService.getExtendedCommissionData();
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function upsertCategoryCommissionRuleController(req, res, next) {
  try {
    const rules = await financeService.upsertCategoryCommissionRule({
      ...req.body,
      adminUser: req.user
    });
    return sendSuccess(res, rules, 'Category commission rule saved.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function deleteCategoryCommissionRuleController(req, res, next) {
  try {
    const rules = await financeService.deleteCategoryCommissionRule({
      categoryId: req.params.categoryId,
      adminUser: req.user
    });
    return sendSuccess(res, rules, 'Category commission rule removed.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function getPlatformFeeDashboardController(req, res, next) {
  try {
    const data = await platformFeeService.getAdminDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function updatePlatformFeeConfigController(req, res, next) {
  try {
    const config = await platformFeeService.saveGlobalConfig({
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, config, 'Platform fee configuration updated.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function upsertVendorPlatformFeeController(req, res, next) {
  try {
    const doc = await platformFeeService.createVendorOverride({
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, doc, 'Vendor platform fee override saved.', 201);
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function editVendorPlatformFeeController(req, res, next) {
  try {
    const doc = await platformFeeService.updateVendorOverride({
      overrideId: req.params.overrideId,
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, doc, 'Vendor platform fee override updated.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function toggleVendorPlatformFeeController(req, res, next) {
  try {
    const doc = await platformFeeService.toggleVendorOverride({
      overrideId: req.params.overrideId,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, doc, `Override ${doc.isActive ? 'activated' : 'deactivated'}.`);
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function deleteVendorPlatformFeeController(req, res, next) {
  try {
    await platformFeeService.deleteVendorOverride({
      overrideId: req.params.overrideId,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, { deleted: true }, 'Vendor platform fee override deleted.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function getDeliveryChargesDashboardController(req, res, next) {
  try {
    const data = await financeService.getDeliveryChargesDashboard();
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function updateDeliveryChargeConfigController(req, res, next) {
  try {
    const config = await financeService.updateDeliveryChargeConfig({
      ...req.body,
      adminUser: req.user
    });
    return sendSuccess(res, config, 'Delivery charge rules updated.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function getRefundsDashboardController(req, res, next) {
  try {
    const data = await financeService.getRefundsDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function createRefundRequestController(req, res, next) {
  try {
    const refund = await financeService.createRefundRequest({
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, refund, 'Refund request created.', 201);
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function approveRefundController(req, res, next) {
  try {
    const result = await financeService.approveAndProcessRefund({
      refundId: req.params.id,
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, result, 'Refund approved & processed in ledger.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function rejectRefundController(req, res, next) {
  try {
    const result = await financeService.rejectRefundRequest({
      refundId: req.params.id,
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, result, 'Refund request rejected.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function getGstTaxDashboardController(req, res, next) {
  try {
    const data = await financeService.getGstTaxDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function updateGstTaxConfigController(req, res, next) {
  try {
    const cfg = await financeService.updateGstTaxConfig({
      ...req.body,
      adminUser: req.user
    });
    return sendSuccess(res, cfg, 'GST & Tax configuration updated.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function getReconciliationDashboardController(req, res, next) {
  try {
    const data = await financeService.getReconciliationDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function resolveReconciliationController(req, res, next) {
  try {
    const rec = await financeService.resolveReconciliationItem({
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, rec, 'Reconciliation decision recorded & audited.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}

export async function getLedgersDashboardController(req, res, next) {
  try {
    const data = await financeService.getLedgersDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function reverseLedgerJournalController(req, res, next) {
  try {
    const result = await financeService.reverseLedgerJournal({
      journalId: req.params.journalId,
      ...req.body,
      adminUser: req.user,
      ipAddress: getIp(req)
    });
    return sendSuccess(res, result, 'Controlled journal reversal posted.');
  } catch (err) {
    return sendError(res, err.message, err.statusCode || 400);
  }
}
