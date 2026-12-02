import express from 'express';
import {
  getAdminReviews,
  moderateReview
} from '../controllers/reviewController.js';
import {
  getDashboardStats,
  getCustomers,
  getCustomerDetail,
  toggleBlockCustomer,
  updateCustomerProfilePhoto,
  getVendors,
  getVendorDocuments,
  updateVendorStatus,
  getDeliveryPartners,
  updateDeliveryPartnerStatus,
  getTrainsMaster,
  createTrainMaster,
  getStationsMaster,
  createStationMaster,
  getAllOrders,
  getOrderCountsAdmin,
  updateOrderStatusAdmin,
  reassignVendorAdmin,
  escalateOrderAdmin,
  getVendorOrdersAdmin,
  getOrderDetailAdmin,
  reassignDeliveryPartner,
  getLiveDeliveriesMap,
  getFinancialSummary,
  approveVendorSettlement,
  getVendorSettlementsDashboard,
  getVendorSettlementDetail,
  processVendorSettlementPayment,
  getSystemSettings,
  updateSystemSettings,
  getAuditLogs,
  getRailwayApiLogs,
  getSupportTickets,
  resolveSupportTicket,
  getCmsPages,
  updateCmsPage,
  getAdminReports,
  getMarketingData,
  createMarketingBanner,
  deleteMarketingBanner,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
  updateFoodItemStatus,
  adminCancelAndRefundOrder,
  getCommissionConfig,
  updateCommissionConfig,
  setVendorCommissionOverride,
  removeVendorCommissionOverride,
  getAdminTeam,
  updateAdminUserRole,
  getEnrichedDeliveryPartnersDirectoryAdmin,
  getDeliveryPartnerProfileAdmin,
  inspectDeliveryAdmin,
  revealDeliverySensitiveAdmin,
  reportDeliveryIssueController,
  getDeliverySettlementDashboardController,
  getPartnerFinancialProfileController,
  uploadDeliveryProofController,
  createDeliverySettlementController,
  reverseDeliverySettlementController,
  getDeliverySettlementReceiptAdminController
} from '../controllers/adminController.js';
import {
  getRailwayDashboardAdmin,
  adminPnrEnquiryController,
  adminSearchTrainsController,
  adminStationProfileController,
  adminCancelledBulletinController,
  adminVendorMappingListController,
  adminVendorMappingUpdateController,
  adminTestConnectionController,
  getRailwayMonitoring,
  resetRailwayQuota
} from '../controllers/railwayController.js';
import {
  getFinanceDashboardController,
  getPaymentsDirectoryController,
  getExtendedCommissionController,
  upsertCategoryCommissionRuleController,
  deleteCategoryCommissionRuleController,
  getPlatformFeeDashboardController,
  updatePlatformFeeConfigController,
  upsertVendorPlatformFeeController,
  editVendorPlatformFeeController,
  toggleVendorPlatformFeeController,
  deleteVendorPlatformFeeController,
  getDeliveryChargesDashboardController,
  updateDeliveryChargeConfigController,
  getRefundsDashboardController,
  createRefundRequestController,
  approveRefundController,
  rejectRefundController,
  getGstTaxDashboardController,
  updateGstTaxConfigController,
  getReconciliationDashboardController,
  resolveReconciliationController,
  getLedgersDashboardController,
  reverseLedgerJournalController
} from '../controllers/financeController.js';
import { uploadMiddleware } from '../services/uploadService.js';
import {
  getDashboardOverview,
  getVendorRegistrationReport,
  getVendorSalesReport,
  getVendorPerformance,
  getPeriodReports,
  getFullExport,
  getVendorPerformanceBI,
  getVendorPerformanceProfileById
} from '../controllers/adminAnalyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorizeRoles(
  'SUPER_ADMIN',
  'ADMIN',
  'OPERATIONS_MANAGER',
  'VENDOR_MANAGER',
  'DELIVERY_MANAGER',
  'CUSTOMER_SUPPORT',
  'FINANCE_MANAGER',
  'RAILWAY_OPERATIONS_MANAGER',
  'MARKETING_MANAGER'
));

