import mongoose from 'mongoose';
import crypto from 'crypto';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Refund } from '../models/Refund.js';
import { Ledger } from '../models/Ledger.js';
import { Vendor } from '../models/Vendor.js';
import { VendorSettlement } from '../models/VendorSettlement.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliverySettlement } from '../models/DeliverySettlement.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { CommissionTransaction } from '../models/CommissionTransaction.js';
import { FoodCategory } from '../models/FoodCategory.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { ReconciliationRecord } from '../models/ReconciliationRecord.js';
import { Notification } from '../models/Notification.js';
import { commissionEngine } from './commissionEngine.js';
import { auditService } from './auditService.js';
import { uploadBase64ToCloudinary } from './uploadService.js';
import { broadcastEvent, notifyOrderChange } from '../utils/socket.js';

export function resolvePeriodRange(period = 'all', customStart = '', customEnd = '') {
  const now = new Date();
  let start = null;
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  switch (String(period || 'all').toLowerCase()) {
    case 'today': {
      start = new Date(now);
      start.setHours(0, 0, 0, 0);
      break;
    }
    case 'yesterday': {
      start = new Date(now);
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end = new Date(start);
      end.setHours(23, 59, 59, 999);
      break;
    }
    case 'last7days': {
      start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      break;
    }
    case 'last30days': {
      start = new Date(now);
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      break;
    }
    case 'thismonth': {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      break;
    }
    case 'lastmonth': {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      break;
    }
    case 'thisyear': {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    }
    case 'custom': {
      if (customStart) {
        start = new Date(customStart);
        start.setHours(0, 0, 0, 0);
      }
      if (customEnd) {
        end = new Date(customEnd);
        end.setHours(23, 59, 59, 999);
      }
      break;
    }
    case 'all':
    default: {
      start = null;
      end = null;
      break;
    }
  }

  return { start, end };
}

function inRange(dateVal, start, end) {
  if (!start || !end) return true;
  const d = new Date(dateVal);
  return d >= start && d <= end;
}

function inferLedgerAccount(entry) {
  if (entry.ledgerAccount && entry.ledgerAccount !== 'GENERAL') return entry.ledgerAccount;
  const t = String(entry.entryType || '').toUpperCase();
  if (t.includes('VENDOR')) return 'VENDOR';
  if (t.includes('DELIVERY_PAY') || t === 'DELIVERY_PAYOUT') return 'FLEET';
  if (t.includes('COMMISSION')) return 'COMMISSION';
  if (t.includes('TAX') || t.includes('GST')) return 'TAX';
  if (t.includes('REFUND')) return 'CUSTOMER_REFUND';
  if (t === 'CASH_RECEIPT') return 'CASH';
  if (t === 'BANK_CLEARING') return 'BANK';
  if (t === 'PLATFORM_FEE' || t === 'DELIVERY_CHARGE' || t === 'FOOD_REVENUE') return 'PLATFORM_REVENUE';
  return 'GENERAL';
}

function mapDisplayPaymentStatus(payDoc, orderDoc) {
  if (payDoc?.status === 'REFUNDED' || orderDoc?.orderStatus === 'REFUNDED') return 'Refunded';
  if (payDoc?.status === 'PARTIALLY_REFUNDED' || payDoc?.refundStatus === 'PARTIALLY_REFUNDED') return 'Partially Refunded';
  if (payDoc?.status === 'FAILED' || orderDoc?.paymentStatus === 'FAILED') return 'Failed';
  if (payDoc?.status === 'CAPTURED' || orderDoc?.paymentStatus === 'PAID') return 'Successful';
  if (payDoc?.status === 'AUTHORIZED') return 'Processing';
  if (payDoc?.status === 'CREATED') return 'Initiated';
  return 'Pending';
}

async function ensureGlobalSettings() {
  let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
  if (!settings) {
    settings = await SystemSetting.create({ key: 'GLOBAL_SETTINGS' });
  }
  return settings;
}

/**
 * Compute linear regression forecast from real chronological buckets
 */
