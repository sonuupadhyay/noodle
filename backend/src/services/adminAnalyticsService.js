import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Vendor } from '../models/Vendor.js';
import { User } from '../models/User.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { FoodItem } from '../models/FoodItem.js';

// Indian Standard Time (IST) offset in milliseconds (UTC +05:30)
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Calculates start and end Date objects in consistent business timezone (IST)
 */
export function calculateDateRange(range = 'last30days', customStart, customEnd) {
  const now = new Date();
  let startDate = new Date();
  let endDate = new Date();
  let granularity = 'day';

  switch (range) {
    case 'today': {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
      granularity = 'hour';
      break;
    }
    case 'yesterday': {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      endDate.setDate(endDate.getDate() - 1);
      endDate.setHours(23, 59, 59, 999);
      granularity = 'hour';
      break;
    }
    case 'thisWeek': {
      startDate = new Date();
      const day = startDate.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      startDate.setDate(startDate.getDate() + diffToMonday);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      granularity = 'day';
      break;
    }
    case 'last7days': {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      granularity = 'day';
      break;
    }
    case 'thisMonth': {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      endDate = new Date();
      granularity = 'day';
      break;
    }
    case 'last30days': {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      granularity = 'day';
      break;
    }
    case 'thisYear': {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      endDate = new Date();
      granularity = 'month';
      break;
    }
    case 'custom': {
      if (customStart) {
        startDate = new Date(customStart);
        startDate.setHours(0, 0, 0, 0);
      } else {
        startDate.setDate(startDate.getDate() - 30);
      }
      if (customEnd) {
        endDate = new Date(customEnd);
        endDate.setHours(23, 59, 59, 999);
      } else {
        endDate = new Date();
      }
      const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
      if (daysDiff <= 2) granularity = 'hour';
      else if (daysDiff <= 62) granularity = 'day';
      else granularity = 'month';
      break;
    }
    default: {
      startDate.setDate(startDate.getDate() - 30);
      granularity = 'day';
      break;
    }
  }

  return { startDate, endDate, granularity, range };
}

/**
 * 1. Overview Analytics & Combined KPIs
 */