// Dashboard
router.get('/dashboard', getDashboardStats);

// Customers
router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerDetail);
router.put('/customers/:id/toggle-block', toggleBlockCustomer);
router.put('/customers/:id/profile-photo', updateCustomerProfilePhoto);
router.get('/reviews', getAdminReviews);
router.put('/reviews/:id/moderate', moderateReview);

// Vendors
router.get('/vendors', getVendors);
router.get('/vendors/:id/documents', getVendorDocuments);
router.put('/vendors/:id/status', updateVendorStatus);

// Delivery Partners
router.get('/delivery-partners', getDeliveryPartners);
router.get('/delivery-partners/directory', getEnrichedDeliveryPartnersDirectoryAdmin);
router.get('/delivery-partners/:partnerId/profile', getDeliveryPartnerProfileAdmin);
router.put('/delivery-partners/:id/status', updateDeliveryPartnerStatus);

// Trains & Stations
router.get('/trains', getTrainsMaster);
router.post('/trains', createTrainMaster);
router.get('/stations', getStationsMaster);
router.post('/stations', createStationMaster);

// Orders & Deliveries
router.get('/orders', getAllOrders);
router.get('/orders/summary/counts', getOrderCountsAdmin);
router.get('/orders/:orderId', getOrderDetailAdmin);
router.put('/orders/:orderId/status', updateOrderStatusAdmin);
router.put('/orders/:orderId/reassign-vendor', reassignVendorAdmin);
router.put('/orders/:orderId/reassign-delivery', reassignDeliveryPartner);
router.put('/orders/:orderId/escalate', escalateOrderAdmin);
router.get('/vendors/:vendorId/orders', getVendorOrdersAdmin);
router.get('/deliveries/live', getLiveDeliveriesMap);
router.get('/deliveries/:orderId/inspect', inspectDeliveryAdmin);
router.post('/deliveries/:orderId/reveal-sensitive', revealDeliverySensitiveAdmin);
router.post('/deliveries/:orderId/report-issue', reportDeliveryIssueController);

// Financials & Settlements
router.get('/financials', getFinancialSummary);
router.get('/finance/dashboard', getFinanceDashboardController);
router.get('/finance/payments', getPaymentsDirectoryController);
router.get('/finance/commissions/extended', getExtendedCommissionController);
router.post('/finance/commissions/category', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), upsertCategoryCommissionRuleController);
router.delete('/finance/commissions/category/:categoryId', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), deleteCategoryCommissionRuleController);
router.get('/finance/platform-fees', getPlatformFeeDashboardController);
router.put('/finance/platform-fees', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), updatePlatformFeeConfigController);
router.post('/finance/platform-fees/vendor', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), upsertVendorPlatformFeeController);
router.put('/finance/platform-fees/vendor/:overrideId', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), editVendorPlatformFeeController);
router.patch('/finance/platform-fees/vendor/:overrideId/toggle', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), toggleVendorPlatformFeeController);
router.delete('/finance/platform-fees/vendor/:overrideId', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), deleteVendorPlatformFeeController);
router.get('/finance/delivery-charges', getDeliveryChargesDashboardController);
router.put('/finance/delivery-charges', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), updateDeliveryChargeConfigController);
router.get('/finance/refunds', getRefundsDashboardController);
router.post('/finance/refunds', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), createRefundRequestController);
router.put('/finance/refunds/:id/approve', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), approveRefundController);
router.put('/finance/refunds/:id/reject', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), rejectRefundController);
router.get('/finance/tax', getGstTaxDashboardController);
router.put('/finance/tax', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), updateGstTaxConfigController);
router.get('/finance/reconciliation', getReconciliationDashboardController);
router.post('/finance/reconciliation/resolve', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), resolveReconciliationController);
router.get('/finance/ledgers', getLedgersDashboardController);
router.post('/finance/ledgers/:journalId/reverse', authorizeRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), reverseLedgerJournalController);