function buildDeterministicForecast(series = [], futurePoints = 3) {
  const n = series.length;
  if (n === 0) return [];
  const points = series.map((item, idx) => ({
    name: item.name,
    actualRevenue: Number((item.platformRevenue || 0).toFixed(2)),
    projectedRevenue: null
  }));

  if (n === 1) {
    const val = points[0].actualRevenue;
    points[0].projectedRevenue = val;
    for (let i = 1; i <= futurePoints; i++) {
      points.push({ name: `Proj +${i}`, actualRevenue: 0, projectedRevenue: val });
    }
    return points;
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    const y = points[i].actualRevenue;
    sumX += i;
    sumY += y;
    sumXY += i * y;
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;

  for (let i = 0; i < n; i++) {
    points[i].projectedRevenue = Number(Math.max(0, intercept + slope * i).toFixed(2));
  }
  for (let i = 0; i < futurePoints; i++) {
    const xi = n + i;
    points.push({
      name: `Forecast +${i + 1}`,
      actualRevenue: 0,
      projectedRevenue: Number(Math.max(0, intercept + slope * xi).toFixed(2))
    });
  }
  return points;
}

function getIsoWeekLabel(dateObj) {
  const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export class FinanceService {
  /**
   * MODULE 39 + ANALYTICS: Comprehensive Finance Dashboard & 9 Interactive 3D Datasets
   */
  async getFinanceDashboard({ period = 'all', startDate = '', endDate = '' } = {}) {
    const { start, end } = resolvePeriodRange(period, startDate, endDate);
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const [
      orders,
      payments,
      vendorSettlements,
      deliverySettlements,
      refunds,
      vendors,
      partners,
      settings
    ] = await Promise.all([
      Order.find().populate('vendor', 'kitchenName').populate('deliveryPartner', 'fullName partnerId').sort({ createdAt: 1 }).lean(),
      Payment.find().sort({ createdAt: 1 }).lean(),
      VendorSettlement.find().populate('vendor', 'kitchenName').sort({ createdAt: -1 }).lean(),
      DeliverySettlement.find().populate('deliveryPartner', 'fullName partnerId').sort({ createdAt: -1 }).lean(),
      Refund.find().populate('customer', 'name phone').sort({ createdAt: -1 }).lean(),
      Vendor.find().select('kitchenName').lean(),
      DeliveryPartner.find().select('fullName partnerId earningsPaise').lean(),
      ensureGlobalSettings()
    ]);

    const periodOrders = orders.filter((o) => inRange(o.createdAt, start, end));
    const periodPayments = payments.filter((p) => inRange(p.createdAt, start, end));
    const periodVendorSettles = vendorSettlements.filter((s) => inRange(s.paymentDate || s.createdAt, start, end));
    const periodDeliverySettles = deliverySettlements.filter((s) => inRange(s.paymentDate || s.createdAt, start, end));
    const periodRefunds = refunds.filter((r) => inRange(r.processedAt || r.createdAt, start, end));

    const paidOrders = periodOrders.filter((o) => o.paymentStatus === 'PAID' && o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'REFUNDED');
    const deliveredOrders = periodOrders.filter((o) => o.orderStatus === 'DELIVERED');
    const allDeliveredOrders = orders.filter((o) => o.orderStatus === 'DELIVERED');

    let grossFoodVolumePaise = 0;
    let totalCommissionRevenuePaise = 0;
    let totalPlatformFeesPaise = 0;
    let totalDeliveryChargesPaise = 0;
    let totalTaxCollectedPaise = 0;
    let couponSubsidiesPaise = 0;

    for (const o of paidOrders) {
      grossFoodVolumePaise += o.pricing?.foodSubtotalPaise || 0;
      totalCommissionRevenuePaise += o.pricing?.platformCommissionPaise || 0;
      totalPlatformFeesPaise += o.pricing?.platformFeePaise || 0;
      totalDeliveryChargesPaise += o.pricing?.deliveryFeePaise || o.deliveryChargeTotalPaise || 0;
      totalTaxCollectedPaise += o.pricing?.taxPaise || 0;
      couponSubsidiesPaise += o.pricing?.couponDiscountPaise || 0;
    }

    const periodDeliveredFleetEarnedPaise = deliveredOrders.reduce(
      (s, o) => s + (o.pricing?.deliveryPartnerPayablePaise || o.deliveryEarningPaise || o.pricing?.deliveryFeePaise || 0),
      0
    );
    const periodVendorPayablesPaise = deliveredOrders.reduce((s, o) => s + (o.pricing?.vendorPayablePaise || 0), 0);

    // Lifetime payable reconciliation (prevents negative drift when filtering periods)
    const lifetimeVendorEarnedPaise = allDeliveredOrders.reduce((s, o) => s + (o.pricing?.vendorPayablePaise || 0), 0);
    const lifetimeVendorPaidPaise = vendorSettlements
      .filter((s) => ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status))
      .reduce((sum, s) => sum + (s.paidAmountPaise || s.netPayablePaise || 0), 0);
    const pendingVendorPaymentsPaise = Math.max(0, lifetimeVendorEarnedPaise - lifetimeVendorPaidPaise);

    const periodVendorPaidPaise = periodVendorSettles
      .filter((s) => ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status))
      .reduce((sum, s) => sum + (s.paidAmountPaise || s.netPayablePaise || 0), 0);

    const lifetimeFleetEarnedPaise = allDeliveredOrders.reduce(
      (s, o) => s + (o.pricing?.deliveryPartnerPayablePaise || o.deliveryEarningPaise || o.pricing?.deliveryFeePaise || 0),
      0
    );
    const lifetimeFleetPaidPaise = deliverySettlements
      .filter((s) => ['PAID', 'PARTIALLY_PAID', 'PROCESSED', 'SETTLED'].includes(s.status))
      .reduce((sum, s) => sum + (s.paidAmountPaise || 0), 0);
    const pendingFleetPaymentsPaise = Math.max(0, lifetimeFleetEarnedPaise - lifetimeFleetPaidPaise);

    const totalCustomerRefundsPaise = periodRefunds
      .filter((r) => ['PROCESSED', 'APPROVED'].includes(r.status))
      .reduce((sum, r) => sum + (r.amountPaise || 0), 0);

    const netDeliveryMarginPaise = Math.max(0, totalDeliveryChargesPaise - periodDeliveredFleetEarnedPaise);
    const totalPlatformRevenuePaise = totalCommissionRevenuePaise + totalPlatformFeesPaise + netDeliveryMarginPaise;
    const netProfitAndLossPaise = totalPlatformRevenuePaise - couponSubsidiesPaise - totalCustomerRefundsPaise;

    // Transactions count includes Payments + Paid Orders missing a Payment doc so totals are exact
    const payOrderIds = new Set(periodPayments.map((p) => String(p.order)));
    const legacyPaidOrdersInPeriod = periodOrders.filter((o) => o.paymentStatus === 'PAID' && !payOrderIds.has(String(o._id)));
    const totalTransactions = periodPayments.length + legacyPaidOrdersInPeriod.length;
    const failedTransactions = periodPayments.filter((p) => p.status === 'FAILED').length;

    // Today & Monthly Revenue (always real from DB regardless of top range filter)
    const calcRevenueForOrders = (arr) => arr
      .filter((o) => o.paymentStatus === 'PAID' && o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'REFUNDED')
      .reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0) + (o.pricing?.platformFeePaise || 0), 0);

    const todaysRevenuePaise = calcRevenueForOrders(orders.filter((o) => new Date(o.createdAt) >= todayStart));
    const monthlyRevenuePaise = calcRevenueForOrders(orders.filter((o) => new Date(o.createdAt) >= monthStart));

    // ================= 9 INTERACTIVE 3D CHART DATASETS =================
    const dailyMap = new Map();
    const weeklyMap = new Map();
    const monthlyMap = new Map();
    const yearlyMap = new Map();

    const addBucket = (map, key, o) => {
      if (!map.has(key)) {
        map.set(key, {
          name: key,
          grossVolume: 0,
          platformRevenue: 0,
          commission: 0,
          transactions: 0,
          totalAmount: 0,
          payoutsAndRefunds: 0,
          netProfit: 0
        });
      }
      const b = map.get(key);
      b.transactions += 1;
      b.totalAmount = Number((b.totalAmount + ((o.pricing?.totalPayablePaise || 0) / 100)).toFixed(2));
      if (o.paymentStatus === 'PAID' && o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'REFUNDED') {
        const gfv = (o.pricing?.foodSubtotalPaise || 0) / 100;
        const comm = (o.pricing?.platformCommissionPaise || 0) / 100;
        const fee = (o.pricing?.platformFeePaise || 0) / 100;
        const rev = comm + fee;
        const payout = ((o.pricing?.vendorPayablePaise || 0) + (o.pricing?.deliveryPartnerPayablePaise || 0)) / 100;
        b.grossVolume = Number((b.grossVolume + gfv).toFixed(2));
        b.commission = Number((b.commission + comm).toFixed(2));
        b.platformRevenue = Number((b.platformRevenue + rev).toFixed(2));
        b.payoutsAndRefunds = Number((b.payoutsAndRefunds + payout).toFixed(2));
        b.netProfit = Number((b.netProfit + rev - ((o.pricing?.couponDiscountPaise || 0) / 100)).toFixed(2));
      }
    };

    for (const o of periodOrders) {
      const dt = new Date(o.createdAt);
      const dKey = dt.toISOString().slice(0, 10);
      const wKey = getIsoWeekLabel(dt);
      const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const yKey = `${dt.getFullYear()}`;
      addBucket(dailyMap, dKey, o);
      addBucket(weeklyMap, wKey, o);
      addBucket(monthlyMap, mKey, o);
      addBucket(yearlyMap, yKey, o);
    }

    // 2 & 4. Vendor Earnings & Commission Distribution
    const vendorChartMap = new Map();
    for (const v of vendors) {
      vendorChartMap.set(String(v._id), {
        vendorId: String(v._id),
        name: v.kitchenName,
        grossSales: 0,
        vendorEarnings: 0,
        platformCommission: 0
      });
    }
    for (const o of paidOrders) {
      const vId = String(o.vendor?._id || o.vendor || '');
      if (!vId) continue;
      if (!vendorChartMap.has(vId)) {
        vendorChartMap.set(vId, {
          vendorId: vId,
          name: o.vendor?.kitchenName || 'Kitchen',
          grossSales: 0,
          vendorEarnings: 0,
          platformCommission: 0
        });
      }
      const entry = vendorChartMap.get(vId);
      entry.grossSales = Number((entry.grossSales + (o.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2));
      entry.vendorEarnings = Number((entry.vendorEarnings + (o.pricing?.vendorPayablePaise || 0) / 100).toFixed(2));
      entry.platformCommission = Number((entry.platformCommission + (o.pricing?.platformCommissionPaise || 0) / 100).toFixed(2));
    }
    const vendorEarningsChart = Array.from(vendorChartMap.values()).filter((v) => v.grossSales > 0 || v.vendorEarnings > 0);

    // 3. Fleet Earnings Chart
    const fleetMap = new Map();
    for (const p of partners) {
      fleetMap.set(String(p._id), {
        partnerId: String(p._id),
        name: p.fullName,
        earned: 0,
        settled: 0,
        pending: 0
      });
    }
    for (const o of allDeliveredOrders) {
      const pId = String(o.deliveryPartner?._id || o.deliveryPartner || '');
      if (!pId) continue;
      if (!fleetMap.has(pId)) {
        fleetMap.set(pId, { partnerId: pId, name: o.deliveryPartner?.fullName || 'Partner', earned: 0, settled: 0, pending: 0 });
      }
      const item = fleetMap.get(pId);
      const earn = (o.pricing?.deliveryPartnerPayablePaise || o.deliveryEarningPaise || 0) / 100;
      item.earned = Number((item.earned + earn).toFixed(2));
    }
    for (const ds of deliverySettlements.filter((s) => ['PAID', 'PARTIALLY_PAID', 'PROCESSED', 'SETTLED'].includes(s.status))) {
      const pId = String(ds.deliveryPartner?._id || ds.deliveryPartner || '');
      if (fleetMap.has(pId)) {
        const item = fleetMap.get(pId);
        item.settled = Number((item.settled + (ds.paidAmountPaise || 0) / 100).toFixed(2));
      }
    }
    const fleetEarningsChart = Array.from(fleetMap.values()).map((f) => ({
      ...f,
      pending: Number(Math.max(0, f.earned - f.settled).toFixed(2))
    }));

    // 5. Payment Status Chart
    const statusAgg = {
      Successful: { name: 'Successful', count: 0, amount: 0 },
      Processing: { name: 'Processing', count: 0, amount: 0 },
      Pending: { name: 'Pending', count: 0, amount: 0 },
      Initiated: { name: 'Initiated', count: 0, amount: 0 },
      Failed: { name: 'Failed', count: 0, amount: 0 },
      Refunded: { name: 'Refunded', count: 0, amount: 0 },
      'Partially Refunded': { name: 'Partially Refunded', count: 0, amount: 0 }
    };
    const orderById = new Map(periodOrders.map((o) => [String(o._id), o]));
    for (const p of periodPayments) {
      const st = mapDisplayPaymentStatus(p, orderById.get(String(p.order)));
      statusAgg[st].count += 1;
      statusAgg[st].amount = Number((statusAgg[st].amount + (p.amountPaise || 0) / 100).toFixed(2));
    }
    for (const lo of legacyPaidOrdersInPeriod) {
      const st = mapDisplayPaymentStatus(null, lo);
      statusAgg[st].count += 1;
      statusAgg[st].amount = Number((statusAgg[st].amount + (lo.pricing?.totalPayablePaise || 0) / 100).toFixed(2));
    }
    const paymentStatusChart = Object.values(statusAgg);

    // 6. Refund Analytics Chart
    const refundMap = new Map();
    for (const r of periodRefunds) {
      const k = new Date(r.processedAt || r.createdAt).toISOString().slice(0, 10);
      if (!refundMap.has(k)) refundMap.set(k, { name: k, refundedAmount: 0, refundCount: 0 });
      const b = refundMap.get(k);
      b.refundedAmount = Number((b.refundedAmount + (r.amountPaise || 0) / 100).toFixed(2));
      b.refundCount += 1;
    }

    const monthlyArr = Array.from(monthlyMap.values());
    const dailyArr = Array.from(dailyMap.values());
    const forecastSource = monthlyArr.length >= 2 ? monthlyArr : dailyArr;

    return {
      period,
      kpis: {
        grossFoodVolumePaise,
        totalPlatformRevenuePaise,
        totalVendorPayablesPaise: periodVendorPayablesPaise,
        totalFleetPayablesPaise: periodDeliveredFleetEarnedPaise,
        totalDeliveryChargesPaise,
        totalPlatformFeesPaise,
        totalCommissionRevenuePaise,
        totalCustomerRefundsPaise,
        pendingVendorPaymentsPaise,
        completedVendorPaymentsPaise: periodVendorPaidPaise,
        pendingFleetPaymentsPaise,
        completedFleetPaymentsPaise: lifetimeFleetPaidPaise,
        totalTransactions,
        failedTransactions,
        todaysRevenuePaise,
        monthlyRevenuePaise,
        netProfitAndLossPaise,
        totalTaxCollectedPaise
      },
      charts: {
        revenueGrowth: {
          daily: dailyArr,
          weekly: Array.from(weeklyMap.values()),
          monthly: monthlyArr,
          yearly: Array.from(yearlyMap.values())
        },
        vendorEarnings: vendorEarningsChart,
        fleetEarnings: fleetEarningsChart,
        commissionDistribution: vendorEarningsChart.map((v) => ({
          name: v.name,
          platformCommission: v.platformCommission,
          vendorEarnings: v.vendorEarnings
        })),
        paymentStatus: paymentStatusChart,
        refundAnalytics: Array.from(refundMap.values()),
        profitAndLoss: monthlyArr.length > 0 ? monthlyArr : dailyArr,
        transactionVolume: dailyArr,
        revenueForecast: buildDeterministicForecast(forecastSource, 3)
      },
      activeCommissionPercent: settings.financial?.defaultCommissionPercent ?? 20
    };
  }

  /**
   * MODULE 40: Payments & Transactions Directory + Detailed Inspection
   */
  async getPaymentsDirectory({ search = '', status = 'ALL', gateway = 'ALL', method = 'ALL', startDate = '', endDate = '', page = 1, limit = 50 } = {}) {
    const [payments, orders, refunds] = await Promise.all([
      Payment.find()
        .populate({
          path: 'order',
          populate: [
            { path: 'vendor', select: 'kitchenName ownerName' },
            { path: 'deliveryPartner', select: 'fullName phone partnerId' }
          ]
        })
        .populate('customer', 'name phone email')
        .sort({ createdAt: -1 })
        .lean(),
      Order.find()
        .populate('customer', 'name phone email')
        .populate('vendor', 'kitchenName ownerName')
        .populate('deliveryPartner', 'fullName phone partnerId')
        .sort({ createdAt: -1 })
        .lean(),
      Refund.find().lean()
    ]);

    const refundByOrderId = new Map();
    for (const r of refunds) {
      const oid = String(r.order);
      if (!refundByOrderId.has(oid)) refundByOrderId.set(oid, []);
      refundByOrderId.get(oid).push(r);
    }

    const mapped = [];
    const seenOrderIds = new Set();

    const buildTxObject = ({ payDoc, orderDoc }) => {
      const o = orderDoc;
      const oIdStr = o ? String(o._id) : null;
      const orderRefunds = oIdStr ? (refundByOrderId.get(oIdStr) || []) : [];
      const refundedTotalPaise = orderRefunds
        .filter((r) => ['PROCESSED', 'APPROVED'].includes(r.status))
        .reduce((s, r) => s + (r.amountPaise || 0), 0);

      const displayStatus = mapDisplayPaymentStatus(payDoc, o);
      const txId = payDoc?.transactionId || payDoc?.gatewayPaymentId || o?.payment?.transactionId || `TXN-${o?.orderNumber || String(payDoc?._id).slice(-6)}`;

      let refundStatusLabel = 'NONE';
      if (refundedTotalPaise > 0) {
        refundStatusLabel = refundedTotalPaise >= (payDoc?.amountPaise || o?.pricing?.totalPayablePaise || 0) ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
      } else if (orderRefunds.some((r) => r.status === 'PENDING')) {
        refundStatusLabel = 'PENDING';
      }

      return {
        _id: payDoc?._id || o?._id,
        paymentId: payDoc?._id || null,
        hasPaymentRecord: Boolean(payDoc),
        transactionId: txId,
        gatewayOrderId: payDoc?.gatewayOrderId || '',
        gatewayPaymentId: payDoc?.gatewayPaymentId || o?.payment?.transactionId || '',
        orderId: o?._id || null,
        orderNumber: o?.orderNumber || '--',
        orderStatus: o?.orderStatus || '--',
        customer: {
          name: payDoc?.customer?.name || o?.passengerName || o?.customer?.name || 'Passenger',
          phone: payDoc?.customer?.phone || o?.passengerPhone || o?.customer?.phone || '--',
          email: payDoc?.customer?.email || o?.customer?.email || '--'
        },
        vendor: {
          _id: o?.vendor?._id || null,
          kitchenName: o?.vendor?.kitchenName || 'Kitchen',
          ownerName: o?.vendor?.ownerName || '--'
        },
        deliveryPartner: o?.deliveryPartner ? {
          _id: o.deliveryPartner._id,
          fullName: o.deliveryPartner.fullName,
          partnerId: o.deliveryPartner.partnerId,
          phone: o.deliveryPartner.phone
        } : null,
        amountPaise: payDoc?.amountPaise ?? o?.pricing?.totalPayablePaise ?? 0,
        foodSubtotalPaise: o?.pricing?.foodSubtotalPaise ?? 0,
        commissionPaise: o?.pricing?.platformCommissionPaise ?? 0,
        commissionPercent: o?.pricing?.platformCommissionPercent ?? 0,
        platformFeePaise: o?.pricing?.platformFeePaise ?? 0,
        deliveryChargesPaise: o?.pricing?.deliveryFeePaise ?? 0,
        taxPaise: o?.pricing?.taxPaise ?? 0,
        vendorPayablePaise: o?.pricing?.vendorPayablePaise ?? 0,
        fleetPayablePaise: o?.pricing?.deliveryPartnerPayablePaise ?? o?.deliveryEarningPaise ?? 0,
        method: payDoc?.method || 'UPI',
        gateway: payDoc?.gateway || o?.payment?.gateway || 'RAZORPAY_MOCK',
        rawStatus: payDoc?.status || (o?.paymentStatus === 'PAID' ? 'CAPTURED' : 'PENDING'),
        paymentStatus: displayStatus,
        refundStatus: refundStatusLabel,
        refundedAmountPaise: refundedTotalPaise,
        timestamp: payDoc?.createdAt || o?.payment?.paidAt || o?.createdAt,
        errorMessage: payDoc?.errorMessage || null
      };
    };

    for (const p of payments) {
      if (p.order?._id) seenOrderIds.add(String(p.order._id));
      mapped.push(buildTxObject({ payDoc: p, orderDoc: p.order }));
    }

    // Include legacy paid orders without a Payment doc transparently
    for (const o of orders) {
      if (!seenOrderIds.has(String(o._id))) {
        mapped.push(buildTxObject({ payDoc: null, orderDoc: o }));
      }
    }

    const q = String(search || '').trim().toLowerCase();
    const startObj = startDate ? new Date(startDate) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = endDate ? new Date(endDate) : null;
    if (endObj) endObj.setHours(23, 59, 59, 999);

    const filtered = mapped
      .filter((tx) => {
        if (status && status !== 'ALL' && tx.paymentStatus.toLowerCase() !== status.toLowerCase()) return false;
        if (gateway && gateway !== 'ALL' && String(tx.gateway).toUpperCase() !== gateway.toUpperCase()) return false;
        if (method && method !== 'ALL' && String(tx.method).toUpperCase() !== method.toUpperCase()) return false;
        if (startObj && endObj && !inRange(tx.timestamp, startObj, endObj)) return false;
        if (q) {
          return (
            String(tx.transactionId).toLowerCase().includes(q) ||
            String(tx.orderNumber).toLowerCase().includes(q) ||
            String(tx.gatewayPaymentId).toLowerCase().includes(q) ||
            String(tx.customer?.name || '').toLowerCase().includes(q) ||
            String(tx.customer?.phone || '').includes(q) ||
            String(tx.vendor?.kitchenName || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const totalRecords = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / Number(limit || 50)));
    const pNum = Math.max(1, Number(page || 1));
    const slice = filtered.slice((pNum - 1) * Number(limit || 50), pNum * Number(limit || 50));

    return {
      transactions: slice,
      allTransactions: filtered,
      pagination: { page: pNum, limit: Number(limit || 50), totalRecords, totalPages },
      summary: {
        totalCount: totalRecords,
        successfulCount: filtered.filter((t) => t.paymentStatus === 'Successful').length,
        failedCount: filtered.filter((t) => t.paymentStatus === 'Failed').length,
        refundedCount: filtered.filter((t) => t.paymentStatus === 'Refunded' || t.paymentStatus === 'Partially Refunded').length,
        totalCapturedPaise: filtered.filter((t) => ['Successful', 'Partially Refunded', 'Refunded'].includes(t.paymentStatus)).reduce((s, t) => s + t.amountPaise, 0)
      }
    };
  }

  /**
   * MODULE 41 EXTENDED: Category-Specific Commission Rules + Commission Ledger
   */
  async getExtendedCommissionData() {
    const [categories, commTxns, settings] = await Promise.all([
      FoodCategory.find({ isActive: true }).select('name slug').sort({ name: 1 }).lean(),
      CommissionTransaction.find()
        .populate('order', 'orderNumber createdAt orderStatus paymentStatus')
        .populate('vendor', 'kitchenName')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      ensureGlobalSettings()
    ]);

    return {
      categories,
      categoryRules: settings.financial?.categoryCommissionRules || [],
      commissionTransactions: commTxns
    };
  }

  async upsertCategoryCommissionRule({ categoryId, ratePercent, effectiveFrom, effectiveUntil, enabled = true, reason = '', adminUser }) {
    const pct = Number(ratePercent);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      throw Object.assign(new Error('Commission rate must be between 0% and 100%.'), { statusCode: 400 });
    }
    const category = await FoodCategory.findById(categoryId);
    if (!category) throw Object.assign(new Error('Food category not found.'), { statusCode: 404 });

    const settings = await ensureGlobalSettings();
    const rules = settings.financial.categoryCommissionRules || [];
    const existingIdx = rules.findIndex((r) => String(r.category) === String(categoryId));

    const payload = {
      category: category._id,
      categoryName: category.name,
      ratePercent: pct,
      effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
      effectiveUntil: effectiveUntil ? new Date(effectiveUntil) : undefined,
      enabled: Boolean(enabled),
      reason: reason || `Category commission override for ${category.name}`,
      updatedBy: adminUser?._id,
      updatedAt: new Date()
    };

    if (existingIdx >= 0) rules[existingIdx] = payload;
    else rules.push(payload);

    settings.financial.categoryCommissionRules = rules;
    settings.markModified('financial.categoryCommissionRules');
    await settings.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'UPSERT_CATEGORY_COMMISSION_RULE',
      entity: 'SystemSetting',
      entityId: settings._id,
      newValue: payload
    });

    broadcastEvent('commission_updated', { scope: 'CATEGORY', categoryId: String(categoryId), ratePercent: pct });
    broadcastEvent('finance:updated', { trigger: 'category_commission_updated' });
    return settings.financial.categoryCommissionRules;
  }

  async deleteCategoryCommissionRule({ categoryId, adminUser }) {
    const settings = await ensureGlobalSettings();
    settings.financial.categoryCommissionRules = (settings.financial.categoryCommissionRules || [])
      .filter((r) => String(r.category) !== String(categoryId));
    settings.markModified('financial.categoryCommissionRules');
    await settings.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'DELETE_CATEGORY_COMMISSION_RULE',
      entity: 'SystemSetting',
      entityId: settings._id,
      newValue: { categoryId }
    });

    broadcastEvent('commission_updated', { scope: 'CATEGORY_REMOVED', categoryId: String(categoryId) });
    return settings.financial.categoryCommissionRules;
  }

  /**
   * MODULE 42: Platform Fees Config, Vendor Overrides, Fee History & Collected Log
   */
  async getPlatformFeeDashboard() {
    const [settings, orders, vendors] = await Promise.all([
      ensureGlobalSettings(),
      Order.find({ paymentStatus: 'PAID' }).populate('vendor', 'kitchenName').sort({ createdAt: -1 }).limit(100).lean(),
      Vendor.find().select('kitchenName ownerName status').sort({ kitchenName: 1 }).lean()
    ]);

    const cfg = settings.financial?.platformFeeConfig || {
      mode: 'FIXED',
      fixedPaise: settings.financial?.platformFeePaise ?? 0,
      percentRate: 0,
      gstApplicable: false,
      gstPercent: 0,
      effectiveFrom: settings.financial?.effectiveDate || new Date(),
      minOrderPaiseForFee: 0,
      waiveAboveOrderPaise: 0,
      vendorSpecificFees: [],
      feeHistory: []
    };

    const collectedTotalPaise = orders.reduce((s, o) => s + (o.pricing?.platformFeePaise || 0), 0);
    return {
      config: cfg,
      legacyFixedPaise: settings.financial?.platformFeePaise ?? 0,
      collectedTotalPaise,
      ordersCount: orders.length,
      recentFeeTransactions: orders.map((o) => ({
        orderId: o._id,
        orderNumber: o.orderNumber,
        vendorName: o.vendor?.kitchenName || 'Kitchen',
        foodSubtotalPaise: o.pricing?.foodSubtotalPaise || 0,
        platformFeePaise: o.pricing?.platformFeePaise || 0,
        taxPaise: o.pricing?.taxPaise || 0,
        createdAt: o.createdAt
      })),
      vendors
    };
  }

  async updatePlatformFeeConfig({ mode = 'FIXED', fixedRupees = 0, percentRate = 0, gstApplicable = false, gstPercent = 0, effectiveFrom, effectiveUntil, minOrderRupeesForFee = 0, waiveAboveOrderRupees = 0, reason = '', adminUser }) {
    const fixedPaise = Math.max(0, Math.round(Number(fixedRupees || 0) * 100));
    const pctRate = Math.max(0, Math.min(100, Number(percentRate || 0)));
    const settings = await ensureGlobalSettings();

    const prev = settings.financial.platformFeeConfig || {};
    const history = Array.isArray(prev.feeHistory) ? [...prev.feeHistory] : [];
    history.unshift({
      mode,
      fixedPaise,
      percentRate: pctRate,
      gstApplicable: Boolean(gstApplicable),
      gstPercent: Number(gstPercent || 0),
      effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
      reason: reason || 'Platform fee policy update',
      adminName: adminUser?.name || 'Super Admin',
      createdAt: new Date()
    });

    settings.financial.platformFeePaise = fixedPaise;
    settings.financial.platformFeeConfig = {
      ...prev,
      mode,
      fixedPaise,
      percentRate: pctRate,
      gstApplicable: Boolean(gstApplicable),
      gstPercent: Number(gstPercent || 0),
      effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
      effectiveUntil: effectiveUntil ? new Date(effectiveUntil) : undefined,
      minOrderPaiseForFee: Math.max(0, Math.round(Number(minOrderRupeesForFee || 0) * 100)),
      waiveAboveOrderPaise: Math.max(0, Math.round(Number(waiveAboveOrderRupees || 0) * 100)),
      feeHistory: history.slice(0, 50)
    };
    settings.markModified('financial.platformFeeConfig');
    await settings.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'UPDATE_PLATFORM_FEE_CONFIG',
      entity: 'SystemSetting',
      entityId: settings._id,
      newValue: { mode, fixedPaise, percentRate: pctRate, gstApplicable, gstPercent }
    });

    broadcastEvent('finance:updated', { trigger: 'platform_fee_updated' });
    return settings.financial.platformFeeConfig;
  }

  async upsertVendorPlatformFee({ vendorId, mode = 'FIXED', fixedRupees = 0, percentRate = 0, effectiveFrom, effectiveUntil, enabled = true, reason = '', adminUser }) {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) throw Object.assign(new Error('Vendor not found.'), { statusCode: 404 });

    const settings = await ensureGlobalSettings();
    const prev = settings.financial.platformFeeConfig || {};
    const list = Array.isArray(prev.vendorSpecificFees) ? [...prev.vendorSpecificFees] : [];
    const idx = list.findIndex((x) => String(x.vendor) === String(vendorId));

    const rule = {
      vendor: vendor._id,
      vendorName: vendor.kitchenName,
      mode,
      fixedPaise: Math.max(0, Math.round(Number(fixedRupees || 0) * 100)),
      percentRate: Math.max(0, Math.min(100, Number(percentRate || 0))),
      enabled: Boolean(enabled),
      effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
      effectiveUntil: effectiveUntil ? new Date(effectiveUntil) : undefined,
      reason: reason || `Vendor platform fee rule for ${vendor.kitchenName}`
    };

    if (idx >= 0) list[idx] = rule;
    else list.push(rule);

    settings.financial.platformFeeConfig = { ...prev, vendorSpecificFees: list };
    settings.markModified('financial.platformFeeConfig');
    await settings.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'UPSERT_VENDOR_PLATFORM_FEE',
      entity: 'SystemSetting',
      entityId: settings._id,
      newValue: rule
    });

    broadcastEvent('finance:updated', { trigger: 'vendor_platform_fee_updated' });
    return settings.financial.platformFeeConfig;
  }

  /**
   * MODULE 43: Delivery Charges Rules Engine + Connected Orders & Assignments
   */
  async getDeliveryChargesDashboard() {
    const [settings, orders, assignments] = await Promise.all([
      ensureGlobalSettings(),
      Order.find({ paymentStatus: 'PAID' })
        .populate('vendor', 'kitchenName')
        .populate('deliveryPartner', 'fullName partnerId')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      DeliveryAssignment.find()
        .populate('deliveryPartner', 'fullName partnerId')
        .populate('order', 'orderNumber deliveryStationCode trainNumber pricing orderStatus deliverySettlementStatus')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()
    ]);

    const cfg = settings.financial?.deliveryChargeConfig || {
      mode: 'FIXED',
      defaultFixedPaise: settings.financial?.deliveryFeePaise ?? 5000,
      baseDistanceKm: 2,
      perKmPaise: 1000,
      partnerShareMode: 'FULL_FEE',
      partnerFixedPaise: settings.financial?.deliveryPartnerSharePaise ?? 3500,
      partnerSharePercent: 100,
      stationCharges: [],
      trainCharges: [],
      additionalAdjustmentsPaise: 0,
      history: []
    };

    const totalChargedPaise = orders.reduce((s, o) => s + (o.pricing?.deliveryFeePaise || o.deliveryChargeTotalPaise || 0), 0);
    const totalPartnerEarnedPaise = orders
      .filter((o) => o.orderStatus === 'DELIVERED')
      .reduce((s, o) => s + (o.pricing?.deliveryPartnerPayablePaise || o.deliveryEarningPaise || 0), 0);

    return {
      config: cfg,
      summary: {
        totalChargedPaise,
        totalPartnerEarnedPaise,
        platformMarginPaise: Math.max(0, totalChargedPaise - totalPartnerEarnedPaise),
        paidOrdersCount: orders.length,
        deliveredCount: orders.filter((o) => o.orderStatus === 'DELIVERED').length
      },
      orders: orders.map((o) => ({
        orderId: o._id,
        orderNumber: o.orderNumber,
        stationCode: o.deliveryStationCode,
        trainNumber: o.trainNumber,
        vendorName: o.vendor?.kitchenName || 'Kitchen',
        partnerName: o.deliveryPartner?.fullName || 'Unassigned',
        orderStatus: o.orderStatus,
        deliveryChargePaise: o.pricing?.deliveryFeePaise || o.deliveryChargeTotalPaise || 0,
        partnerEarningPaise: o.pricing?.deliveryPartnerPayablePaise || o.deliveryEarningPaise || 0,
        settlementStatus: o.deliverySettlementStatus || 'PENDING',
        createdAt: o.createdAt
      })),
      assignmentsCount: assignments.length
    };
  }

  async updateDeliveryChargeConfig({
    mode = 'FIXED',
    defaultFixedRupees = 50,
    baseDistanceKm = 2,
    perKmRupees = 10,
    partnerShareMode = 'FULL_FEE',
    partnerFixedRupees = 50,
    partnerSharePercent = 100,
    additionalAdjustmentsRupees = 0,
    stationCharges = null,
    trainCharges = null,
    reason = '',
    adminUser
  }) {
    const settings = await ensureGlobalSettings();
    const prev = settings.financial.deliveryChargeConfig || {};
    const defaultFixedPaise = Math.max(0, Math.round(Number(defaultFixedRupees || 0) * 100));
    const perKmPaise = Math.max(0, Math.round(Number(perKmRupees || 0) * 100));
    const partnerFixedPaise = Math.max(0, Math.round(Number(partnerFixedRupees || 0) * 100));

    const history = Array.isArray(prev.history) ? [...prev.history] : [];
    history.unshift({
      mode,
      defaultFixedPaise,
      perKmPaise,
      partnerSharePercent: Number(partnerSharePercent ?? 100),
      reason: reason || 'Delivery fee structure update',
      adminName: adminUser?.name || 'Super Admin',
      createdAt: new Date()
    });

    settings.financial.deliveryFeePaise = defaultFixedPaise;
    settings.financial.deliveryPartnerSharePaise = partnerFixedPaise;
    settings.financial.deliveryChargeConfig = {
      ...prev,
      mode,
      defaultFixedPaise,
      baseDistanceKm: Number(baseDistanceKm ?? 2),
      perKmPaise,
      partnerShareMode,
      partnerFixedPaise,
      partnerSharePercent: Math.max(0, Math.min(100, Number(partnerSharePercent ?? 100))),
      additionalAdjustmentsPaise: Math.round(Number(additionalAdjustmentsRupees || 0) * 100),
      stationCharges: Array.isArray(stationCharges) ? stationCharges : (prev.stationCharges || []),
      trainCharges: Array.isArray(trainCharges) ? trainCharges : (prev.trainCharges || []),
      history: history.slice(0, 50)
    };
    settings.markModified('financial.deliveryChargeConfig');
    await settings.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'UPDATE_DELIVERY_CHARGE_CONFIG',
      entity: 'SystemSetting',
      entityId: settings._id,
      newValue: { mode, defaultFixedPaise, partnerShareMode, partnerSharePercent }
    });

    broadcastEvent('finance:updated', { trigger: 'delivery_charge_updated' });
    return settings.financial.deliveryChargeConfig;
  }

  /**
   * MODULE 46: End-to-End Refund Management Workflow
   */
  async getRefundsDashboard({ search = '', status = 'ALL', startDate = '', endDate = '' } = {}) {
    const [refunds, orders, payments] = await Promise.all([
      Refund.find()
        .populate('order', 'orderNumber orderStatus paymentStatus pricing trainNumber deliveryStationCode')
        .populate('customer', 'name phone email')
        .populate('processedBy', 'name role')
        .sort({ createdAt: -1 })
        .lean(),
      Order.find({ paymentStatus: 'PAID' })
        .populate('customer', 'name phone')
        .populate('vendor', 'kitchenName')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Payment.find().lean()
    ]);

    const refundedMap = new Map();
    for (const r of refunds) {
      if (['PENDING', 'APPROVED', 'PROCESSED'].includes(r.status)) {
        const oid = String(r.order?._id || r.order);
        refundedMap.set(oid, (refundedMap.get(oid) || 0) + (r.amountPaise || 0));
      }
    }

    const payByOrder = new Map(payments.map((p) => [String(p.order), p]));
    const eligibleOrders = orders
      .map((o) => {
        const total = o.pricing?.totalPayablePaise || 0;
        const used = refundedMap.get(String(o._id)) || 0;
        const remaining = Math.max(0, total - used);
        return {
          _id: o._id,
          orderNumber: o.orderNumber,
          customerName: o.passengerName || o.customer?.name || 'Passenger',
          vendorName: o.vendor?.kitchenName || 'Kitchen',
          orderStatus: o.orderStatus,
          totalPayablePaise: total,
          alreadyRefundedPaise: used,
          remainingRefundablePaise: remaining,
          paymentGatewayId: payByOrder.get(String(o._id))?.gatewayPaymentId || o.payment?.transactionId || '--'
        };
      })
      .filter((o) => o.remainingRefundablePaise > 0);

    const q = String(search || '').trim().toLowerCase();
    const startObj = startDate ? new Date(startDate) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = endDate ? new Date(endDate) : null;
    if (endObj) endObj.setHours(23, 59, 59, 999);

    const filtered = refunds.filter((r) => {
      if (status && status !== 'ALL' && r.status !== status) return false;
      if (startObj && endObj && !inRange(r.createdAt, startObj, endObj)) return false;
      if (q) {
        return (
          String(r.refundId || '').toLowerCase().includes(q) ||
          String(r.orderNumber || r.order?.orderNumber || '').toLowerCase().includes(q) ||
          String(r.customer?.name || '').toLowerCase().includes(q) ||
          String(r.reason || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return {
      refunds: filtered,
      eligibleOrders,
      summary: {
        totalCount: refunds.length,
        pendingCount: refunds.filter((r) => r.status === 'PENDING').length,
        processedCount: refunds.filter((r) => r.status === 'PROCESSED').length,
        rejectedCount: refunds.filter((r) => r.status === 'REJECTED').length,
        totalRefundedPaise: refunds.filter((r) => r.status === 'PROCESSED').reduce((s, r) => s + (r.amountPaise || 0), 0)
      }
    };
  }

  async createRefundRequest({ orderId, refundType = 'FULL', amountRupees = null, reason = '', adminUser, ipAddress = '' }) {
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      throw Object.assign(new Error('Valid orderId is required.'), { statusCode: 400 });
    }
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      throw Object.assign(new Error('Refund reason is mandatory.'), { statusCode: 400 });
    }

    const order = await Order.findById(orderId);
    if (!order) throw Object.assign(new Error('Order not found.'), { statusCode: 404 });
    if (order.paymentStatus !== 'PAID') {
      throw Object.assign(new Error('Refund ineligible: order payment has not been captured.'), { statusCode: 400 });
    }

    // Duplicate & over-refund guard
    const existingActive = await Refund.find({
      order: order._id,
      status: { $in: ['PENDING', 'APPROVED', 'PROCESSED'] }
    }).lean();

    if (existingActive.some((r) => r.status === 'PENDING')) {
      throw Object.assign(new Error(`Duplicate refund blocked: a PENDING refund already exists for #${order.orderNumber}.`), { statusCode: 409 });
    }

    const totalPaidPaise = order.pricing?.totalPayablePaise || 0;
    const alreadyRefundedPaise = existingActive.reduce((s, r) => s + (r.amountPaise || 0), 0);
    const remainingPaise = Math.max(0, totalPaidPaise - alreadyRefundedPaise);

    if (remainingPaise <= 0) {
      throw Object.assign(new Error(`Order #${order.orderNumber} is already 100% refunded. Duplicate refund prevented.`), { statusCode: 409 });
    }

    const requestedPaise = String(refundType).toUpperCase() === 'FULL'
      ? remainingPaise
      : Math.round(Number(amountRupees || 0) * 100);

    if (!Number.isFinite(requestedPaise) || requestedPaise <= 0) {
      throw Object.assign(new Error('Refund amount must be greater than ₹0.00.'), { statusCode: 400 });
    }
    if (requestedPaise > remainingPaise) {
      throw Object.assign(new Error(`Refund ₹${(requestedPaise / 100).toFixed(2)} exceeds remaining refundable ₹${(remainingPaise / 100).toFixed(2)}.`), { statusCode: 400 });
    }

    const payment = await Payment.findOne({ order: order._id });
    const refundId = `RFD-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const refund = await Refund.create({
      refundId,
      order: order._id,
      orderNumber: order.orderNumber,
      payment: payment?._id,
      customer: order.customer,
      refundType: requestedPaise >= totalPaidPaise ? 'FULL' : 'PARTIAL',
      amountPaise: requestedPaise,
      reason: cleanReason,
      status: 'PENDING',
      eligibilityChecked: true,
      eligibilityNote: `Verified PAID order (₹${(totalPaidPaise / 100).toFixed(2)}), remaining eligible ₹${(remainingPaise / 100).toFixed(2)}.`,
      auditLog: [{
        action: 'REFUND_REQUESTED',
        actorName: adminUser?.name || 'Admin',
        actorId: adminUser?._id,
        timestamp: new Date(),
        note: `Initiated ${requestedPaise >= totalPaidPaise ? 'FULL' : 'PARTIAL'} refund request of ₹${(requestedPaise / 100).toFixed(2)}: ${cleanReason}`
      }]
    });

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'CREATE_REFUND_REQUEST',
      entity: 'Refund',
      entityId: refund._id,
      newValue: { refundId, orderNumber: order.orderNumber, amountPaise: requestedPaise, reason: cleanReason },
      ipAddress
    });

    broadcastEvent('finance:updated', { trigger: 'refund_created', refundId });
    return refund;
  }

  async approveAndProcessRefund({ refundId, refundReference = '', refundProofBase64 = '', refundProofName = '', notes = '', adminUser, ipAddress = '' }) {
    const cleanRef = String(refundReference || '').trim();
    if (!cleanRef || cleanRef.length < 4) {
      throw Object.assign(new Error('Authentic gateway/bank refund reference ID is required (min 4 characters).'), { statusCode: 400 });
    }

    const refund = await Refund.findById(refundId);
    if (!refund) throw Object.assign(new Error('Refund record not found.'), { statusCode: 404 });
    if (refund.status === 'PROCESSED') {
      throw Object.assign(new Error('Duplicate refund execution blocked: this refund is already PROCESSED.'), { statusCode: 409 });
    }
    if (refund.status === 'REJECTED') {
      throw Object.assign(new Error('Cannot process a previously REJECTED refund request.'), { statusCode: 400 });
    }

    const order = await Order.findById(refund.order);
    if (!order) throw Object.assign(new Error('Associated order not found.'), { statusCode: 404 });

    let proofUrl = '';
    if (refundProofBase64 && String(refundProofBase64).startsWith('data:')) {
      const up = await uploadBase64ToCloudinary(refundProofBase64, {
        folder: 'pavitra-jain-meals/refunds',
        filename: refundProofName || `refund-${refund.refundId}`
      });
      proofUrl = up.url;
    }

    const payment = await Payment.findOne({ order: order._id });
    if (payment) {
      const newRefunded = (payment.refundedAmountPaise || 0) + refund.amountPaise;
      payment.refundedAmountPaise = newRefunded;
      if (newRefunded >= payment.amountPaise) {
        payment.status = 'REFUNDED';
        payment.refundStatus = 'REFUNDED';
      } else {
        payment.status = 'PARTIALLY_REFUNDED';
        payment.refundStatus = 'PARTIALLY_REFUNDED';
      }
      await payment.save();
    }

    const journalRes = await commissionEngine.recordRefundLedgers(order, refund, adminUser);

    refund.status = 'PROCESSED';
    refund.gatewayRefundId = cleanRef;
    refund.refundReference = cleanRef;
    if (proofUrl) {
      refund.refundProofUrl = proofUrl;
      refund.refundProofFilename = refundProofName;
    }
    refund.processedBy = adminUser?._id;
    refund.processedAt = new Date();
    refund.auditLog.push({
      action: 'REFUND_APPROVED_AND_PROCESSED',
      actorName: adminUser?.name || 'Super Admin',
      actorId: adminUser?._id,
      timestamp: new Date(),
      note: `${notes || 'Refund disbursed'}. Ref: ${cleanRef} | Journal: ${journalRes?.journalId || 'N/A'}`
    });
    await refund.save();

    const totalRefundedOnOrder = (await Refund.find({ order: order._id, status: 'PROCESSED' }).lean())
      .reduce((s, r) => s + (r.amountPaise || 0), 0);

    order.refund = {
      amountPaise: totalRefundedOnOrder,
      reason: refund.reason,
      processedAt: new Date()
    };
    if (totalRefundedOnOrder >= (order.pricing?.totalPayablePaise || 0)) {
      order.orderStatus = 'REFUNDED';
      order.paymentStatus = 'REFUNDED';
    }
    await order.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'APPROVE_PROCESS_REFUND',
      entity: 'Refund',
      entityId: refund._id,
      newValue: {
        refundId: refund.refundId,
        orderNumber: order.orderNumber,
        amountPaise: refund.amountPaise,
        refundReference: cleanRef,
        journalId: journalRes?.journalId
      },
      ipAddress
    });

    if (order.customer) {
      await Notification.create({
        recipient: order.customer,
        role: 'CUSTOMER',
        type: 'SUCCESS',
        title: 'Refund Processed',
        message: `Your refund of ₹${(refund.amountPaise / 100).toFixed(2)} for Order #${order.orderNumber} has been processed (Ref: ${cleanRef}).`,
        orderId: order._id
      }).catch(() => {});
    }

    notifyOrderChange(order, 'order_updated');
    broadcastEvent('REFUND_COMPLETED', {
      refundId: refund.refundId,
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      vendorId: String(order.vendor),
      amountPaise: refund.amountPaise,
      refundReference: cleanRef
    });
    broadcastEvent('finance:updated', { trigger: 'refund_processed', refundId: refund.refundId });
    broadcastEvent('finance:ledger:posted', { referenceId: refund.refundId, type: 'REFUND' });

    return { refund, journalId: journalRes?.journalId || null };
  }

  async rejectRefundRequest({ refundId, rejectionReason = '', adminUser, ipAddress = '' }) {
    const cleanReason = String(rejectionReason || '').trim();
    if (!cleanReason) throw Object.assign(new Error('Rejection reason is mandatory.'), { statusCode: 400 });

    const refund = await Refund.findById(refundId);
    if (!refund) throw Object.assign(new Error('Refund record not found.'), { statusCode: 404 });
    if (refund.status === 'PROCESSED') {
      throw Object.assign(new Error('Cannot reject an already PROCESSED refund.'), { statusCode: 400 });
    }

    refund.status = 'REJECTED';
    refund.rejectionReason = cleanReason;
    refund.processedBy = adminUser?._id;
    refund.processedAt = new Date();
    refund.auditLog.push({
      action: 'REFUND_REJECTED',
      actorName: adminUser?.name || 'Super Admin',
      actorId: adminUser?._id,
      timestamp: new Date(),
      note: cleanReason
    });
    await refund.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'REJECT_REFUND',
      entity: 'Refund',
      entityId: refund._id,
      newValue: { refundId: refund.refundId, rejectionReason: cleanReason },
      ipAddress
    });

    broadcastEvent('finance:updated', { trigger: 'refund_rejected', refundId: refund.refundId });
    return refund;
  }

  /**
   * MODULE 47: GST & Tax Management
   */
  async getGstTaxDashboard({ period = 'all', startDate = '', endDate = '' } = {}) {
    const { start, end } = resolvePeriodRange(period, startDate, endDate);
    const [settings, orders, taxLedgers] = await Promise.all([
      ensureGlobalSettings(),
      Order.find({ paymentStatus: 'PAID' }).populate('vendor', 'kitchenName ownerName fssaiNumber').sort({ createdAt: -1 }).lean(),
      Ledger.find({ $or: [{ entryType: 'TAX_GST' }, { ledgerAccount: 'TAX' }] }).sort({ createdAt: -1 }).limit(200).lean()
    ]);

    const tCfg = settings.financial?.taxConfig || {
      gstEnabled: (settings.financial?.gstPercent ?? 0) > 0,
      gstinNumber: '',
      stateCode: '',
      foodGstPercent: 0,
      platformFeeGstPercent: settings.financial?.gstPercent ?? 0,
      commissionGstPercent: settings.financial?.gstPercent ?? 0,
      deliveryGstPercent: 0,
      taxBasis: 'EXCLUSIVE',
      sacCode: '998315',
      history: []
    };

    const filteredOrders = orders.filter((o) => inRange(o.createdAt, start, end));
    let totalTaxCollectedPaise = 0;
    let totalTaxableBasePaise = 0;
    const vendorMap = new Map();
    const monthlyMap = new Map();
    const annualMap = new Map();

    for (const o of filteredOrders) {
      const taxP = o.pricing?.taxPaise || 0;
      const commBaseP = (o.pricing?.platformCommissionPaise || 0) + (o.pricing?.platformFeePaise || 0);
      totalTaxCollectedPaise += taxP;
      totalTaxableBasePaise += commBaseP;

      const vId = String(o.vendor?._id || o.vendor || 'UNKNOWN');
      if (!vendorMap.has(vId)) {
        vendorMap.set(vId, {
          vendorId: vId,
          kitchenName: o.vendor?.kitchenName || 'Kitchen',
          ordersCount: 0,
          foodSalesPaise: 0,
          commissionPaise: 0,
          taxCollectedPaise: 0
        });
      }
      const vr = vendorMap.get(vId);
      vr.ordersCount += 1;
      vr.foodSalesPaise += o.pricing?.foodSubtotalPaise || 0;
      vr.commissionPaise += o.pricing?.platformCommissionPaise || 0;
      vr.taxCollectedPaise += taxP;

      const dt = new Date(o.createdAt);
      const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const yKey = `${dt.getFullYear()}`;
      if (!monthlyMap.has(mKey)) monthlyMap.set(mKey, { period: mKey, ordersCount: 0, taxableBasePaise: 0, taxCollectedPaise: 0 });
      if (!annualMap.has(yKey)) annualMap.set(yKey, { period: yKey, ordersCount: 0, taxableBasePaise: 0, taxCollectedPaise: 0 });
      monthlyMap.get(mKey).ordersCount += 1;
      monthlyMap.get(mKey).taxableBasePaise += commBaseP;
      monthlyMap.get(mKey).taxCollectedPaise += taxP;
      annualMap.get(yKey).ordersCount += 1;
      annualMap.get(yKey).taxableBasePaise += commBaseP;
      annualMap.get(yKey).taxCollectedPaise += taxP;
    }

    return {
      config: tCfg,
      summary: {
        totalTaxCollectedPaise,
        outputTaxPaise: totalTaxCollectedPaise,
        inputTaxCreditPaise: 0,
        totalTaxableBasePaise,
        ordersCount: filteredOrders.length
      },
      vendorTaxSummary: Array.from(vendorMap.values()),
      monthlySummary: Array.from(monthlyMap.values()).sort((a, b) => b.period.localeCompare(a.period)),
      annualSummary: Array.from(annualMap.values()).sort((a, b) => b.period.localeCompare(a.period)),
      taxTransactions: filteredOrders.slice(0, 100).map((o) => ({
        orderNumber: o.orderNumber,
        vendorName: o.vendor?.kitchenName || 'Kitchen',
        foodSubtotalPaise: o.pricing?.foodSubtotalPaise || 0,
        serviceFeeBasePaise: (o.pricing?.platformCommissionPaise || 0) + (o.pricing?.platformFeePaise || 0),
        taxPaise: o.pricing?.taxPaise || 0,
        createdAt: o.createdAt
      })),
      taxLedgers
    };
  }

  async updateGstTaxConfig({
    gstEnabled = false,
    gstinNumber = '',
    stateCode = '',
    foodGstPercent = 0,
    platformFeeGstPercent = 0,
    commissionGstPercent = 0,
    deliveryGstPercent = 0,
    taxBasis = 'EXCLUSIVE',
    sacCode = '998315',
    reason = '',
    adminUser
  }) {
    const settings = await ensureGlobalSettings();
    const prev = settings.financial.taxConfig || {};
    const history = Array.isArray(prev.history) ? [...prev.history] : [];
    history.unshift({
      gstEnabled: Boolean(gstEnabled),
      foodGstPercent: Number(foodGstPercent || 0),
      platformFeeGstPercent: Number(platformFeeGstPercent || 0),
      commissionGstPercent: Number(commissionGstPercent || 0),
      deliveryGstPercent: Number(deliveryGstPercent || 0),
      reason: reason || 'GST & Tax configuration update',
      adminName: adminUser?.name || 'Super Admin',
      createdAt: new Date()
    });

    settings.financial.gstPercent = Boolean(gstEnabled) ? Number(commissionGstPercent || platformFeeGstPercent || 0) : 0;
    settings.financial.taxConfig = {
      gstEnabled: Boolean(gstEnabled),
      gstinNumber: String(gstinNumber || '').trim().toUpperCase(),
      stateCode: String(stateCode || '').trim().toUpperCase(),
      foodGstPercent: Math.max(0, Math.min(28, Number(foodGstPercent || 0))),
      platformFeeGstPercent: Math.max(0, Math.min(28, Number(platformFeeGstPercent || 0))),
      commissionGstPercent: Math.max(0, Math.min(28, Number(commissionGstPercent || 0))),
      deliveryGstPercent: Math.max(0, Math.min(28, Number(deliveryGstPercent || 0))),
      taxBasis,
      sacCode: sacCode || '998315',
      effectiveFrom: new Date(),
      history: history.slice(0, 50)
    };
    settings.markModified('financial.taxConfig');
    await settings.save();

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'UPDATE_GST_TAX_CONFIG',
      entity: 'SystemSetting',
      entityId: settings._id,
      newValue: settings.financial.taxConfig
    });

    broadcastEvent('finance:updated', { trigger: 'tax_config_updated' });
    return settings.financial.taxConfig;
  }

  /**
   * MODULE 48: Settlements & Automatic/Manual Financial Reconciliation
   */
  async getReconciliationDashboard({ classification = 'ALL', search = '' } = {}) {
    const [orders, payments, commTxns, refunds, manualRecords] = await Promise.all([
      Order.find().populate('vendor', 'kitchenName').sort({ createdAt: -1 }).lean(),
      Payment.find().sort({ createdAt: -1 }).lean(),
      CommissionTransaction.find().lean(),
      Refund.find().lean(),
      ReconciliationRecord.find().sort({ updatedAt: -1 }).lean()
    ]);

    const payByOrder = new Map();
    const dupGatewayIds = new Set();
    const seenGatewayIds = new Map();

    for (const p of payments) {
      const oKey = String(p.order);
      if (!payByOrder.has(oKey)) payByOrder.set(oKey, []);
      payByOrder.get(oKey).push(p);
      if (p.gatewayPaymentId) {
        if (seenGatewayIds.has(p.gatewayPaymentId)) dupGatewayIds.add(p.gatewayPaymentId);
        seenGatewayIds.set(p.gatewayPaymentId, (seenGatewayIds.get(p.gatewayPaymentId) || 0) + 1);
      }
    }

    const commByOrder = new Map(commTxns.map((c) => [String(c.order), c]));
    const refundByOrder = new Map();
    for (const r of refunds) {
      const k = String(r.order);
      refundByOrder.set(k, (refundByOrder.get(k) || 0) + (r.status === 'PROCESSED' ? r.amountPaise : 0));
    }
    const manualByOrder = new Map(manualRecords.map((m) => [String(m.order), m]));

    const rows = [];
    for (const o of orders) {
      const oid = String(o._id);
      const orderPays = payByOrder.get(oid) || [];
      const primaryPay = orderPays[0] || null;
      const expectedPaise = o.pricing?.totalPayablePaise || 0;
      const observedPaise = primaryPay ? primaryPay.amountPaise : (o.paymentStatus === 'PAID' ? expectedPaise : 0);
      const manual = manualByOrder.get(oid);

      let autoClass = 'MATCHED';
      let discrepancyPaise = observedPaise - expectedPaise;
      let details = 'Order pricing, gateway capture, and settlement state aligned.';

      if (orderPays.length > 1 || (primaryPay?.gatewayPaymentId && dupGatewayIds.has(primaryPay.gatewayPaymentId))) {
        autoClass = 'DUPLICATE';
        details = 'Multiple payment rows or duplicate gateway payment reference detected.';
      } else if (o.paymentStatus === 'PAID' && !primaryPay) {
        autoClass = 'UNMATCHED';
        details = 'Paid order has no corresponding Payment gateway document.';
      } else if (primaryPay && Math.abs(primaryPay.amountPaise - expectedPaise) > 0) {
        autoClass = 'AMOUNT_DISCREPANCY';
        details = `Order total ₹${(expectedPaise / 100).toFixed(2)} != Gateway ₹${(primaryPay.amountPaise / 100).toFixed(2)}.`;
      } else if (o.orderStatus === 'DELIVERED' && o.paymentStatus === 'PAID' && (o.vendorSettlementStatus !== 'SETTLED' || (o.deliveryPartner && o.deliverySettlementStatus !== 'SETTLED'))) {
        autoClass = 'MISSING_SETTLEMENT';
        details = `Delivered order pending settlement (${o.vendorSettlementStatus || 'PENDING'} vendor / ${o.deliverySettlementStatus || 'PENDING'} fleet).`;
      }

      const commDoc = commByOrder.get(oid);
      const refundedPaise = refundByOrder.get(oid) || 0;

      rows.push({
        orderId: o._id,
        orderNumber: o.orderNumber,
        vendorName: o.vendor?.kitchenName || 'Kitchen',
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        paymentId: primaryPay?._id || null,
        gatewayReference: primaryPay?.gatewayPaymentId || o.payment?.transactionId || '--',
        expectedAmountPaise: expectedPaise,
        observedAmountPaise: primaryPay?.amountPaise ?? 0,
        discrepancyPaise,
        commissionRecorded: Boolean(commDoc),
        vendorSettlementStatus: o.vendorSettlementStatus || 'PENDING',
        deliverySettlementStatus: o.deliverySettlementStatus || 'PENDING',
        refundedPaise,
        classification: autoClass,
        resolutionStatus: manual?.resolutionStatus || (autoClass === 'MATCHED' ? 'MATCHED' : 'OPEN'),
        bankStatementRef: manual?.bankStatementRef || '',
        resolutionNotes: manual?.resolutionNotes || details,
        resolvedByName: manual?.resolvedByName || null,
        resolvedAt: manual?.resolvedAt || null,
        createdAt: o.createdAt
      });
    }

    const q = String(search || '').trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (classification && classification !== 'ALL' && r.classification !== classification) return false;
      if (q) {
        return (
          String(r.orderNumber).toLowerCase().includes(q) ||
          String(r.gatewayReference).toLowerCase().includes(q) ||
          String(r.vendorName).toLowerCase().includes(q)
        );
      }
      return true;
    });

    return {
      records: filtered,
      summary: {
        totalAudited: rows.length,
        matched: rows.filter((r) => r.classification === 'MATCHED').length,
        unmatched: rows.filter((r) => r.classification === 'UNMATCHED').length,
        duplicate: rows.filter((r) => r.classification === 'DUPLICATE').length,
        missingSettlement: rows.filter((r) => r.classification === 'MISSING_SETTLEMENT').length,
        amountDiscrepancy: rows.filter((r) => r.classification === 'AMOUNT_DISCREPANCY').length,
        manuallyReconciled: rows.filter((r) => r.resolutionStatus === 'MANUALLY_RECONCILED').length
      }
    };
  }

  async resolveReconciliationItem({ orderId, paymentId = null, classification = 'UNMATCHED', bankStatementRef = '', resolutionStatus = 'MANUALLY_RECONCILED', resolutionNotes = '', expectedAmountPaise = 0, observedAmountPaise = 0, adjustmentAmountRupees = 0, adminUser, ipAddress = '' }) {
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      throw Object.assign(new Error('Valid orderId is required.'), { statusCode: 400 });
    }
    const order = await Order.findById(orderId);
    if (!order) throw Object.assign(new Error('Order not found.'), { statusCode: 404 });

    const recId = `REC-${order.orderNumber}-${Date.now().toString().slice(-4)}`;
    const adjPaise = Math.round(Number(adjustmentAmountRupees || 0) * 100);

    const record = await ReconciliationRecord.findOneAndUpdate(
      { order: order._id },
      {
        $setOnInsert: { reconciliationId: recId, order: order._id, orderNumber: order.orderNumber },
        $set: {
          payment: paymentId || undefined,
          classification,
          bankStatementRef: String(bankStatementRef || '').trim(),
          expectedAmountPaise: Number(expectedAmountPaise || order.pricing?.totalPayablePaise || 0),
          observedAmountPaise: Number(observedAmountPaise || 0),
          discrepancyPaise: Number(observedAmountPaise || 0) - Number(expectedAmountPaise || 0),
          resolutionStatus,
          resolutionNotes: resolutionNotes || 'Manually reconciled by Super Admin',
          resolvedBy: adminUser?._id,
          resolvedByName: adminUser?.name || 'Super Admin',
          resolvedAt: new Date()
        },
        $push: {
          auditTrail: {
            action: resolutionStatus,
            actorName: adminUser?.name || 'Super Admin',
            actorId: adminUser?._id,
            timestamp: new Date(),
            note: `${resolutionNotes || ''} | Bank Ref: ${bankStatementRef || 'N/A'}`
          }
        }
      },
      { upsert: true, new: true }
    );

    if (adjPaise > 0) {
      await commissionEngine.postBalancedJournal({
        referenceType: 'RECONCILIATION',
        referenceId: order.orderNumber,
        adminUser,
        entries: [
          {
            entryType: 'ADJUSTMENT',
            ledgerAccount: 'BANK',
            accountName: 'Bank Reconciliation Adjustment',
            direction: 'DEBIT',
            amountPaise: adjPaise,
            partyType: 'PLATFORM',
            partyId: 'PLATFORM_MAIN',
            description: `Reconciliation bank adjustment for #${order.orderNumber} (Ref: ${bankStatementRef})`
          },
          {
            entryType: 'ADJUSTMENT',
            ledgerAccount: 'GENERAL',
            accountName: 'Reconciliation Suspense Clearing',
            direction: 'CREDIT',
            amountPaise: adjPaise,
            partyType: 'PLATFORM',
            partyId: 'PLATFORM_MAIN',
            description: `Reconciliation suspense cleared for #${order.orderNumber} (${resolutionNotes})`
          }
        ]
      });
    }

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'MANUAL_RECONCILIATION_APPROVAL',
      entity: 'ReconciliationRecord',
      entityId: record._id,
      newValue: { orderNumber: order.orderNumber, bankStatementRef, resolutionStatus, adjustmentAmountPaise: adjPaise },
      ipAddress
    });

    broadcastEvent('finance:reconciliation:updated', { orderNumber: order.orderNumber, resolutionStatus });
    broadcastEvent('finance:updated', { trigger: 'reconciliation_resolved' });
    return record;
  }

  /**
   * MODULE 49: Double-Entry General & Sub-Ledgers + Controlled Journal Reversals
   */
  async getLedgersDashboard({ account = 'ALL', entryType = 'ALL', search = '', startDate = '', endDate = '', page = 1, limit = 100 } = {}) {
    const startObj = startDate ? new Date(startDate) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = endDate ? new Date(endDate) : null;
    if (endObj) endObj.setHours(23, 59, 59, 999);

    const rawLedgers = await Ledger.find().sort({ createdAt: -1 }).lean();
    const q = String(search || '').trim().toLowerCase();

    const normalized = rawLedgers.map((l) => ({
      ...l,
      ledgerAccount: inferLedgerAccount(l)
    }));

    const accountSummaryMap = new Map();
    const accounts = ['GENERAL', 'CASH', 'BANK', 'VENDOR', 'FLEET', 'CUSTOMER_REFUND', 'PLATFORM_REVENUE', 'COMMISSION', 'TAX'];
    for (const acc of accounts) {
      accountSummaryMap.set(acc, { account: acc, debitPaise: 0, creditPaise: 0, count: 0 });
    }

    for (const row of normalized) {
      const accKey = accounts.includes(row.ledgerAccount) ? row.ledgerAccount : 'GENERAL';
      const bucket = accountSummaryMap.get(accKey);
      bucket.count += 1;
      if (row.direction === 'DEBIT') bucket.debitPaise += row.amountPaise || 0;
      else bucket.creditPaise += row.amountPaise || 0;
    }

    const filtered = normalized.filter((l) => {
      if (account && account !== 'ALL' && l.ledgerAccount !== account) return false;
      if (entryType && entryType !== 'ALL' && l.entryType !== entryType) return false;
      if (startObj && endObj && !inRange(l.createdAt, startObj, endObj)) return false;
      if (q) {
        return (
          String(l.journalId || '').toLowerCase().includes(q) ||
          String(l.referenceId || '').toLowerCase().includes(q) ||
          String(l.description || '').toLowerCase().includes(q) ||
          String(l.entryType || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    // Strict balanced journal totals (all rows with journalId vs overall ledger stream)
    const journalRows = filtered.filter((l) => Boolean(l.journalId));
    const journalDebitsPaise = journalRows.filter((l) => l.direction === 'DEBIT').reduce((s, l) => s + (l.amountPaise || 0), 0);
    const journalCreditsPaise = journalRows.filter((l) => l.direction === 'CREDIT').reduce((s, l) => s + (l.amountPaise || 0), 0);

    const totalDebitsPaise = filtered.filter((l) => l.direction === 'DEBIT').reduce((s, l) => s + (l.amountPaise || 0), 0);
    const totalCreditsPaise = filtered.filter((l) => l.direction === 'CREDIT').reduce((s, l) => s + (l.amountPaise || 0), 0);

    const totalRecords = filtered.length;
    const lim = Math.max(10, Number(limit || 100));
    const pNum = Math.max(1, Number(page || 1));
    const pageRows = filtered.slice((pNum - 1) * lim, pNum * lim);

    return {
      ledgers: pageRows,
      pagination: { page: pNum, limit: lim, totalRecords, totalPages: Math.max(1, Math.ceil(totalRecords / lim)) },
      trialBalance: {
        totalDebitsPaise,
        totalCreditsPaise,
        journalDebitsPaise,
        journalCreditsPaise,
        isDoubleEntryBalanced: journalDebitsPaise === journalCreditsPaise,
        accountSummary: Array.from(accountSummaryMap.values())
      }
    };
  }

  async reverseLedgerJournal({ journalId, reason = '', adminUser, ipAddress = '' }) {
    const cleanId = String(journalId || '').trim();
    if (!cleanId) throw Object.assign(new Error('journalId is required for controlled reversal.'), { statusCode: 400 });
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) throw Object.assign(new Error('Reversal reason is mandatory.'), { statusCode: 400 });

    const existingReversal = await Ledger.findOne({ reversedJournalId: cleanId }).lean();
    if (existingReversal) {
      throw Object.assign(new Error(`Journal ${cleanId} has already been reversed by ${existingReversal.journalId}.`), { statusCode: 409 });
    }

    const originalEntries = await Ledger.find({ journalId: cleanId }).lean();
    if (originalEntries.length === 0) {
      throw Object.assign(new Error(`Journal ${cleanId} not found.`), { statusCode: 404 });
    }

    const reversedEntries = originalEntries.map((orig) => ({
      entryType: 'REVERSAL',
      ledgerAccount: orig.ledgerAccount || inferLedgerAccount(orig),
      accountName: orig.accountName || orig.entryType,
      direction: orig.direction === 'DEBIT' ? 'CREDIT' : 'DEBIT',
      amountPaise: orig.amountPaise,
      partyType: orig.partyType,
      partyId: orig.partyId,
      description: `Reversal of ${cleanId}: ${cleanReason} (${orig.description})`
    }));

    const res = await commissionEngine.postBalancedJournal({
      entries: reversedEntries,
      referenceType: 'ADJUSTMENT',
      referenceId: cleanId,
      description: `Controlled reversal of ${cleanId}`,
      adminUser,
      isReversal: true,
      reversedJournalId: cleanId
    });

    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'REVERSE_LEDGER_JOURNAL',
      entity: 'Ledger',
      entityId: cleanId,
      newValue: { reversedJournalId: cleanId, reversalJournalId: res.journalId, reason: cleanReason },
      ipAddress
    });

    broadcastEvent('finance:ledger:posted', { journalId: res.journalId, isReversal: true });
    broadcastEvent('finance:updated', { trigger: 'ledger_reversal', journalId: res.journalId });
    return res;
  }
}

export const financeService = new FinanceService();
