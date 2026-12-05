import { sendSuccess, sendError } from '../utils/responseHandler.js';
import {
  getOverviewAnalytics,
  getVendorRegistrationAnalytics,
  getVendorSalesAnalytics,
  getVendorPerformanceReport,
  getPeriodAggregatedReports,
  getFullExportDataset,
  getVendorPerformanceBIDashboard,
  getVendorPerformanceProfile
} from '../services/adminAnalyticsService.js';

/**
 * GET /api/admin/analytics/overview
 * Real-time business intelligence summary & charts with dynamic date filter
 */
export async function getDashboardOverview(req, res, next) {
  try {
    const { range = 'last30days', startDate, endDate, vendorId } = req.query;
    const data = await getOverviewAnalytics({
      range,
      customStart: startDate,
      customEnd: endDate,
      vendorId
    });
    return sendSuccess(res, data, 'Overview analytics retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/vendor-registrations
 * Vendor registration KPIs, trend graphs, and Excel-style tabular records
 */
export async function getVendorRegistrationReport(req, res, next) {
  try {
    const {
      range = 'last30days',
      startDate,
      endDate,
      search = '',
      status = 'ALL',
      city = 'ALL',
      page = 1,
      limit = 20,
      sortField = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const data = await getVendorRegistrationAnalytics({
      range,
      customStart: startDate,
      customEnd: endDate,
      search,
      status,
      city,
      page,
      limit,
      sortField,
      sortOrder
    });

    return sendSuccess(res, data, 'Vendor registration analytics retrieved.');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/vendor-sales
 * Vendor sales KPIs, comparisons, and Excel-style order sales records
 */
export async function getVendorSalesReport(req, res, next) {
  try {
    const {
      range = 'last30days',
      startDate,
      endDate,
      vendorId,
      search = '',
      orderStatus = 'ALL',
      paymentStatus = 'ALL',
      city = 'ALL',
      page = 1,
      limit = 20,
      sortField = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const data = await getVendorSalesAnalytics({
      range,
      customStart: startDate,
      customEnd: endDate,
      vendorId,
      search,
      orderStatus,
      paymentStatus,
      city,
      page,
      limit,
      sortField,
      sortOrder
    });

    return sendSuccess(res, data, 'Vendor sales analytics retrieved.');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/vendor-performance
 * Combined Vendor Registration vs Sales Performance
 */
export async function getVendorPerformance(req, res, next) {
  try {
    const { range = 'last30days', startDate, endDate } = req.query;
    const data = await getVendorPerformanceReport({
      range,
      customStart: startDate,
      customEnd: endDate
    });
    return sendSuccess(res, data, 'Vendor performance report retrieved.');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/period-reports
 * Daily, Weekly, Monthly, Yearly aggregated financial and order records
 */
export async function getPeriodReports(req, res, next) {
  try {
    const { period = 'daily', limit = 30 } = req.query;
    const data = await getPeriodAggregatedReports({ period, limit });
    return sendSuccess(res, data, `${period} report data retrieved.`);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/export
 * Complete dataset for all 8 workbook worksheets
 */
export async function getFullExport(req, res, next) {
  try {
    const { range = 'last30days', startDate, endDate, vendorId } = req.query;
    const data = await getFullExportDataset({
      range,
      customStart: startDate,
      customEnd: endDate,
      vendorId
    });
    return sendSuccess(res, data, 'Export dataset compiled successfully.');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/vendor-performance-bi
 * Complete 3D Vendor Sales Performance & Business Intelligence Dashboard
 */
export async function getVendorPerformanceBI(req, res, next) {
  try {
    const {
      range = 'last30days',
      startDate,
      endDate,
      vendorId = 'ALL',
      city = 'ALL',
      serviceCity = 'ALL',
      status = 'ALL',
      performance = 'ALL',
      search = '',
      sortBy = 'grossFoodSalesPaise',
      sortOrder = 'desc',
      rankingCriteria = 'revenue',
      page = 1,
      limit = 20
    } = req.query;

    const data = await getVendorPerformanceBIDashboard({
      range,
      customStart: startDate,
      customEnd: endDate,
      vendorId,
      city,
      serviceCity,
      status,
      performance,
      search,
      sortBy,
      sortOrder,
      rankingCriteria,
      page,
      limit
    });
    return sendSuccess(res, data, 'Vendor performance BI analytics retrieved.');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/analytics/vendor-performance/:vendorId
 * Individual Vendor Performance Profile & 3D Analytics
 */
export async function getVendorPerformanceProfileById(req, res, next) {
  try {
    const { vendorId } = req.params;
    const { range = 'last30days', startDate, endDate } = req.query;
    const data = await getVendorPerformanceProfile({
      vendorId,
      range,
      customStart: startDate,
      customEnd: endDate
    });
    return sendSuccess(res, data, 'Individual vendor performance profile retrieved.');
  } catch (err) {
    if (err.message === 'Invalid vendor ID') return sendError(res, err.message, 400);
    if (err.message === 'Vendor not found') return sendError(res, err.message, 404);
    next(err);
  }
}
