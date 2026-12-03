import crypto from 'crypto';
import mongoose from 'mongoose';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { DeliverySettlement } from '../models/DeliverySettlement.js';
import { DeliveryTracking } from '../models/DeliveryTracking.js';
import { DeliveryEvent } from '../models/DeliveryEvent.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Refund } from '../models/Refund.js';
import { Review } from '../models/Review.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { AuditLog } from '../models/AuditLog.js';
import { calculateDateRange } from './adminAnalyticsService.js';
import { auditService } from './auditService.js';
import { buildChronologicalTimeline, recordDeliveryEvent } from './deliveryEventService.js';
import { computePartnerAuthoritativeLedger } from './deliverySettlementService.js';
import { broadcastEvent } from '../utils/socket.js';

export function maskPhone(phone = '') {
  const s = String(phone || '').replace(/\s+/g, '');
  if (!s) return 'Not Provided';
  if (s.length <= 4) return 'XXXX';
  return `${'X'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

export function maskEmail(email = '') {
  const s = String(email || '').trim();
  if (!s || !s.includes('@')) return 'Not Provided';
  const [local, domain] = s.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

export function maskPnr(pnr = '') {
  const s = String(pnr || '').trim();
  if (!s) return 'Not Provided';
  if (s.length <= 4) return 'XXXX';
  return `${'X'.repeat(s.length - 4)}${s.slice(-4)}`;
}

export function maskIdentifier(val = '') {
  const s = String(val || '').trim();
  if (!s) return 'Not Submitted';
  if (s.length <= 4) return 'XXXX';
  return `${'X'.repeat(s.length - 4)}${s.slice(-4)}`;
}

function deriveCustomerDeliveryChargePaise(order, assignment) {
  if (order?.pricing?.deliveryFeePaise !== undefined && order?.pricing?.deliveryFeePaise !== null) {
    return Number(order.pricing.deliveryFeePaise) || 0;
  }
  if (order?.deliveryChargeTotalPaise !== undefined && order?.deliveryChargeTotalPaise !== null) {
    return Number(order.deliveryChargeTotalPaise) || 0;
  }
  if (assignment?.deliveryCharge) {
    return Math.round(Number(assignment.deliveryCharge) * 100);
  }
  return 0;
}

function derivePartnerEarningPaise(order, assignment) {
  if (assignment?.partnerEarningPaise !== undefined && assignment?.partnerEarningPaise !== null && assignment.partnerEarningPaise > 0) {
    return Number(assignment.partnerEarningPaise);
  }
  if (order?.pricing?.deliveryPartnerPayablePaise !== undefined && order?.pricing?.deliveryPartnerPayablePaise !== null) {
    return Number(order.pricing.deliveryPartnerPayablePaise);
  }
  if (order?.deliveryEarningPaise !== undefined && order?.deliveryEarningPaise !== null && order.deliveryEarningPaise > 0) {
    return Number(order.deliveryEarningPaise);
  }
  if (assignment?.payoutPaise !== undefined && assignment?.payoutPaise !== null) {
    return Number(assignment.payoutPaise);
  }
  return 0;
}

function findStatusTimestamp(order, targetStatuses) {
  const arr = Array.isArray(targetStatuses) ? targetStatuses : [targetStatuses];
  const found = (order?.statusHistory || []).find((h) => arr.includes(h.status));
  return found?.timestamp || null;
}

function formatDurationMinutes(start, end) {
  if (!start || !end) return null;
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  return diff >= 0 ? diff : null;
}

/**
 * Enriched Delivery Partner Directory preserving all existing fields & stats
 */
export async function getEnrichedDeliveryPartnersDirectory(filters = {}) {
  const {
    search = '',
    status = 'ALL',
    workMode = 'ALL',
    city = 'ALL',
    station = 'ALL',
    vehicleType = 'ALL',
    onlineStatus = 'ALL',
    dutyStatus = 'ALL'
  } = filters;

  const query = {};
  if (status && status !== 'ALL') query.status = status;
  if (workMode && workMode !== 'ALL') query.workMode = workMode;
  if (onlineStatus === 'ONLINE') query.isOnline = true;
  if (onlineStatus === 'OFFLINE') query.isOnline = false;
  if (dutyStatus && dutyStatus !== 'ALL') query.dutyStatus = dutyStatus;
  if (station && station !== 'ALL') {
    query.$or = [
      { operatingCity: new RegExp(station, 'i') },
      { servicePincodes: station },
      { serviceLocalities: new RegExp(station, 'i') }
    ];
  }
  if (vehicleType && vehicleType !== 'ALL') {
    query['vehicle.vehicleType'] = new RegExp(vehicleType, 'i');
  }

  const partners = await DeliveryPartner.find(query)
    .populate('user', 'name phone email isActive profilePhotoUrl')
    .populate('vendor', 'kitchenName ownerName stationCodes')
    .sort({ createdAt: -1 })
    .lean();

  const partnerIds = partners.map((p) => p._id);

  // Batch load assignments, orders, settlements for exact statistical reconciliation
  const [assignments, orders, settlements] = await Promise.all([
    DeliveryAssignment.find({ deliveryPartner: { $in: partnerIds } }).lean(),
    Order.find({
      $or: [
        { deliveryPartner: { $in: partnerIds } },
        { deliveryPartnerId: { $in: partnerIds } }
      ]
    })
      .select('orderNumber orderStatus pricing deliveryChargeTotalPaise deliveryEarningPaise deliverySettlementStatus deliveryEarningsCredited deliveryPartner deliveryPartnerId deliveryAddress createdAt')
      .lean(),
    DeliverySettlement.find({ deliveryPartner: { $in: partnerIds } }).lean()
  ]);

  // Also include assignment-linked orders whose Order.deliveryPartner wasn't stored directly
  const existingOrderIds = new Set(orders.map((o) => String(o._id)));
  const extraOrderIds = assignments
    .map((a) => String(a.order))
    .filter((id) => id && !existingOrderIds.has(id));

  if (extraOrderIds.length > 0) {
    const extraOrders = await Order.find({ _id: { $in: extraOrderIds } })
      .select('orderNumber orderStatus pricing deliveryChargeTotalPaise deliveryEarningPaise deliverySettlementStatus deliveryEarningsCredited deliveryPartner deliveryPartnerId deliveryAddress createdAt')
      .lean();
    orders.push(...extraOrders);
  }

  const assignmentsByPartner = new Map();
  for (const a of assignments) {
    const pid = String(a.deliveryPartner);
    if (!assignmentsByPartner.has(pid)) assignmentsByPartner.set(pid, []);
    assignmentsByPartner.get(pid).push(a);
  }

  const orderMap = new Map(orders.map((o) => [String(o._id), o]));
  const settlementsByPartner = new Map();
  for (const s of settlements) {
    const pid = String(s.deliveryPartner);
    if (!settlementsByPartner.has(pid)) settlementsByPartner.set(pid, []);
    settlementsByPartner.get(pid).push(s);
  }

  const enriched = partners.map((p) => {
    const pid = String(p._id);
    const pAssignments = assignmentsByPartner.get(pid) || [];
    const pSettlements = settlementsByPartner.get(pid) || [];

    const partnerOrderMap = new Map();
    for (const o of orders) {
      if (String(o.deliveryPartner) === pid || String(o.deliveryPartnerId) === pid) {
        partnerOrderMap.set(String(o._id), o);
      }
    }
    for (const a of pAssignments) {
      const ord = orderMap.get(String(a.order));
      if (ord) partnerOrderMap.set(String(ord._id), ord);
    }

    const partnerOrders = Array.from(partnerOrderMap.values());
    const assignmentByOrder = new Map(pAssignments.map((a) => [String(a.order), a]));

    let completed = 0;
    let cancelled = 0;
    let failed = 0;
    let active = 0;
    let earnedFromOrdersPaise = 0;
    let settledFromOrdersPaise = 0;
    let pendingFromOrdersPaise = 0;

    for (const o of partnerOrders) {
      const st = o.orderStatus;
      const a = assignmentByOrder.get(String(o._id));
      const earn = derivePartnerEarningPaise(o, a);

      if (st === 'DELIVERED') {
        completed += 1;
        earnedFromOrdersPaise += earn;
        if (o.deliverySettlementStatus === 'SETTLED' || a?.settlementStatus === 'SETTLED') {
          settledFromOrdersPaise += earn;
        } else {
          pendingFromOrdersPaise += earn;
        }
      } else if (['CANCELLED', 'VENDOR_REJECTED', 'REFUNDED', 'REFUND_INITIATED'].includes(st)) {
        cancelled += 1;
      } else if (st === 'DELIVERY_FAILED') {
        failed += 1;
      } else {
        active += 1;
      }
    }

    const processedSettlementPaise = pSettlements
      .filter((s) => ['PAID', 'PARTIALLY_PAID', 'PROCESSED', 'APPROVED'].includes(s.status))
      .reduce((sum, s) => sum + (s.paidAmountPaise || s.netPayablePaise || 0), 0);

    const totalEarningsPaise = Math.max(p.earningsPaise?.total || 0, earnedFromOrdersPaise);
    const settledEarningsPaise = Math.min(totalEarningsPaise, Math.max(settledFromOrdersPaise, processedSettlementPaise));
    const pendingEarningsPaise = Math.max(0, totalEarningsPaise - settledEarningsPaise);

    const resolvedCity = p.operatingCity || p.address?.city || 'Unspecified';
    const resolvedPincodes = Array.from(new Set([
      ...(p.servicePincodes || []),
      ...(p.address?.pincode ? [p.address.pincode] : [])
    ].map((s) => String(s).trim()).filter(Boolean)));

    const resolvedAreas = p.serviceCities?.length
      ? p.serviceCities
      : (p.serviceDetails?.serviceAreas?.length
        ? p.serviceDetails.serviceAreas
        : [resolvedCity].filter(Boolean));

    return {
      ...p,
      partnerCode: `DP-${pid.slice(-6).toUpperCase()}`,
      city: resolvedCity,
      state: p.operatingState || p.address?.state || '',
      servicePincodes: resolvedPincodes,
      serviceAreas: resolvedAreas,
      assignedAreas: resolvedPincodes.length ? resolvedPincodes : resolvedAreas,
      maskedPhone: maskPhone(p.user?.phone),
      maskedEmail: maskEmail(p.user?.email),
      isActiveAccount: p.user?.isActive !== false,
      vehicleType: p.vehicle?.vehicleType || 'Not Specified',
      vehicleNumber: p.vehicle?.vehicleNumber || p.documents?.vehicleRcNumber || 'N/A',
      stats: {
        totalAssigned: Math.max(partnerOrders.length, p.totalDeliveries || 0),
        completed: Math.max(completed, p.totalDeliveries || 0),
        cancelled,
        failed,
        active,
        rejectedOffers: pAssignments.filter((a) => a.status === 'REJECTED').length,
        totalEarningsPaise,
        pendingEarningsPaise,
        settledEarningsPaise
      }
    };
  });

  // In-memory flexible filtering for city, search, etc.
  const searchLower = search.trim().toLowerCase();
  const cityLower = city.trim().toLowerCase();

  const filtered = enriched.filter((p) => {
    if (city && city !== 'ALL' && p.city.toLowerCase() !== cityLower) return false;
    if (!searchLower) return true;
    return (
      (p.fullName || '').toLowerCase().includes(searchLower) ||
      (p.partnerCode || '').toLowerCase().includes(searchLower) ||
      String(p._id).toLowerCase().includes(searchLower) ||
      (p.user?.phone || '').toLowerCase().includes(searchLower) ||
      (p.user?.email || '').toLowerCase().includes(searchLower) ||
      (p.vehicleNumber || '').toLowerCase().includes(searchLower) ||
      (p.city || '').toLowerCase().includes(searchLower) ||
      (p.assignedAreas || []).some((ar) => ar.toLowerCase().includes(searchLower))
    );
  });

  const filterOptions = {
    cities: Array.from(new Set(enriched.map((p) => p.city).filter(Boolean))).sort(),
    pincodes: Array.from(new Set(enriched.flatMap((p) => p.servicePincodes || []))).sort(),
    vehicleTypes: Array.from(new Set(enriched.map((p) => p.vehicleType).filter(Boolean))).sort()
  };

  const summary = {
    totalPartners: enriched.length,
    onlinePartners: enriched.filter((p) => p.isOnline).length,
    approvedPartners: enriched.filter((p) => p.status === 'APPROVED').length,
    pendingVerification: enriched.filter((p) => p.status === 'PENDING').length,
    totalDeliveriesAll: enriched.reduce((sum, p) => sum + p.stats.completed, 0),
    activeDeliveriesNow: enriched.reduce((sum, p) => sum + p.stats.active, 0),
    totalEarningsAllPaise: enriched.reduce((sum, p) => sum + p.stats.totalEarningsPaise, 0),
    pendingPayoutAllPaise: enriched.reduce((sum, p) => sum + p.stats.pendingEarningsPaise, 0)
  };

  return {
    partners: filtered,
    filterOptions,
    summary
  };
}

/**
 * Full 11-Tab Delivery Partner Profile & 24-Field Delivery History
 */
export async function getDeliveryPartnerFullProfile({
  partnerId,
  range = 'all',
  customStart,
  customEnd,
  deliveryStatus = 'ALL',
  stationCode = 'ALL',
  trainNumber = '',
  customerSearch = '',
  vendorSearch = '',
  search = '',
  sortBy = 'latest',
  revealSensitive = false,
  adminUser = null,
  ipAddress = '',
  purpose = 'Partner profile inspection'
}) {
  if (!mongoose.Types.ObjectId.isValid(partnerId)) {
    throw Object.assign(new Error('Invalid delivery partner ID'), { statusCode: 400 });
  }

  const partner = await DeliveryPartner.findById(partnerId)
    .populate('user', 'name phone email isActive profilePhotoUrl createdAt lastLoginAt')
    .populate('vendor', 'kitchenName ownerName phone address serviceCities servicePincodes fssaiLicense')
    .lean();

  if (!partner) {
    throw Object.assign(new Error('Delivery partner not found'), { statusCode: 404 });
  }

  if (revealSensitive && adminUser) {
    await auditService.logAction({
      adminId: adminUser._id,
      adminName: adminUser.name || 'Super Admin',
      role: adminUser.role || 'SUPER_ADMIN',
      action: 'REVEAL_PARTNER_SENSITIVE_DATA',
      entity: 'DeliveryPartner',
      entityId: partner._id,
      ipAddress,
      notes: purpose
    });
  }

  const pObjId = new mongoose.Types.ObjectId(partnerId);
  const assignments = await DeliveryAssignment.find({ deliveryPartner: pObjId })
    .sort({ createdAt: -1 })
    .lean();

  const assignmentOrderIds = assignments.map((a) => a.order).filter(Boolean);

  const orders = await Order.find({
    $or: [
      { deliveryPartner: pObjId },
      { deliveryPartnerId: pObjId },
      ...(assignmentOrderIds.length > 0 ? [{ _id: { $in: assignmentOrderIds } }] : [])
    ]
  })
    .populate('vendor', 'kitchenName ownerName phone address stationCodes')
    .populate('customer', 'name phone email')
    .sort({ createdAt: -1 })
    .lean();

  const orderIds = orders.map((o) => o._id);

  const [settlements, events, payments, refunds, reviews, tickets, auditLogs, trackingPings] = await Promise.all([
    DeliverySettlement.find({ deliveryPartner: pObjId }).sort({ createdAt: -1 }).lean(),
    DeliveryEvent.find({
      $or: [{ deliveryPartner: pObjId }, ...(orderIds.length ? [{ order: { $in: orderIds } }] : [])]
    }).sort({ timestamp: -1 }).limit(300).lean(),
    orderIds.length ? Payment.find({ order: { $in: orderIds } }).lean() : [],
    orderIds.length ? Refund.find({ order: { $in: orderIds } }).lean() : [],
    Review.find({
      $or: [{ deliveryPartner: pObjId }, ...(orderIds.length ? [{ order: { $in: orderIds } }] : [])]
    }).populate('customer', 'name').populate('vendor', 'kitchenName').sort({ createdAt: -1 }).lean(),
    SupportTicket.find({
      $or: [
        ...(partner.user?._id ? [{ raisedBy: partner.user._id }] : []),
        ...(orderIds.length ? [{ order: { $in: orderIds } }] : [])
      ]
    }).sort({ createdAt: -1 }).lean(),
    AuditLog.find({
      $or: [
        { entity: 'DeliveryPartner', entityId: partnerId },
        ...(orderIds.length ? [{ entity: 'Order', entityId: { $in: orderIds.map(String) } }] : [])
      ]
    }).sort({ createdAt: -1 }).limit(100).lean(),
    orderIds.length ? DeliveryTracking.find({ order: { $in: orderIds } }).sort({ recordedAt: -1 }).limit(100).lean() : []
  ]);

  const assignmentByOrder = new Map(assignments.map((a) => [String(a.order), a]));
  const paymentByOrder = new Map(payments.map((p) => [String(p.order), p]));
  const refundByOrder = new Map(refunds.map((r) => [String(r.order), r]));
  const eventsByOrder = new Map();
  for (const ev of events) {
    const oid = String(ev.order);
    if (!eventsByOrder.has(oid)) eventsByOrder.set(oid, []);
    eventsByOrder.get(oid).push(ev);
  }

  // Date filter calculation
  let dateStart = null;
  let dateEnd = null;
  if (range && range !== 'all') {
    const bounds = calculateDateRange(range, customStart, customEnd);
    dateStart = bounds.startDate;
    dateEnd = bounds.endDate;
  }

  // Construct complete 24-field Delivery History rows
  const allDeliveryRows = orders.map((order) => {
    const oid = String(order._id);
    const assign = assignmentByOrder.get(oid);
    const pay = paymentByOrder.get(oid);
    const ref = refundByOrder.get(oid);
    const orderEvents = eventsByOrder.get(oid) || [];

    const assignedAt = assign?.offeredAt || assign?.createdAt || findStatusTimestamp(order, ['ASSIGNED_TO_DELIVERY_PARTNER', 'READY_FOR_PICKUP']) || null;
    const acceptedAt = assign?.respondedAt || null;
    const pickupAt = order.vendorPickupOTP?.verifiedAt || findStatusTimestamp(order, ['PICKED_UP']) || null;
    const outForDeliveryAt = findStatusTimestamp(order, ['OUT_FOR_DELIVERY']) || null;
    const deliveredAt = order.deliveryOTP?.verifiedAt || findStatusTimestamp(order, ['DELIVERED']) || assign?.completedAt || null;

    const customerDeliveryChargePaise = deriveCustomerDeliveryChargePaise(order, assign);
    const partnerEarningPaise = derivePartnerEarningPaise(order, assign);
    const payoutStatus = order.deliverySettlementStatus || assign?.settlementStatus || (order.orderStatus === 'DELIVERED' ? 'PENDING' : 'NOT_APPLICABLE');

    const totalItemQty = (order.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
    const durationMinutes = formatDurationMinutes(assignedAt || order.createdAt, deliveredAt);
    const addr = order.deliveryAddress || {};

    return {
      // Explicit delivery history fields
      deliveryId: assign?._id ? `DEL-${String(assign._id).slice(-6).toUpperCase()}` : `DEL-${oid.slice(-6).toUpperCase()}`,
      assignmentObjectId: assign?._id || null,
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderDate: order.createdAt,
      assignedAt,
      acceptedAt,
      pickupAt,
      outForDeliveryAt,
      deliveredAt,
      deliveryDurationMinutes: durationMinutes,
      deliveryStatus: order.orderStatus,
      assignmentStatus: assign?.status || (order.orderStatus === 'DELIVERED' ? 'COMPLETED' : 'ASSIGNED'),
      customer: {
        id: order.customer?._id || order.customer,
        name: addr.recipientName || order.customer?.name || 'Customer',
        phone: revealSensitive ? (addr.phone || order.customer?.phone || '') : maskPhone(addr.phone || order.customer?.phone || ''),
        email: revealSensitive ? (order.customer?.email || '') : maskEmail(order.customer?.email || '')
      },
      deliveryAddress: addr,
      locality: addr.locality || addr.city || '',
      city: addr.city || '',
      pincode: addr.pincode || '',
      estimatedDeliveryMinutes: order.estimatedDeliveryMinutes || 35,
      vendor: {
        id: order.vendor?._id || order.vendor,
        kitchenName: order.vendor?.kitchenName || 'Jain Kitchen',
        ownerName: order.vendor?.ownerName || '',
        address: order.vendor?.address || ''
      },
      items: order.items || [],
      itemsCount: totalItemQty,
      itemsSummary: (order.items || []).map((i) => `${i.name} × ${i.quantity}`).join(', '),
      orderTotalPaise: order.pricing?.totalPayablePaise || 0,
      paymentMethod: pay?.method || order.payment?.gateway || 'ONLINE',
      paymentStatus: order.paymentStatus || pay?.status || 'PENDING',
      customerDeliveryChargePaise,
      deliveryFeeEarnedPaise: partnerEarningPaise,
      payoutStatus,
      settlementId: assign?.settlementId || null,
      proofAvailable: Boolean(order.deliveryOTP?.isVerified || order.deliveryOTP?.verifiedAt),
      otpVerified: Boolean(order.deliveryOTP?.isVerified),
      pickupOtpVerified: Boolean(order.vendorPickupOTP?.isVerified),
      delayMinutes: order.currentDelayMinutes || 0,
      failureReason: order.deliveryFailureReason || order.cancellationReason || order.rejectionReason || '',
      refundStatus: ref?.status || order.refund?.status || '',
      eventsCount: orderEvents.length
    };
  });

  // Apply search/date/facet filters for delivery history table
  const qLower = search.trim().toLowerCase();
  const custLower = customerSearch.trim().toLowerCase();
  const vendLower = vendorSearch.trim().toLowerCase();
  const areaTrim = (stationCode !== 'ALL' ? stationCode : trainNumber).trim().toLowerCase();

  let filteredHistory = allDeliveryRows.filter((row) => {
    if (dateStart && dateEnd) {
      const t = new Date(row.orderDate).getTime();
      if (t < dateStart.getTime() || t > dateEnd.getTime()) return false;
    }
    if (deliveryStatus && deliveryStatus !== 'ALL' && row.deliveryStatus !== deliveryStatus) return false;
    if (areaTrim && areaTrim !== 'all' && !String(row.city || '').toLowerCase().includes(areaTrim) && !String(row.pincode || '').toLowerCase().includes(areaTrim) && !String(row.locality || '').toLowerCase().includes(areaTrim)) return false;
    if (custLower && !String(row.customer.name || '').toLowerCase().includes(custLower) && !String(row.customer.phone || '').toLowerCase().includes(custLower)) return false;
    if (vendLower && !String(row.vendor.kitchenName || '').toLowerCase().includes(vendLower)) return false;
    if (qLower) {
      const match =
        (row.deliveryId || '').toLowerCase().includes(qLower) ||
        (row.orderNumber || '').toLowerCase().includes(qLower) ||
        (row.customer.name || '').toLowerCase().includes(qLower) ||
        (row.locality || '').toLowerCase().includes(qLower) ||
        (row.city || '').toLowerCase().includes(qLower) ||
        (row.pincode || '').toLowerCase().includes(qLower) ||
        (row.vendor.kitchenName || '').toLowerCase().includes(qLower);
      if (!match) return false;
    }
    return true;
  });

  if (sortBy === 'oldest') {
    filteredHistory.sort((a, b) => new Date(a.orderDate) - new Date(b.orderDate));
  } else if (sortBy === 'highest_earning') {
    filteredHistory.sort((a, b) => b.deliveryFeeEarnedPaise - a.deliveryFeeEarnedPaise);
  } else {
    filteredHistory.sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
  }

  // Active Deliveries
  const activeStatuses = ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'COOKING', 'PACKED', 'READY_FOR_PICKUP', 'ASSIGNED_TO_DELIVERY_PARTNER', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'ESCALATED'];
  const activeDeliveries = allDeliveryRows.filter((r) => activeStatuses.includes(r.deliveryStatus));

  // Customers served (deduplicated)
  const customerMap = new Map();
  for (const row of allDeliveryRows) {
    const cid = String(row.customer.id || row.customer.name);
    if (!customerMap.has(cid)) {
      customerMap.set(cid, {
        customerId: row.customer.id,
        name: row.customer.name,
        phone: row.customer.phone,
        email: row.customer.email,
        deliveriesCount: 0,
        completedCount: 0,
        totalSpentPaise: 0,
        lastOrderDate: row.orderDate,
        areasServed: new Set()
      });
    }
    const c = customerMap.get(cid);
    c.deliveriesCount += 1;
    if (row.deliveryStatus === 'DELIVERED') c.completedCount += 1;
    c.totalSpentPaise += row.orderTotalPaise || 0;
    if (row.locality || row.city) c.areasServed.add(row.locality || row.city);
  }
  const customerDetails = Array.from(customerMap.values()).map((c) => ({
    ...c,
    areasServed: Array.from(c.areasServed)
  }));

  // Locality & PIN code breakdown
  const areaMap = new Map();
  for (const row of allDeliveryRows) {
    const key = `${row.city || 'N/A'}__${row.pincode || 'N/A'}`;
    if (!areaMap.has(key)) {
      areaMap.set(key, {
        city: row.city,
        locality: row.locality,
        pincode: row.pincode,
        deliveriesCount: 0,
        completedCount: 0,
        failedOrCancelled: 0,
        totalEarnedPaise: 0,
        avgDurationMinutes: [],
        lastOrderDate: row.orderDate
      });
    }
    const t = areaMap.get(key);
    t.deliveriesCount += 1;
    if (row.deliveryStatus === 'DELIVERED') t.completedCount += 1;
    if (['DELIVERY_FAILED', 'CANCELLED'].includes(row.deliveryStatus)) t.failedOrCancelled += 1;
    t.totalEarnedPaise += row.deliveryFeeEarnedPaise || 0;
    if (row.deliveryDurationMinutes !== null) t.avgDurationMinutes.push(row.deliveryDurationMinutes);
  }
  const deliveryAreaDetails = Array.from(areaMap.values()).map((t) => ({
    ...t,
    avgDeliveryTimeMinutes: t.avgDurationMinutes.length
      ? Math.round(t.avgDurationMinutes.reduce((a, b) => a + b, 0) / t.avgDurationMinutes.length)
      : null
  }));

  // Payment & Earnings summary (both lifetime and filtered period)
  const calcPeriodFinancials = (rows) => {
    const delivered = rows.filter((r) => r.deliveryStatus === 'DELIVERED');
    const totalEarnedPaise = delivered.reduce((s, r) => s + r.deliveryFeeEarnedPaise, 0);
    const customerDeliveryChargesPaise = delivered.reduce((s, r) => s + r.customerDeliveryChargePaise, 0);
    const settledPaise = delivered.filter((r) => r.payoutStatus === 'SETTLED').reduce((s, r) => s + r.deliveryFeeEarnedPaise, 0);
    const pendingPaise = Math.max(0, totalEarnedPaise - settledPaise);
    const durations = delivered.map((r) => r.deliveryDurationMinutes).filter((d) => d !== null);
    const avgDeliveryMinutes = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
    const onTimeCount = delivered.filter((r) => (r.delayMinutes || 0) <= 10).length;

    return {
      totalAssigned: rows.length,
      completed: delivered.length,
      cancelled: rows.filter((r) => ['CANCELLED', 'VENDOR_REJECTED', 'REFUNDED'].includes(r.deliveryStatus)).length,
      failed: rows.filter((r) => r.deliveryStatus === 'DELIVERY_FAILED').length,
      active: rows.filter((r) => activeStatuses.includes(r.deliveryStatus)).length,
      customerDeliveryChargesPaise,
      totalEarnedPaise,
      settledPaise,
      pendingPaise,
      incentivesPaise: 0,
      bonusPaise: 0,
      penaltiesPaise: 0,
      adjustmentsPaise: 0,
      avgDeliveryMinutes,
      onTimeRate: delivered.length ? Math.round((onTimeCount / delivered.length) * 100) : 100,
      successRate: rows.length ? Math.round((delivered.length / rows.length) * 100) : 0
    };
  };

  const lifetimeMetrics = calcPeriodFinancials(allDeliveryRows);
  const periodMetrics = calcPeriodFinancials(filteredHistory);

  // Analytics & 3D Charts Series
  const dailyMap = new Map();
  const stationPerfMap = new Map();
  for (const r of filteredHistory) {
    const dayKey = new Date(r.orderDate).toISOString().slice(0, 10);
    if (!dailyMap.has(dayKey)) {
      dailyMap.set(dayKey, { label: dayKey, deliveries: 0, completed: 0, earningsRupees: 0 });
    }
    const d = dailyMap.get(dayKey);
    d.deliveries += 1;
    if (r.deliveryStatus === 'DELIVERED') {
      d.completed += 1;
      d.earningsRupees += Math.round(r.deliveryFeeEarnedPaise / 100);
    }

    const st = r.stationCode || 'UNK';
    if (!stationPerfMap.has(st)) {
      stationPerfMap.set(st, { station: st, deliveries: 0, completed: 0, earningsRupees: 0 });
    }
    const sp = stationPerfMap.get(st);
    sp.deliveries += 1;
    if (r.deliveryStatus === 'DELIVERED') {
      sp.completed += 1;
      sp.earningsRupees += Math.round(r.deliveryFeeEarnedPaise / 100);
    }
  }

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.label.localeCompare(b.label));
  const stationSeries = Array.from(stationPerfMap.values());
  const statusBreakdown = [
    { name: 'Completed', value: periodMetrics.completed },
    { name: 'Active', value: periodMetrics.active },
    { name: 'Cancelled', value: periodMetrics.cancelled },
    { name: 'Failed', value: periodMetrics.failed }
  ].filter((x) => x.value > 0);

  // Activity Timeline across events + assignments + settlements + audits
  const activityTimeline = [];
  for (const ev of events) {
    activityTimeline.push({
      id: ev.eventId || String(ev._id),
      source: 'DELIVERY_EVENT',
      timestamp: ev.timestamp || ev.createdAt,
      title: ev.title,
      eventType: ev.eventType,
      actor: ev.actorName || ev.actorType,
      orderId: ev.order,
      notes: ev.notes,
      isException: Boolean(ev.isException)
    });
  }
  for (const s of settlements) {
    activityTimeline.push({
      id: s.settlementBatchId || String(s._id),
      source: 'SETTLEMENT',
      timestamp: s.settledAt || s.createdAt,
      title: `Settlement ${s.status}: ₹${((s.netPayablePaise || 0) / 100).toFixed(2)}`,
      eventType: 'SETTLEMENT_BATCH',
      actor: 'Finance & Payroll',
      notes: s.utrNumber ? `UTR: ${s.utrNumber}` : `Deliveries: ${s.deliveryCount}`,
      isException: s.status === 'REJECTED'
    });
  }
  for (const al of auditLogs) {
    activityTimeline.push({
      id: String(al._id),
      source: 'AUDIT_LOG',
      timestamp: al.createdAt,
      title: `${al.action} (${al.entity})`,
      eventType: al.action,
      actor: `${al.adminName || 'Admin'} (${al.role || 'ADMIN'})`,
      notes: al.notes || '',
      isException: false
    });
  }
  activityTimeline.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Masked documents & verification block
  const documents = {
    aadhaarNumber: revealSensitive ? (partner.documents?.aadhaarNumber || 'Not Submitted') : maskIdentifier(partner.documents?.aadhaarNumber),
    drivingLicenseNumber: revealSensitive ? (partner.documents?.drivingLicenseNumber || partner.vehicle?.drivingLicenseNumber || 'Not Submitted') : maskIdentifier(partner.documents?.drivingLicenseNumber || partner.vehicle?.drivingLicenseNumber),
    vehicleRcNumber: partner.documents?.vehicleRcNumber || partner.vehicle?.vehicleNumber || 'Not Submitted',
    policeVerificationStatus: partner.documents?.policeVerificationStatus || 'PENDING',
    profilePhotoUrl: partner.profilePhotoUrl || partner.documents?.profilePhotoUrl || partner.user?.profilePhotoUrl || '',
    emergencyContactName: partner.serviceDetails?.emergencyContactName || '',
    emergencyContactPhone: revealSensitive ? (partner.serviceDetails?.emergencyContactPhone || '') : maskPhone(partner.serviceDetails?.emergencyContactPhone || ''),
    bankDetails: {
      accountHolder: partner.bankDetails?.accountHolder || partner.fullName || '',
      bankName: partner.bankDetails?.bankName || 'Not Provided',
      accountNumber: revealSensitive ? (partner.bankDetails?.accountNumber || 'Not Provided') : maskIdentifier(partner.bankDetails?.accountNumber),
      ifsc: partner.bankDetails?.ifsc || 'Not Provided',
      verified: Boolean(partner.bankDetails?.verified)
    },
    isRevealed: Boolean(revealSensitive)
  };

  const authLedger = await computePartnerAuthoritativeLedger(partnerId, {
    range,
    customStart,
    customEnd,
    search
  });

  return {
    partner: {
      ...partner,
      partnerCode: `DP-${String(partner._id).slice(-6).toUpperCase()}`,
      maskedPhone: revealSensitive ? (partner.user?.phone || '') : maskPhone(partner.user?.phone),
      maskedEmail: revealSensitive ? (partner.user?.email || '') : maskEmail(partner.user?.email),
      city: partner.operatingCity || partner.address?.city || 'Unspecified',
      state: partner.operatingState || partner.address?.state || '',
      servicePincodes: partner.servicePincodes || [],
      serviceCities: partner.serviceCities || [],
      serviceAreas: partner.serviceDetails?.serviceAreas || [],
      bankDetails: authLedger.partnerInfo.bankDetails
    },
    lifetimeMetrics: {
      ...lifetimeMetrics,
      totalEarnedPaise: authLedger.lifetimeSummary.totalEarningsPaise,
      settledPaise: authLedger.lifetimeSummary.settledAmountPaise,
      pendingPaise: authLedger.lifetimeSummary.pendingEarningsPaise,
      processingPaise: authLedger.lifetimeSummary.processingAmountPaise,
      failedPaise: authLedger.lifetimeSummary.failedAmountPaise,
      totalTransactions: authLedger.lifetimeSummary.totalTransactions
    },
    periodMetrics,
    deliveryHistory: filteredHistory,
    activeDeliveries,
    customerDetails,
    deliveryAreaDetails,
    financialLedger: {
      summary: {
        lifetimeEarningsPaise: authLedger.lifetimeSummary.totalEarningsPaise,
        approvedEarningsPaise: authLedger.lifetimeSummary.approvedEarningsPaise,
        pendingSettlementPaise: authLedger.lifetimeSummary.pendingEarningsPaise,
        processingAmountPaise: authLedger.lifetimeSummary.processingAmountPaise,
        settledPaise: authLedger.lifetimeSummary.settledAmountPaise,
        failedAmountPaise: authLedger.lifetimeSummary.failedAmountPaise,
        totalTransactions: authLedger.lifetimeSummary.totalTransactions,
        completedDeliveries: authLedger.lifetimeSummary.completedDeliveries,
        customerDeliveryChargesCollectedPaise: lifetimeMetrics.customerDeliveryChargesPaise
      },
      periodSummary: authLedger.periodSummary,
      deliveries: authLedger.deliveries,
      orderEarnings: authLedger.deliveries.map((d) => ({
        orderId: d.orderId,
        orderNumber: d.orderNumber,
        deliveryId: d.deliveryId,
        customerName: d.customerName,
        locality: d.locality || '',
        city: d.city || '',
        pincode: d.pincode || '',
        orderDate: d.deliveryDate,
        deliveryDate: d.deliveryDate,
        deliveryStatus: 'DELIVERED',
        customerDeliveryChargePaise: d.deliveryChargePaise,
        baseDeliveryEarningPaise: d.partnerEarningPaise,
        paidAmountPaise: d.paidAmountPaise,
        remainingPayablePaise: d.remainingPayablePaise,
        incentivesPaise: 0,
        bonusPaise: 0,
        penaltiesPaise: 0,
        adjustmentsPaise: 0,
        netPartnerEarningPaise: d.partnerEarningPaise,
        payoutStatus: d.paymentStatus,
        transactionId: d.transactionId,
        paymentDate: d.paymentDate,
        paymentMethod: d.paymentMethod,
        paymentProofUrl: d.paymentProofUrl,
        receiptNumber: d.receiptNumber,
        settlementId: d.settlementId
      })),
      settlements: authLedger.settlements
    },
    analytics: {
      dailySeries,
      stationSeries,
      statusBreakdown,
      latestTrackingPings: trackingPings.slice(0, 20)
    },
    reviewsAndComplaints: {
      reviews,
      tickets,
      avgDeliveryRating: reviews.length
        ? Number((reviews.reduce((s, rv) => s + (rv.deliveryRating || 5), 0) / reviews.length).toFixed(2))
        : (partner.rating?.average || 4.9)
    },
    documents,
    activityTimeline: activityTimeline.slice(0, 150),
    filterMetadata: {
      pincodes: Array.from(new Set(allDeliveryRows.map((r) => r.pincode).filter(Boolean))).sort(),
      cities: Array.from(new Set(allDeliveryRows.map((r) => r.city).filter(Boolean))).sort(),
      statuses: Array.from(new Set(allDeliveryRows.map((r) => r.deliveryStatus).filter(Boolean))).sort()
    }
  };
}

/**
 * Full Delivery Inspection for a single Order/Delivery (Timeline, Doorstep SLA, Financial Split, OTP/Proof, GPS, Audit Reveal)
 */
export async function getDeliveryFullInspection({
  orderId,
  revealSensitive = false,
  adminUser = null,
  ipAddress = '',
  purpose = 'Admin delivery order inspection'
}) {
  const query = mongoose.Types.ObjectId.isValid(orderId)
    ? { _id: orderId }
    : { orderNumber: orderId };

  const order = await Order.findOne(query)
    .populate('customer', 'name phone email')
    .populate('vendor', 'kitchenName ownerName phone email address serviceCities servicePincodes fssaiLicense')
    .populate({
      path: 'deliveryPartner',
      populate: { path: 'user', select: 'name phone email' }
    })
    .select('+deliveryOTP.devDisplayOtp +vendorPickupOTP.devDisplayOtp')
    .lean();

  if (!order) {
    throw Object.assign(new Error('Delivery order not found'), { statusCode: 404 });
  }

  let resolvedPartner = order.deliveryPartner;
  if (!resolvedPartner && order.deliveryPartnerId) {
    resolvedPartner = await DeliveryPartner.findById(order.deliveryPartnerId)
      .populate('user', 'name phone email')
      .lean();
  }

  const assignment = await DeliveryAssignment.findOne({ order: order._id })
    .sort({ createdAt: -1 })
    .lean();

  if (!resolvedPartner && assignment?.deliveryPartner) {
    resolvedPartner = await DeliveryPartner.findById(assignment.deliveryPartner)
      .populate('user', 'name phone email')
      .lean();
  }

  const [payment, refund, trackingPings, reviews, tickets, auditLogs] = await Promise.all([
    Payment.findOne({ order: order._id }).lean(),
    Refund.findOne({ order: order._id }).lean(),
    DeliveryTracking.find({ order: order._id }).sort({ recordedAt: 1 }).lean(),
    Review.find({ order: order._id }).populate('customer', 'name').lean(),
    SupportTicket.find({ order: order._id }).sort({ createdAt: -1 }).lean(),
    AuditLog.find({ entity: 'Order', entityId: String(order._id) }).sort({ createdAt: -1 }).lean()
  ]);

  if (revealSensitive && adminUser) {
    await auditService.logAction({
      adminId: adminUser._id,
      adminName: adminUser.name || 'Super Admin',
      role: adminUser.role || 'SUPER_ADMIN',
      action: 'REVEAL_SENSITIVE_DELIVERY_DATA',
      entity: 'Order',
      entityId: order._id,
      previousValue: { phoneMasked: true },
      newValue: { revealedFields: ['customerPhone', 'customerEmail', 'partnerPhone'] },
      ipAddress,
      notes: purpose
    });
  }

  const timelineResult = await buildChronologicalTimeline({
    order,
    assignment,
    partner: resolvedPartner,
    payment,
    refund,
    auditLogs
  });

  // Delivery ETA / address serviceability metadata
  const deliveryEtaSummary = {
    estimatedDeliveryMinutes: order.estimatedDeliveryMinutes || 35,
    estimatedDeliveryAt: order.estimatedDeliveryAt || null,
    distanceKm: order.distanceKm || null,
    city: order.deliveryAddress?.city || '',
    pincode: order.deliveryAddress?.pincode || ''
  };

  // Build transparent split financials: Customer Payment vs Partner Earnings
  const customerDeliveryChargePaise = deriveCustomerDeliveryChargePaise(order, assignment);
  const partnerEarningPaise = derivePartnerEarningPaise(order, assignment);

  const customerPaymentBreakdown = {
    mrpPaise: order.pricing?.mrpPaise || order.pricing?.foodSubtotalPaise || 0,
    itemDiscountPaise: order.pricing?.itemDiscountPaise || 0,
    couponDiscountPaise: order.pricing?.couponDiscountPaise || order.pricing?.discountPaise || 0,
    foodSubtotalPaise: order.pricing?.subtotalPaise || order.pricing?.foodSubtotalPaise || 0,
    deliveryFeePaise: customerDeliveryChargePaise,
    platformFeePaise: order.pricing?.platformFeePaise || 0,
    taxPaise: order.pricing?.taxPaise || 0,
    totalPayablePaise: order.pricing?.totalPayablePaise || 0,
    paymentStatus: order.paymentStatus || payment?.status || 'PENDING',
    paymentMethod: payment?.method || order.payment?.gateway || 'ONLINE',
    transactionId: payment?.gatewayPaymentId || order.payment?.transactionId || 'N/A',
    paidAt: order.payment?.paidAt || payment?.updatedAt || null,
    refund: refund || (order.refund?.amountPaise ? order.refund : null)
  };

  const partnerEarningsBreakdown = {
    partnerId: resolvedPartner?._id || null,
    partnerCode: resolvedPartner?._id ? `DP-${String(resolvedPartner._id).slice(-6).toUpperCase()}` : 'Unassigned',
    partnerName: resolvedPartner?.fullName || 'Unassigned',
    customerDeliveryChargePaise,
    baseDeliveryFeeEarnedPaise: partnerEarningPaise,
    incentivesPaise: 0,
    bonusPaise: 0,
    penaltiesPaise: 0,
    adjustmentsPaise: 0,
    netPartnerEarningPaise: partnerEarningPaise,
    payoutStatus: order.deliverySettlementStatus || assignment?.settlementStatus || (order.orderStatus === 'DELIVERED' ? 'PENDING' : 'NOT_APPLICABLE'),
    isCreditedToWallet: Boolean(order.deliveryEarningsCredited),
    settlementId: assignment?.settlementId || null
  };

  return {
    order: {
      _id: order._id,
      orderNumber: order.orderNumber,
      deliveryId: assignment?._id ? `DEL-${String(assignment._id).slice(-6).toUpperCase()}` : `DEL-${String(order._id).slice(-6).toUpperCase()}`,
      orderStatus: order.orderStatus,
      assignmentStatus: assignment?.status || null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items || [],
      cancellationReason: order.cancellationReason || '',
      rejectionReason: order.rejectionReason || '',
      deliveryFailureReason: order.deliveryFailureReason || '',
      deliveryNotes: order.deliveryNotes || ''
    },
    customerAndDeliveryAddress: {
      customerId: order.customer?._id || order.customer,
      recipientName: order.deliveryAddress?.recipientName || order.customer?.name || 'Customer',
      phone: revealSensitive ? (order.deliveryAddress?.phone || order.customer?.phone || '') : maskPhone(order.deliveryAddress?.phone || order.customer?.phone || ''),
      customerEmail: revealSensitive ? (order.customer?.email || '') : maskEmail(order.customer?.email || ''),
      isSensitiveRevealed: Boolean(revealSensitive),
      deliveryAddress: order.deliveryAddress || {},
      estimatedDeliveryMinutes: order.estimatedDeliveryMinutes || 35,
      estimatedDeliveryAt: order.estimatedDeliveryAt || null
    },
    vendorDetails: {
      _id: order.vendor?._id,
      kitchenName: order.vendor?.kitchenName || 'Jain Kitchen',
      ownerName: order.vendor?.ownerName || '',
      phone: revealSensitive ? (order.vendor?.phone || '') : maskPhone(order.vendor?.phone || ''),
      address: order.vendor?.address || '',
      fssaiNumber: order.vendor?.fssaiLicense || ''
    },
    deliveryPartnerDetails: resolvedPartner ? {
      _id: resolvedPartner._id,
      partnerCode: `DP-${String(resolvedPartner._id).slice(-6).toUpperCase()}`,
      fullName: resolvedPartner.fullName,
      phone: revealSensitive ? (resolvedPartner.user?.phone || '') : maskPhone(resolvedPartner.user?.phone || ''),
      vehicleType: resolvedPartner.vehicle?.vehicleType || '',
      vehicleNumber: resolvedPartner.vehicle?.vehicleNumber || '',
      rating: resolvedPartner.rating?.average || 4.9,
      isOnline: resolvedPartner.isOnline,
      dutyStatus: resolvedPartner.dutyStatus,
      currentLocation: resolvedPartner.currentLocation || null
    } : null,
    deliveryEtaSummary,
    customerPaymentBreakdown,
    partnerEarningsBreakdown,
    deliveryProof: {
      vendorPickupOtpVerified: Boolean(order.vendorPickupOTP?.isVerified),
      vendorPickupVerifiedAt: order.vendorPickupOTP?.verifiedAt || null,
      vendorPickupOtpDisplay: order.vendorPickupOTP?.devDisplayOtp || null,
      customerDeliveryOtpVerified: Boolean(order.deliveryOTP?.isVerified),
      customerDeliveryVerifiedAt: order.deliveryOTP?.verifiedAt || null,
      customerDeliveryOtpDisplay: order.deliveryOTP?.devDisplayOtp || null,
      deliveryProofPhotoUrl: order.deliveryProofUrl || null
    },
    gpsTrackingTrail: trackingPings,
    chronologicalTimeline: timelineResult.timeline,
    milestoneChecklist: timelineResult.milestoneChecklist,
    reviews,
    tickets,
    auditLogs
  };
}

/**
 * Admin Report Delivery Issue (creates immutable DeliveryEvent + SupportTicket + AuditLog)
 */
export async function reportDeliveryIssueAdmin({
  orderId,
  issueType = 'DELIVERY_ISSUE',
  subject = '',
  notes = '',
  priority = 'HIGH',
  adminUser,
  ipAddress = ''
}) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw Object.assign(new Error('Order not found'), { statusCode: 404 });
  }
  if (!notes || notes.trim().length < 5) {
    throw Object.assign(new Error('Detailed operational issue notes are required (min 5 chars)'), { statusCode: 400 });
  }

  const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const ticket = await SupportTicket.create({
    ticketNumber,
    raisedBy: adminUser._id,
    role: 'ADMIN',
    order: order._id,
    category: issueType || 'Delivery Issue',
    subject: subject || `Admin Delivery Issue: ${issueType} (${order.orderNumber})`,
    description: notes,
    status: 'OPEN',
    priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority) ? priority : 'HIGH',
    internalNotes: [{
      note: notes,
      author: adminUser.name || 'Super Admin',
      createdAt: new Date()
    }]
  });

  const event = await recordDeliveryEvent({
    orderId: order._id,
    deliveryPartnerId: order.deliveryPartner || order.deliveryPartnerId || null,
    eventType: 'ADMIN_ISSUE_REPORTED',
    title: `Admin Logged Delivery Issue (${issueType})`,
    previousStatus: order.orderStatus,
    newStatus: order.orderStatus,
    actorType: 'ADMIN',
    actorId: adminUser._id,
    actorName: adminUser.name || 'Super Admin',
    notes: `${issueType}: ${notes}`,
    isException: true,
    metadata: { ticketId: ticket._id, ticketNumber, issueType, priority }
  });

  await auditService.logAction({
    adminId: adminUser._id,
    adminName: adminUser.name || 'Super Admin',
    role: adminUser.role || 'SUPER_ADMIN',
    action: 'REPORT_DELIVERY_ISSUE',
    entity: 'Order',
    entityId: order._id,
    newValue: { ticketNumber, issueType, priority, notes },
    ipAddress,
    notes
  });

  broadcastEvent('order_updated', { orderId: order._id, orderNumber: order.orderNumber });
  return { ticket, event };
}