export async function getOverviewAnalytics({ range, customStart, customEnd, vendorId }) {
  const { startDate, endDate, granularity } = calculateDateRange(range, customStart, customEnd);

  const orderMatch = {
    createdAt: { $gte: startDate, $lte: endDate }
  };
  if (vendorId && mongoose.Types.ObjectId.isValid(vendorId)) {
    orderMatch.vendor = new mongoose.Types.ObjectId(vendorId);
  }

  const [
    ordersInRange,
    totalCustomers,
    totalVendors,
    pendingVendors,
    approvedVendors,
    activeKitchens,
    totalDeliveryPartners,
    onlineDeliveryPartners
  ] = await Promise.all([
    Order.find(orderMatch).select('pricing orderStatus paymentStatus deliveryStationCode deliveryStationName createdAt vendor').lean(),
    User.countDocuments({ role: 'CUSTOMER' }),
    Vendor.countDocuments(),
    Vendor.countDocuments({ status: { $in: ['PENDING_VERIFICATION', 'UNDER_REVIEW'] } }),
    Vendor.countDocuments({ status: 'APPROVED' }),
    Vendor.countDocuments({ status: 'APPROVED', 'operatingHours.isOpen': true }),
    DeliveryPartner.countDocuments(),
    DeliveryPartner.countDocuments({ isOnline: true, status: 'APPROVED' })
  ]);

  let grossOrderValuePaise = 0;
  let platformCommissionPaise = 0;
  let vendorPayablesPaise = 0;
  let deliveryPayablesPaise = 0;
  let refundsPaise = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let pendingOrders = 0;
  let liveDeliveries = 0;

  const timeSeriesMap = {};
  const stationMap = {};

  ordersInRange.forEach((ord) => {
    const isPaid = ord.paymentStatus === 'PAID';
    const isDelivered = ord.orderStatus === 'DELIVERED';
    const isCancelled = ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(ord.orderStatus);
    const isLive = ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'].includes(ord.orderStatus);
    const isPending = ['ORDER_PLACED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP'].includes(ord.orderStatus);

    if (isDelivered) completedOrders += 1;
    if (isCancelled) cancelledOrders += 1;
    if (isLive) liveDeliveries += 1;
    if (isPending) pendingOrders += 1;

    if (isPaid || isDelivered) {
      grossOrderValuePaise += ord.pricing?.totalPayablePaise || 0;
      platformCommissionPaise += ord.pricing?.platformCommissionPaise || 0;
      vendorPayablesPaise += ord.pricing?.vendorPayablePaise || 0;
      deliveryPayablesPaise += ord.pricing?.deliveryPartnerPayablePaise || 0;
    }
    if (ord.orderStatus === 'REFUNDED') {
      refundsPaise += ord.pricing?.totalPayablePaise || 0;
    }

    // Time series key
    const d = new Date(ord.createdAt);
    let key;
    if (granularity === 'hour') {
      key = `${d.getHours().toString().padStart(2, '0')}:00`;
    } else if (granularity === 'month') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      key = `${months[d.getMonth()]} ${d.getFullYear()}`;
    } else {
      key = d.toISOString().slice(0, 10);
    }

    if (!timeSeriesMap[key]) {
      timeSeriesMap[key] = { label: key, orders: 0, sales: 0, commission: 0 };
    }
    timeSeriesMap[key].orders += 1;
    if (isPaid || isDelivered) {
      timeSeriesMap[key].sales += (ord.pricing?.totalPayablePaise || 0) / 100;
      timeSeriesMap[key].commission += (ord.pricing?.platformCommissionPaise || 0) / 100;
    }

    // Station map
    const stn = ord.deliveryStationCode || 'OTHER';
    if (!stationMap[stn]) {
      stationMap[stn] = { station: stn, name: ord.deliveryStationName || stn, count: 0, revenue: 0 };
    }
    stationMap[stn].count += 1;
    if (isPaid || isDelivered) {
      stationMap[stn].revenue += (ord.pricing?.totalPayablePaise || 0) / 100;
    }
  });

  const chartSeries = Object.values(timeSeriesMap).sort((a, b) => a.label.localeCompare(b.label));
  const stationSeries = Object.values(stationMap).sort((a, b) => b.count - a.count).slice(0, 8);

  const averageOrderValuePaise = completedOrders > 0 ? Math.round(grossOrderValuePaise / completedOrders) : 0;

  return {
    dateRange: {
      range,
      startDate,
      endDate,
      granularity
    },
    kpis: {
      grossOrderValuePaise,
      netPlatformRevenuePaise: platformCommissionPaise - refundsPaise,
      platformCommissionPaise,
      vendorPayablesPaise,
      deliveryPayablesPaise,
      totalOrders: ordersInRange.length,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      liveDeliveries,
      averageOrderValuePaise,
      totalCustomers,
      totalVendors,
      pendingVendors,
      approvedVendors,
      activeKitchens,
      totalDeliveryPartners,
      onlineDeliveryPartners
    },
    charts: {
      salesAndOrdersTrend: chartSeries,
      stationDistribution: stationSeries
    }
  };
}

/**
 * 2. Vendor Registration Analytics & Excel-Style Records
 */