router.get('/settlements/dashboard', getVendorSettlementsDashboard);
router.get('/settlements/vendor/:vendorId', getVendorSettlementDetail);
router.post('/settlements/vendor-payment', processVendorSettlementPayment);
router.put('/settlements/vendor/:settlementId/approve', approveVendorSettlement);

// Delivery Partner Earnings & Settlements
router.get('/delivery-settlements/dashboard', getDeliverySettlementDashboardController);
router.get('/delivery-settlements/partner/:partnerId', getPartnerFinancialProfileController);
router.post(
  '/delivery-settlements/upload-proof',
  (req, res, next) => {
    uploadMiddleware.fields([
      { name: 'proof', maxCount: 1 },
      { name: 'file', maxCount: 1 },
      { name: 'receipt', maxCount: 1 }
    ])(req, res, (err) => {
      if (err) return res.status(400).json({ success: false, message: err.message });
      next();
    });
  },
  uploadDeliveryProofController
);
router.post('/delivery-settlements/settle', createDeliverySettlementController);
router.post('/delivery-settlements/:settlementId/reverse', reverseDeliverySettlementController);
router.get('/delivery-settlements/:settlementId/receipt', getDeliverySettlementReceiptAdminController);

// System Settings
router.get('/settings', getSystemSettings);
router.put('/settings', updateSystemSettings);

// Logs & Railway Intelligence Admin ERP
router.get('/audit-logs', getAuditLogs);
router.get('/railway/logs', getRailwayApiLogs);
router.get('/railway/dashboard', getRailwayDashboardAdmin);
router.post('/railway/pnr', adminPnrEnquiryController);
router.get('/railway/trains/search', adminSearchTrainsController);
router.get('/railway/stations/:query', adminStationProfileController);
router.get('/railway/cancelled', adminCancelledBulletinController);
router.get('/railway/vendor-mapping', adminVendorMappingListController);
router.post('/railway/vendor-mapping', adminVendorMappingUpdateController);
router.get('/railway/monitoring', getRailwayMonitoring);
router.post('/railway/reset-quota', resetRailwayQuota);
router.post('/railway/test-connection', adminTestConnectionController);

// Support & CMS
router.get('/support/tickets', getSupportTickets);
router.put('/support/tickets/:ticketId/resolve', resolveSupportTicket);
router.get('/cms/pages', getCmsPages);
router.put('/cms/pages/:slug', updateCmsPage);

// Reports & Downloads (CSV / Excel / PDF)
router.get('/reports', getAdminReports);

// Real-Time Analytics & Business Intelligence System
router.get('/analytics/overview', getDashboardOverview);
router.get('/analytics/vendor-registrations', getVendorRegistrationReport);
router.get('/analytics/vendor-sales', getVendorSalesReport);
router.get('/analytics/vendor-performance', getVendorPerformance);
router.get('/analytics/vendor-performance-bi', getVendorPerformanceBI);
router.get('/analytics/vendor-performance/:vendorId', getVendorPerformanceProfileById);
router.get('/analytics/period-reports', getPeriodReports);
router.get('/analytics/export', getFullExport);

// Marketing & Promotions (Coupons & Banners)
router.get('/marketing', getMarketingData);
router.post('/marketing/banners', createMarketingBanner);
router.delete('/marketing/banners/:id', deleteMarketingBanner);
router.post('/marketing/coupons', createCoupon);
router.put('/marketing/coupons/:id/toggle', toggleCoupon);
router.delete('/marketing/coupons/:id', deleteCoupon);

// Food Item Oversight & Approvals
router.put('/food/:id/status', updateFoodItemStatus);

// Order Cancel & Refund
router.post('/orders/:id/cancel-refund', adminCancelAndRefundOrder);

// Dynamic Commission Configuration & Overrides
router.get('/commissions', getCommissionConfig);
router.put('/commissions', updateCommissionConfig);
router.post('/commissions/vendor-override', setVendorCommissionOverride);
router.delete('/commissions/vendor-override/:vendorId', removeVendorCommissionOverride);

// Team & Enterprise Roles (8 Role Types)
router.get('/team', getAdminTeam);
router.put('/team/:userId/role', updateAdminUserRole);

export default router;