export async function getVendorRegistrationAnalytics({
  range,
  customStart,
  customEnd,
  search = '',
  status = 'ALL',
  city = 'ALL',
  page = 1,
  limit = 20,
  sortField = 'createdAt',
  sortOrder = 'desc'
}) {
  const { startDate, endDate, granularity } = calculateDateRange(range, customStart, customEnd);

  // 1. All-time and Period KPI Counts
  const [
    totalRegisteredVendors,
    newRegistrationsInPeriod,
    approvedVendors,
    pendingApprovals,
    rejectedApplications,
    suspendedVendors,
    activeVendors
  ] = await Promise.all([
    Vendor.countDocuments(),
    Vendor.countDocuments({ createdAt: { $gte: startDate, $lte: endDate } }),
    Vendor.countDocuments({ status: 'APPROVED' }),
    Vendor.countDocuments({ status: { $in: ['PENDING_VERIFICATION', 'UNDER_REVIEW'] } }),
    Vendor.countDocuments({ status: 'REJECTED' }),
    Vendor.countDocuments({ status: 'SUSPENDED' }),
    Vendor.countDocuments({ status: 'APPROVED', 'operatingHours.isOpen': true })
  ]);

  // 2. Trend Graph Buckets based on granularity
  const periodVendors = await Vendor.find({
    createdAt: { $gte: startDate, $lte: endDate }
  }).select('createdAt status').lean();

  const trendMap = {};

  if (granularity === 'hour') {
    for (let h = 0; h < 24; h++) {
      const label = `${h.toString().padStart(2, '0')}:00`;
      trendMap[label] = { label, registrations: 0, approved: 0 };
    }
  } else if (granularity === 'month') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    months.forEach((m) => {
      trendMap[m] = { label: m, registrations: 0, approved: 0 };
    });
  }

  periodVendors.forEach((v) => {
    const d = new Date(v.createdAt);
    let key;
    if (granularity === 'hour') {
      key = `${d.getHours().toString().padStart(2, '0')}:00`;
    } else if (granularity === 'month') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      key = months[d.getMonth()];
    } else {
      key = d.toISOString().slice(0, 10);
    }

    if (!trendMap[key]) {
      trendMap[key] = { label: key, registrations: 0, approved: 0 };
    }
    trendMap[key].registrations += 1;
    if (v.status === 'APPROVED') {
      trendMap[key].approved += 1;
    }
  });

  const registrationTrend = Object.values(trendMap).sort((a, b) => a.label.localeCompare(b.label));

  // 3. Tabular Vendor Records with Order & Sales Aggregation
  const query = {};
  if (status && status !== 'ALL') {
    query.status = status;
  }
  if (city && city !== 'ALL') {
    query['address.city'] = new RegExp(city, 'i');
  }

  // Text search on kitchenName, ownerName, fssaiNumber
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { kitchenName: regex },
      { ownerName: regex },
      { 'address.city': regex },
      { fssaiNumber: regex }
    ];
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
  const sortOption = {};
  sortOption[sortField] = sortOrder === 'asc' ? 1 : -1;

  const [totalVendorsMatching, vendorsList] = await Promise.all([
    Vendor.countDocuments(query),
    Vendor.find(query)
      .populate('user', 'name phone email profilePhoto')
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit, 10))
      .lean()
  ]);

  // Fetch sales and orders count for these vendors
  const vendorIds = vendorsList.map((v) => v._id);
  const salesAgg = await Order.aggregate([
    {
      $match: {
        vendor: { $in: vendorIds },
        orderStatus: { $nin: ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'] }
      }
    },
    {
      $group: {
        _id: '$vendor',
        totalOrders: { $sum: 1 },
        totalSalesPaise: { $sum: '$pricing.totalPayablePaise' }
      }
    }
  ]);

  const salesMap = {};
  salesAgg.forEach((s) => {
    salesMap[s._id.toString()] = {
      totalOrders: s.totalOrders,
      totalSalesPaise: s.totalSalesPaise
    };
  });

  const formattedVendors = vendorsList.map((v, index) => {
    const vIdStr = v._id.toString();
    const metrics = salesMap[vIdStr] || { totalOrders: 0, totalSalesPaise: 0 };
    return {
      srNo: skip + index + 1,
      vendorId: vIdStr,
      vendorCode: `VND-${vIdStr.slice(-6).toUpperCase()}`,
      restaurantName: v.kitchenName,
      ownerName: v.ownerName || v.user?.name || 'N/A',
      mobileNumber: v.user?.phone || 'N/A',
      email: v.user?.email || 'N/A',
      city: v.address?.city || 'N/A',
      state: v.address?.state || 'N/A',
      registrationDate: v.createdAt,
      approvalDate: v.updatedAt && v.status === 'APPROVED' ? v.updatedAt : null,
      status: v.status,
      totalOrders: metrics.totalOrders,
      totalSalesRupees: (metrics.totalSalesPaise / 100).toFixed(2),
      totalSalesPaise: metrics.totalSalesPaise
    };
  });

  return {
    kpis: {
      totalRegisteredVendors,
      newRegistrationsInPeriod,
      approvedVendors,
      pendingApprovals,
      rejectedApplications,
      suspendedVendors,
      activeVendors
    },
    dateRange: { range, startDate, endDate, granularity },
    registrationTrend,
    table: {
      records: formattedVendors,
      pagination: {
        total: totalVendorsMatching,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(totalVendorsMatching / parseInt(limit, 10))
      }
    }
  };
}

/**
 * 3. Vendor Sales & Performance Analytics
 */
export async function getVendorSalesAnalytics({
  range,
  customStart,
  customEnd,
  vendorId,
  search = '',
  orderStatus = 'ALL',
  paymentStatus = 'ALL',
  station = 'ALL',
  page = 1,
  limit = 20,
  sortField = 'createdAt',
  sortOrder = 'desc'
}) {
  const { startDate, endDate, granularity } = calculateDateRange(range, customStart, customEnd);

  const baseMatch = {
    createdAt: { $gte: startDate, $lte: endDate }
  };
  if (vendorId && mongoose.Types.ObjectId.isValid(vendorId)) {
    baseMatch.vendor = new mongoose.Types.ObjectId(vendorId);
  }

  // 1. Compute KPIs & Vendor Rankings across all matching orders
  const allPeriodOrders = await Order.find(baseMatch)
    .select('orderNumber pricing orderStatus paymentStatus vendor deliveryStationCode createdAt')
    .populate('vendor', 'kitchenName')
    .lean();

  let totalVendorSalesPaise = 0;
  let totalCompletedOrders = 0;
  let totalVendorCommissionPaise = 0;
  let totalVendorPayablesPaise = 0;
  const vendorSalesMap = {};
  const salesTimeSeriesMap = {};

  allPeriodOrders.forEach((ord) => {
    const isCompleted = ord.orderStatus === 'DELIVERED';
    const isPaid = ord.paymentStatus === 'PAID';

    if (isCompleted || isPaid) {
      const sales = ord.pricing?.totalPayablePaise || 0;
      const commission = ord.pricing?.platformCommissionPaise || 0;
      const payable = ord.pricing?.vendorPayablePaise || 0;

      totalVendorSalesPaise += sales;
      totalVendorCommissionPaise += commission;
      totalVendorPayablesPaise += payable;
      if (isCompleted) totalCompletedOrders += 1;

      // Group by vendor
      const vId = ord.vendor?._id ? ord.vendor._id.toString() : ord.vendor?.toString() || 'unknown';
      const vName = ord.vendor?.kitchenName || 'Vendor';
      if (!vendorSalesMap[vId]) {
        vendorSalesMap[vId] = { vendorId: vId, restaurantName: vName, totalSalesPaise: 0, orderCount: 0 };
      }
      vendorSalesMap[vId].totalSalesPaise += sales;
      vendorSalesMap[vId].orderCount += 1;
    }

    // Time series
    const d = new Date(ord.createdAt);
    let key;
    if (granularity === 'hour') {
      key = `${d.getHours().toString().padStart(2, '0')}:00`;
    } else if (granularity === 'month') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      key = `${months[d.getMonth()]} ${d.getFullYear()}`;
    } else {
      key = d.toISOString().slice(0, 10);
    }

    if (!salesTimeSeriesMap[key]) {
      salesTimeSeriesMap[key] = { label: key, sales: 0, orders: 0 };
    }
    if (isCompleted || isPaid) {
      salesTimeSeriesMap[key].sales += (ord.pricing?.totalPayablePaise || 0) / 100;
    }
    salesTimeSeriesMap[key].orders += 1;
  });

  const vendorRankings = Object.values(vendorSalesMap).sort((a, b) => b.totalSalesPaise - a.totalSalesPaise);
  const highestPerformingVendor = vendorRankings[0] || null;
  const lowestPerformingVendor = vendorRankings.length > 1 ? vendorRankings[vendorRankings.length - 1] : highestPerformingVendor;

  const averageOrderValuePaise = totalCompletedOrders > 0
    ? Math.round(totalVendorSalesPaise / totalCompletedOrders)
    : 0;

  // 2. Paginated & Filtered Orders Table
  const tableFilter = { ...baseMatch };
  if (orderStatus && orderStatus !== 'ALL') {
    tableFilter.orderStatus = orderStatus;
  }
  if (paymentStatus && paymentStatus !== 'ALL') {
    tableFilter.paymentStatus = paymentStatus;
  }
  if (station && station !== 'ALL') {
    tableFilter.deliveryStationCode = station.toUpperCase();
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    tableFilter.$or = [
      { orderNumber: regex },
      { passengerName: regex },
      { passengerPhone: regex },
      { deliveryStationName: regex },
      { trainNumber: regex }
    ];
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
  const sortOption = {};
  sortOption[sortField] = sortOrder === 'asc' ? 1 : -1;

  const [totalOrdersMatching, ordersList] = await Promise.all([
    Order.countDocuments(tableFilter),
    Order.find(tableFilter)
      .populate('vendor', 'kitchenName')
      .populate('customer', 'name phone email')
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit, 10))
      .lean()
  ]);

  const formattedOrders = ordersList.map((ord, idx) => {
    const pr = ord.pricing || {};
    return {
      srNo: skip + idx + 1,
      orderId: ord.orderNumber,
      vendorId: ord.vendor?._id ? ord.vendor._id.toString() : 'N/A',
      restaurantName: ord.vendor?.kitchenName || 'Jain Kitchen',
      customerName: ord.passengerName || ord.customer?.name || 'Passenger',
      customerPhone: ord.passengerPhone || ord.customer?.phone || 'N/A',
      orderDate: ord.createdAt,
      station: `${ord.deliveryStationCode || ''} - ${ord.deliveryStationName || ''}`,
      stationCode: ord.deliveryStationCode,
      foodSubtotal: ((pr.foodSubtotalPaise || 0) / 100).toFixed(2),
      discount: ((pr.discountPaise || 0) / 100).toFixed(2),
      deliveryCharge: ((pr.deliveryFeePaise || 0) / 100).toFixed(2),
      platformFee: ((pr.platformFeePaise || 0) / 100).toFixed(2),
      tax: ((pr.taxPaise || 0) / 100).toFixed(2),
      grandTotal: ((pr.totalPayablePaise || 0) / 100).toFixed(2),
      grandTotalPaise: pr.totalPayablePaise || 0,
      orderStatus: ord.orderStatus,
      paymentStatus: ord.paymentStatus,
      vendorPayable: ((pr.vendorPayablePaise || 0) / 100).toFixed(2),
      vendorPayablePaise: pr.vendorPayablePaise || 0,
      platformCommission: ((pr.platformCommissionPaise || 0) / 100).toFixed(2)
    };
  });

  return {
    kpis: {
      totalVendorSalesPaise,
      totalCompletedOrders,
      averageOrderValuePaise,
      highestPerformingVendor: highestPerformingVendor ? {
        name: highestPerformingVendor.restaurantName,
        salesPaise: highestPerformingVendor.totalSalesPaise,
        orderCount: highestPerformingVendor.orderCount
      } : null,
      lowestPerformingVendor: lowestPerformingVendor ? {
        name: lowestPerformingVendor.restaurantName,
        salesPaise: lowestPerformingVendor.totalSalesPaise,
        orderCount: lowestPerformingVendor.orderCount
      } : null,
      totalVendorCommissionPaise,
      totalVendorPayablesPaise
    },
    dateRange: { range, startDate, endDate, granularity },
    charts: {
      salesTrend: Object.values(salesTimeSeriesMap).sort((a, b) => a.label.localeCompare(b.label)),
      topVendors: vendorRankings.slice(0, 10).map((v) => ({
        name: v.restaurantName,
        sales: (v.totalSalesPaise / 100).toFixed(2),
        orders: v.orderCount
      }))
    },
    table: {
      records: formattedOrders,
      pagination: {
        total: totalOrdersMatching,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(totalOrdersMatching / parseInt(limit, 10))
      }
    }
  };
}

/**
 * 4. Combined Vendor Performance Report (Registration vs Sales)
 */
export async function getVendorPerformanceReport({ range, customStart, customEnd }) {
  const { startDate, endDate } = calculateDateRange(range, customStart, customEnd);

  // 1. Vendors registered in period
  const newVendors = await Vendor.find({
    createdAt: { $gte: startDate, $lte: endDate }
  }).select('_id kitchenName status createdAt').lean();

  const newVendorIds = newVendors.map((v) => v._id);

  // 2. All orders in period
  const orders = await Order.find({
    createdAt: { $gte: startDate, $lte: endDate },
    orderStatus: { $nin: ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'] }
  }).select('vendor pricing createdAt').lean();

  let totalSalesByNewVendorsPaise = 0;
  const vendorSalesMap = {};
  const activeVendorsWithSales = new Set();

  orders.forEach((ord) => {
    const vId = ord.vendor?.toString();
    if (!vId) return;

    activeVendorsWithSales.add(vId);
    const amount = ord.pricing?.totalPayablePaise || 0;

    if (!vendorSalesMap[vId]) {
      vendorSalesMap[vId] = { totalPaise: 0, orders: 0 };
    }
    vendorSalesMap[vId].totalPaise += amount;
    vendorSalesMap[vId].orders += 1;

    if (newVendorIds.some((id) => id.toString() === vId)) {
      totalSalesByNewVendorsPaise += amount;
    }
  });

  const totalRegisteredVendors = await Vendor.countDocuments();
  const allVendors = await Vendor.find().select('_id kitchenName status createdAt ownerName address.city').lean();

  const vendorsGeneratingSales = activeVendorsWithSales.size;
  const vendorsWithZeroSales = Math.max(0, totalRegisteredVendors - vendorsGeneratingSales);

  // Revenue contribution list
  const totalSalesAll = Object.values(vendorSalesMap).reduce((acc, curr) => acc + curr.totalPaise, 0);

  const vendorPerformanceList = allVendors.map((v) => {
    const vIdStr = v._id.toString();
    const metrics = vendorSalesMap[vIdStr] || { totalPaise: 0, orders: 0 };
    const percentage = totalSalesAll > 0 ? ((metrics.totalPaise / totalSalesAll) * 100).toFixed(1) : '0.0';
    return {
      vendorId: vIdStr,
      restaurantName: v.kitchenName,
      ownerName: v.ownerName,
      city: v.address?.city || 'N/A',
      registrationDate: v.createdAt,
      status: v.status,
      orders: metrics.orders,
      salesPaise: metrics.totalPaise,
      salesRupees: (metrics.totalPaise / 100).toFixed(2),
      revenueContributionPercent: parseFloat(percentage)
    };
  }).sort((a, b) => b.salesPaise - a.salesPaise);

  return {
    kpis: {
      newRegistrations: newVendors.length,
      approvedRegistrations: newVendors.filter((v) => v.status === 'APPROVED').length,
      vendorsGeneratingSales,
      vendorsWithZeroSales,
      totalSalesByNewVendorsPaise,
      totalSalesAllPaise: totalSalesAll
    },
    performanceList: vendorPerformanceList,
    activationTrends: {
      activeCount: vendorsGeneratingSales,
      zeroSalesCount: vendorsWithZeroSales,
      newVendorSalesSharePercent: totalSalesAll > 0
        ? ((totalSalesByNewVendorsPaise / totalSalesAll) * 100).toFixed(1)
        : '0.0'
    }
  };
}

/**
 * 5. Period Aggregation Reports (Daily, Weekly, Monthly, Yearly)
 */
export async function getPeriodAggregatedReports({ period = 'daily', limit = 30 }) {
  let days = 30;
  if (period === 'weekly') days = 90;
  if (period === 'monthly') days = 365;
  if (period === 'yearly') days = 1825; // 5 years

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const orders = await Order.find({
    createdAt: { $gte: startDate }
  }).select('pricing orderStatus paymentStatus createdAt deliveryStationCode').lean();

  const periodMap = {};

  orders.forEach((ord) => {
    const d = new Date(ord.createdAt);
    let key;

    if (period === 'daily') {
      key = d.toISOString().slice(0, 10);
    } else if (period === 'weekly') {
      const year = d.getFullYear();
      const firstDayOfYear = new Date(year, 0, 1);
      const pastDaysOfYear = (d - firstDayOfYear) / 86400000;
      const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
      key = `Week ${weekNum}, ${year}`;
    } else if (period === 'monthly') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      key = `${months[d.getMonth()]} ${d.getFullYear()}`;
    } else {
      key = `${d.getFullYear()}`;
    }

    if (!periodMap[key]) {
      periodMap[key] = {
        period: key,
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        grossSalesPaise: 0,
        platformCommissionPaise: 0,
        vendorPayablesPaise: 0,
        deliveryPayablesPaise: 0
      };
    }

    periodMap[key].totalOrders += 1;
    if (ord.orderStatus === 'DELIVERED') periodMap[key].completedOrders += 1;
    if (['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(ord.orderStatus)) {
      periodMap[key].cancelledOrders += 1;
    }

    if (ord.paymentStatus === 'PAID' || ord.orderStatus === 'DELIVERED') {
      periodMap[key].grossSalesPaise += ord.pricing?.totalPayablePaise || 0;
      periodMap[key].platformCommissionPaise += ord.pricing?.platformCommissionPaise || 0;
      periodMap[key].vendorPayablesPaise += ord.pricing?.vendorPayablePaise || 0;
      periodMap[key].deliveryPayablesPaise += ord.pricing?.deliveryPartnerPayablePaise || 0;
    }
  });

  const records = Object.values(periodMap).sort((a, b) => b.period.localeCompare(a.period)).slice(0, limit);

  return {
    period,
    records: records.map((r) => ({
      ...r,
      grossSalesRupees: (r.grossSalesPaise / 100).toFixed(2),
      platformCommissionRupees: (r.platformCommissionPaise / 100).toFixed(2),
      vendorPayablesRupees: (r.vendorPayablesPaise / 100).toFixed(2),
      deliveryPayablesRupees: (r.deliveryPayablesPaise / 100).toFixed(2)
    }))
  };
}

/**
 * 6. Complete Export Dataset Generation
 */
export async function getFullExportDataset({ range, customStart, customEnd, vendorId }) {
  const [overview, registrations, sales, performance, daily, weekly, monthly, yearly] = await Promise.all([
    getOverviewAnalytics({ range, customStart, customEnd, vendorId }),
    getVendorRegistrationAnalytics({ range, customStart, customEnd, limit: 1000 }),
    getVendorSalesAnalytics({ range, customStart, customEnd, vendorId, limit: 1000 }),
    getVendorPerformanceReport({ range, customStart, customEnd }),
    getPeriodAggregatedReports({ period: 'daily', limit: 60 }),
    getPeriodAggregatedReports({ period: 'weekly', limit: 26 }),
    getPeriodAggregatedReports({ period: 'monthly', limit: 24 }),
    getPeriodAggregatedReports({ period: 'yearly', limit: 5 })
  ]);

  return {
    overview,
    registrations: registrations.table.records,
    sales: sales.table.records,
    performance: performance.performanceList,
    daily: daily.records,
    weekly: weekly.records,
    monthly: monthly.records,
    yearly: yearly.records
  };
}
