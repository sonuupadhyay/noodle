import crypto from 'crypto';
import mongoose from 'mongoose';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { DeliverySettlement } from '../models/DeliverySettlement.js';
import { Order } from '../models/Order.js';
import '../models/Vendor.js';
import '../models/User.js';
import { Ledger } from '../models/Ledger.js';
import { commissionEngine } from './commissionEngine.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { auditService } from './auditService.js';
import { uploadToCloudinary, uploadBase64ToCloudinary } from './uploadService.js';
import { recordDeliveryEvent } from './deliveryEventService.js';
import { getIO, broadcastEvent } from '../utils/socket.js';

const SETTLED_STATUSES = ['PAID', 'PARTIALLY_PAID', 'PROCESSED', 'APPROVED'];
const VALID_METHODS = ['NEFT', 'IMPS', 'RTGS', 'UPI', 'BANK_TRANSFER', 'OTHER'];

function maskAccountNumber(acc = '') {
  const s = String(acc || '').trim();
  if (!s) return 'Not Provided';
  if (s.length <= 4) return 'XXXX';
  return `${'X'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

function maskPhone(phone = '') {
  const s = String(phone || '').replace(/\s+/g, '');
  if (!s) return 'Not Provided';
  if (s.length <= 4) return 'XXXX';
  return `${'X'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

function maskEmail(email = '') {
  const s = String(email || '').trim();
  if (!s || !s.includes('@')) return 'Not Provided';
  const [local, domain] = s.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

export function deriveOrderPartnerEarningPaise(order, assignment = null) {
  if (order?.pricing?.deliveryPartnerPayablePaise !== undefined && order?.pricing?.deliveryPartnerPayablePaise !== null && order.pricing.deliveryPartnerPayablePaise > 0) {
    return Math.round(Number(order.pricing.deliveryPartnerPayablePaise));
  }
  if (order?.deliveryEarningPaise !== undefined && order?.deliveryEarningPaise !== null && order.deliveryEarningPaise > 0) {
    return Math.round(Number(order.deliveryEarningPaise));
  }
  if (assignment?.partnerEarningPaise !== undefined && assignment?.partnerEarningPaise !== null && assignment.partnerEarningPaise > 0) {
    return Math.round(Number(assignment.partnerEarningPaise));
  }
  if (assignment?.payoutPaise !== undefined && assignment?.payoutPaise !== null && assignment.payoutPaise > 0) {
    return Math.round(Number(assignment.payoutPaise));
  }
  return Math.round(Number(order?.pricing?.deliveryFeePaise || order?.deliveryChargeTotalPaise || 0));
}

export function resolveSettlementDateRange(range = 'all', customStart = null, customEnd = null) {
  const now = new Date();
  let startDate = null;
  let endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);

  switch (String(range || 'all').toLowerCase()) {
    case 'today': {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case 'yesterday': {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
      endDate.setHours(23, 59, 59, 999);
      break;
    }
    case 'last7days': {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case 'last30days': {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case 'thismonth': {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      break;
    }
    case 'previousmonth':
    case 'lastmonth': {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      break;
    }
    case 'thisyear':
    case 'yearly': {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    }
    case 'custom': {
      if (customStart) {
        startDate = new Date(customStart);
        startDate.setHours(0, 0, 0, 0);
      }
      if (customEnd) {
        endDate = new Date(customEnd);
        endDate.setHours(23, 59, 59, 999);
      }
      break;
    }
    case 'all':
    default: {
      startDate = null;
      endDate = null;
      break;
    }
  }
  return { startDate, endDate };
}

async function runWithTransaction(workFn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } catch (err) {
    // Graceful fallback only if MongoDB topology does not support replica-set transactions
    if (String(err.message || '').includes('Transaction numbers are only allowed on a replica set')) {
      return await workFn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

function emitPartnerSettlementSocketEvents(partner, eventPayload) {
  const io = getIO();
  const partnerIdStr = String(partner._id);
  const userIdStr = partner.user?._id ? String(partner.user._id) : (partner.user ? String(partner.user) : null);

  if (io) {
    // Role-scoped rooms for Delivery Partner Portal
    io.to(`partner_${partnerIdStr}`).emit('partner:earning:updated', eventPayload);
    io.to(`partner_${partnerIdStr}`).emit('partner:settlement:created', eventPayload);
    io.to(`partner_${partnerIdStr}`).emit('partner:settlement:updated', eventPayload);
    io.to(`partner_${partnerIdStr}`).emit('partner:payment:completed', eventPayload);

    if (userIdStr) {
      io.to(`user_${userIdStr}`).emit('partner:earning:updated', eventPayload);
      io.to(`user_${userIdStr}`).emit('partner:settlement:created', eventPayload);
      io.to(`user_${userIdStr}`).emit('partner:settlement:updated', eventPayload);
      io.to(`user_${userIdStr}`).emit('partner:payment:completed', eventPayload);
    }

    // Admin ERP room
    io.to('super_admin_room').emit('admin:settlement:updated', eventPayload);
    io.to('super_admin_room').emit('partner:settlement:updated', eventPayload);
  }

  // Fallback compatibility events for connected dashboard listeners
  broadcastEvent('admin:settlement:updated', eventPayload);
  broadcastEvent('settlement_updated', eventPayload);
  broadcastEvent('earnings_updated', eventPayload);
}

/**
 * Authoritative Integer-Paise Financial Calculation Engine for a Delivery Partner
 */
export async function computePartnerAuthoritativeLedger(partnerId, options = {}) {
  const {
    range = 'all',
    customStart = null,
    customEnd = null,
    paymentStatus = 'ALL',
    search = '',
    session = null
  } = options;

  const pQuery = DeliveryPartner.findById(partnerId)
    .populate('user', 'name phone email isActive profilePhotoUrl');
  if (session) pQuery.session(session);
  const partner = await pQuery.lean();
  if (!partner) {
    throw Object.assign(new Error('Delivery partner not found.'), { statusCode: 404 });
  }

  const assignQuery = DeliveryAssignment.find({ deliveryPartner: partner._id });
  if (session) assignQuery.session(session);
  const assignments = await assignQuery.lean();

  const assignOrderIds = assignments.map((a) => a.order).filter(Boolean);
  const ordQuery = Order.find({
    $or: [
      { deliveryPartner: partner._id },
      { deliveryPartnerId: partner._id },
      ...(assignOrderIds.length > 0 ? [{ _id: { $in: assignOrderIds } }] : [])
    ],
    orderStatus: 'DELIVERED'
  })
    .populate('vendor', 'kitchenName ownerName')
    .populate('customer', 'name phone email')
    .sort({ updatedAt: -1, createdAt: -1 });
  if (session) ordQuery.session(session);
  const deliveredOrders = await ordQuery.lean();

  const settleQuery = DeliverySettlement.find({ deliveryPartner: partner._id }).sort({ createdAt: -1 });
  if (session) settleQuery.session(session);
  const settlements = await settleQuery.lean();

  const assignByOrder = new Map(assignments.map((a) => [String(a.order), a]));
  const settlementsByOrder = new Map();
  for (const s of settlements) {
    if (s.order) {
      const oid = String(s.order);
      if (!settlementsByOrder.has(oid)) settlementsByOrder.set(oid, []);
      settlementsByOrder.get(oid).push(s);
    }
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

  let lifetimeTotalPaise = 0;
  let lifetimeSettledPaise = 0;
  let lifetimeProcessingPaise = 0;
  let lifetimeFailedPaise = 0;
  let lifetimePendingPaise = 0;
  let todayEarningsPaise = 0;
  let weeklyEarningsPaise = 0;
  let monthlyEarningsPaise = 0;
  let paidDeliveriesCount = 0;
  let unpaidDeliveriesCount = 0;

  const allDeliveries = deliveredOrders.map((order) => {
    const oid = String(order._id);
    const assign = assignByOrder.get(oid);
    const ordSettlements = settlementsByOrder.get(oid) || [];

    const deliveryChargePaise = Math.round(
      Number(order.pricing?.deliveryFeePaise ?? order.deliveryChargeTotalPaise ?? ((assign?.deliveryCharge || 0) * 100) ?? 0)
    );
    const originalPayablePaise = deriveOrderPartnerEarningPaise(order, assign);

    const activeSettledPaise = ordSettlements
      .filter((s) => SETTLED_STATUSES.includes(s.status))
      .reduce((sum, s) => sum + Math.round(Number(s.paidAmountPaise || s.netPayablePaise || 0)), 0);

    const processingPaise = ordSettlements
      .filter((s) => s.status === 'PROCESSING')
      .reduce((sum, s) => sum + Math.round(Number(s.paidAmountPaise || s.netPayablePaise || 0)), 0);

    const failedPaise = ordSettlements
      .filter((s) => s.status === 'FAILED')
      .reduce((sum, s) => sum + Math.round(Number(s.paidAmountPaise || s.netPayablePaise || 0)), 0);

    // Handle legacy orders marked SETTLED before granular DeliverySettlement records existed
    const isLegacySettled = activeSettledPaise === 0 && order.deliverySettlementStatus === 'SETTLED';
    const effectivePaidPaise = isLegacySettled
      ? originalPayablePaise
      : Math.min(originalPayablePaise, activeSettledPaise);

    const remainingPayablePaise = Math.max(0, originalPayablePaise - effectivePaidPaise);
    const latestValidSettlement = ordSettlements.find((s) => SETTLED_STATUSES.includes(s.status) || s.status === 'PROCESSING') || ordSettlements[0] || null;

    let derivedPaymentStatus = 'PENDING';
    if (remainingPayablePaise === 0 && originalPayablePaise > 0) {
      derivedPaymentStatus = 'PAID';
    } else if (effectivePaidPaise > 0 && remainingPayablePaise > 0) {
      derivedPaymentStatus = 'PARTIALLY_PAID';
    } else if (processingPaise > 0) {
      derivedPaymentStatus = 'PROCESSING';
    } else if (latestValidSettlement?.status === 'FAILED') {
      derivedPaymentStatus = 'FAILED';
    }

    const deliveryCompletedAt = order.deliveryOTP?.verifiedAt || assign?.completedAt || order.updatedAt || order.createdAt;
    const completedDateObj = new Date(deliveryCompletedAt);

    lifetimeTotalPaise += originalPayablePaise;
    lifetimeSettledPaise += effectivePaidPaise;
    lifetimeProcessingPaise += processingPaise;
    lifetimeFailedPaise += failedPaise;
    lifetimePendingPaise += remainingPayablePaise;

    if (completedDateObj >= startOfToday) todayEarningsPaise += originalPayablePaise;
    if (completedDateObj >= startOfWeek) weeklyEarningsPaise += originalPayablePaise;
    if (completedDateObj >= startOfMonth) monthlyEarningsPaise += originalPayablePaise;

    if (derivedPaymentStatus === 'PAID') paidDeliveriesCount += 1;
    else unpaidDeliveriesCount += 1;

    const deliveryId = assign?._id
      ? `DEL-${String(assign._id).slice(-6).toUpperCase()}`
      : `DEL-${oid.slice(-6).toUpperCase()}`;

    return {
      orderId: order._id,
      deliveryId,
      orderNumber: order.orderNumber,
      customerName: order.passengerName || order.customer?.name || 'Passenger',
      vendorName: order.vendor?.kitchenName || 'Jain Kitchen',
      trainNumber: order.trainNumber,
      trainName: order.trainName,
      stationCode: order.deliveryStationCode,
      stationName: order.deliveryStationName,
      coach: order.coach,
      seat: order.seat,
      deliveryDate: deliveryCompletedAt,
      deliveryChargePaise,
      partnerEarningPaise: originalPayablePaise,
      paidAmountPaise: effectivePaidPaise,
      remainingPayablePaise,
      paymentStatus: derivedPaymentStatus,
      settlementId: latestValidSettlement?.settlementId || null,
      transactionId: latestValidSettlement?.transactionReference || latestValidSettlement?.utrNumber || null,
      paymentMethod: latestValidSettlement?.paymentMethod || null,
      paymentDate: latestValidSettlement?.paymentDate || latestValidSettlement?.settledAt || null,
      paymentProofUrl: latestValidSettlement?.paymentProofUrl || '',
      receiptFileUrl: latestValidSettlement?.receiptFileUrl || '',
      receiptNumber: latestValidSettlement?.receiptNumber || '',
      adminNotes: latestValidSettlement?.adminNotes || '',
      verificationMode: latestValidSettlement?.verificationMode || 'ADMIN_RECORDED_PROOF_SUBMITTED',
      settlementTransactions: ordSettlements
    };
  });

  // Apply range & UI filters without corrupting lifetime wallet summary
  const { startDate, endDate } = resolveSettlementDateRange(range, customStart, customEnd);
  const qLower = String(search || '').trim().toLowerCase();

  const filteredDeliveries = allDeliveries.filter((d) => {
    if (startDate && endDate) {
      const dt = new Date(d.deliveryDate).getTime();
      if (dt < startDate.getTime() || dt > endDate.getTime()) return false;
    }
    if (paymentStatus && paymentStatus !== 'ALL' && d.paymentStatus !== paymentStatus) {
      return false;
    }
    if (qLower) {
      const match =
        (d.deliveryId || '').toLowerCase().includes(qLower) ||
        (d.orderNumber || '').toLowerCase().includes(qLower) ||
        (d.customerName || '').toLowerCase().includes(qLower) ||
        (d.trainNumber || '').toLowerCase().includes(qLower) ||
        (d.stationCode || '').toLowerCase().includes(qLower) ||
        (d.transactionId || '').toLowerCase().includes(qLower);
      if (!match) return false;
    }
    return true;
  });

  const periodSummary = {
    completedDeliveries: filteredDeliveries.length,
    totalEarningsPaise: filteredDeliveries.reduce((s, d) => s + d.partnerEarningPaise, 0),
    approvedEarningsPaise: filteredDeliveries.reduce((s, d) => s + d.partnerEarningPaise, 0),
    settledAmountPaise: filteredDeliveries.reduce((s, d) => s + d.paidAmountPaise, 0),
    pendingEarningsPaise: filteredDeliveries.reduce((s, d) => s + d.remainingPayablePaise, 0),
    processingAmountPaise: filteredDeliveries.filter((d) => d.paymentStatus === 'PROCESSING').reduce((s, d) => s + d.remainingPayablePaise, 0),
    failedAmountPaise: filteredDeliveries.filter((d) => d.paymentStatus === 'FAILED').reduce((s, d) => s + d.partnerEarningPaise, 0)
  };

  return {
    partnerInfo: {
      _id: partner._id,
      partnerId: `DP-${String(partner._id).slice(-6).toUpperCase()}`,
      fullName: partner.fullName,
      phone: partner.user?.phone || '',
      maskedPhone: maskPhone(partner.user?.phone),
      email: partner.user?.email || '',
      maskedEmail: maskEmail(partner.user?.email),
      status: partner.status,
      isOnline: partner.isOnline,
      dutyStatus: partner.dutyStatus,
      assignedStations: Array.from(new Set([...(partner.preferredStations || []), ...(partner.serviceStations || [])])),
      bankDetails: {
        accountHolder: partner.bankDetails?.accountHolder || partner.fullName || 'Not Provided',
        bankName: partner.bankDetails?.bankName || 'Not Provided',
        accountNumber: partner.bankDetails?.accountNumber || 'Not Provided',
        maskedAccountNumber: maskAccountNumber(partner.bankDetails?.accountNumber),
        ifsc: partner.bankDetails?.ifsc || 'Not Provided',
        verified: Boolean(partner.bankDetails?.verified),
        updatedAt: partner.updatedAt || null
      }
    },
    lifetimeSummary: {
      completedDeliveries: allDeliveries.length,
      paidDeliveriesCount,
      unpaidDeliveriesCount,
      totalEarningsPaise: lifetimeTotalPaise,
      approvedEarningsPaise: lifetimeTotalPaise,
      pendingEarningsPaise: lifetimePendingPaise,
      processingAmountPaise: lifetimeProcessingPaise,
      settledAmountPaise: lifetimeSettledPaise,
      failedAmountPaise: lifetimeFailedPaise,
      todayEarningsPaise,
      weeklyEarningsPaise,
      monthlyEarningsPaise,
      totalTransactions: settlements.length
    },
    periodSummary,
    deliveries: filteredDeliveries,
    allDeliveries,
    settlements
  };
}

/**
 * Recompute and synchronize partner wallet balances directly from authoritative ledger
 */
export async function recalculatePartnerWallet(partnerId, session = null) {
  const ledger = await computePartnerAuthoritativeLedger(partnerId, { session });
  const updateOps = {
    $set: {
      'earningsPaise.total': ledger.lifetimeSummary.totalEarningsPaise,
      'earningsPaise.paid': ledger.lifetimeSummary.settledAmountPaise,
      'earningsPaise.pendingSettlement': ledger.lifetimeSummary.pendingEarningsPaise,
      totalDeliveries: ledger.lifetimeSummary.completedDeliveries
    }
  };
  await DeliveryPartner.updateOne({ _id: partnerId }, updateOps, session ? { session } : {});
  return ledger;
}

/**
 * Upload real payment evidence (JPG, PNG, PDF) to Cloudinary
 */
export async function uploadDeliveryPaymentProofFile(file) {
  if (!file || !file.buffer) {
    throw Object.assign(new Error('Payment proof file is required.'), { statusCode: 400 });
  }
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
  if (!allowedMimes.includes(file.mimetype)) {
    throw Object.assign(new Error('Unsupported file format. Upload JPG, JPEG, PNG, or PDF.'), { statusCode: 400 });
  }
  if (file.size > 10 * 1024 * 1024) {
    throw Object.assign(new Error('Payment proof exceeds maximum size of 10MB.'), { statusCode: 400 });
  }

  const uploaded = await uploadToCloudinary(file.buffer, {
    folder: 'pavitra-jain-meals/settlements/delivery-proofs',
    resourceType: 'auto',
    tags: ['delivery_settlement', 'payment_proof']
  });

  if (!uploaded?.url) {
    throw Object.assign(new Error('Storage upload did not return a persistent URL.'), { statusCode: 500 });
  }

  return {
    url: uploaded.url,
    publicId: uploaded.publicId || '',
    format: uploaded.format || '',
    bytes: uploaded.bytes || file.size,
    filename: file.originalname || 'payment-proof'
  };
}

/**
 * Admin Manual Payment Settlement Creation (Single Transaction Atomic Execution)
 */
export async function createDeliverySettlement({
  partnerId,
  orderId,
  amountRupees,
  paymentMethod = 'IMPS',
  transactionId,
  paymentDate,
  paymentTime = '',
  paymentProofUrl,
  paymentProofPublicId = '',
  paymentProofFilename = '',
  paymentProofBase64 = '',
  receiptFileUrl = '',
  adminNotes = '',
  initialStatus = 'PAID',
  adminUser,
  ipAddress = ''
}) {
  if (!partnerId || !mongoose.Types.ObjectId.isValid(partnerId)) {
    throw Object.assign(new Error('Valid delivery partner ID is required.'), { statusCode: 400 });
  }
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw Object.assign(new Error('Valid delivery order ID is required.'), { statusCode: 400 });
  }

  const normalizedTxn = String(transactionId || '').trim();
  if (!normalizedTxn || normalizedTxn.length < 4) {
    throw Object.assign(new Error('Valid Bank Transaction ID / UTR Number is mandatory (minimum 4 characters).'), { statusCode: 400 });
  }

  const normalizedMethod = String(paymentMethod || 'IMPS').toUpperCase();
  if (!VALID_METHODS.includes(normalizedMethod)) {
    throw Object.assign(new Error(`Invalid payment method. Must be one of: ${VALID_METHODS.join(', ')}`), { statusCode: 400 });
  }

  const paidAmountPaise = Math.round(Number(amountRupees) * 100);
  if (!Number.isFinite(paidAmountPaise) || paidAmountPaise <= 0) {
    throw Object.assign(new Error('Settlement amount must be strictly greater than ₹0.00.'), { statusCode: 400 });
  }

  // Resolve persistent payment proof URL (never allow browser blob: URLs)
  let resolvedProofUrl = String(paymentProofUrl || '').trim();
  let resolvedProofPublicId = String(paymentProofPublicId || '').trim();

  if (resolvedProofUrl.startsWith('blob:')) {
    throw Object.assign(new Error('Temporary browser blob URLs cannot be saved as payment proof. Please upload the file cleanly.'), { statusCode: 400 });
  }

  if (!resolvedProofUrl && paymentProofBase64 && String(paymentProofBase64).startsWith('data:')) {
    const up = await uploadBase64ToCloudinary(paymentProofBase64, {
      folder: 'pavitra-jain-meals/settlements/delivery-proofs',
      resourceType: 'auto'
    });
    resolvedProofUrl = up.url || '';
    resolvedProofPublicId = up.publicId || '';
  }

  if (!resolvedProofUrl || (!resolvedProofUrl.startsWith('https://') && !resolvedProofUrl.startsWith('http://'))) {
    throw Object.assign(new Error('Payment proof screenshot or PDF is mandatory and must be uploaded to storage.'), { statusCode: 400 });
  }

  // Reject duplicate transaction references upfront
  const duplicateTxn = await DeliverySettlement.findOne({
    $or: [
      { activeTransactionKey: normalizedTxn.toUpperCase() },
      { transactionReference: normalizedTxn, status: { $nin: ['FAILED', 'REJECTED', 'REVERSED'] } }
    ]
  }).lean();

  if (duplicateTxn) {
    throw Object.assign(
      new Error(`Duplicate Transaction ID rejected: "${normalizedTxn}" is already recorded on settlement ${duplicateTxn.settlementId || duplicateTxn.settlementBatchId}.`),
      { statusCode: 409 }
    );
  }

  const partner = await DeliveryPartner.findById(partnerId).populate('user', 'name phone email').lean();
  if (!partner) {
    throw Object.assign(new Error('Delivery partner not found.'), { statusCode: 404 });
  }

  const order = await Order.findById(orderId).lean();
  if (!order) {
    throw Object.assign(new Error('Order not found.'), { statusCode: 404 });
  }

  const assignment = await DeliveryAssignment.findOne({ order: order._id, deliveryPartner: partner._id }).lean();
  const isOwner =
    String(order.deliveryPartner) === String(partner._id) ||
    String(order.deliveryPartnerId) === String(partner._id) ||
    Boolean(assignment);

  if (!isOwner) {
    throw Object.assign(new Error('This delivery order does not belong to the selected delivery partner.'), { statusCode: 400 });
  }

  if (order.orderStatus !== 'DELIVERED') {
    throw Object.assign(new Error(`Only DELIVERED orders are eligible for settlement. Current status: ${order.orderStatus}.`), { statusCode: 400 });
  }

  // Execute atomic DB transaction
  let txResult;
  try {
    txResult = await runWithTransaction(async (session) => {
      const ledgerBefore = await computePartnerAuthoritativeLedger(partner._id, { session });
      const deliveryRow = ledgerBefore.allDeliveries.find((d) => String(d.orderId) === String(order._id));

      if (!deliveryRow) {
        throw Object.assign(new Error('Eligible delivery earning record not found.'), { statusCode: 404 });
      }
      if (deliveryRow.remainingPayablePaise <= 0 || deliveryRow.paymentStatus === 'PAID') {
        throw Object.assign(new Error('This delivery is already fully PAID and cannot be settled again.'), { statusCode: 409 });
      }
      if (paidAmountPaise > deliveryRow.remainingPayablePaise) {
        throw Object.assign(
          new Error(`Payment amount ₹${(paidAmountPaise / 100).toFixed(2)} exceeds remaining unpaid balance ₹${(deliveryRow.remainingPayablePaise / 100).toFixed(2)}.`),
          { statusCode: 400 }
        );
      }

      const remainingAfterPaise = Math.max(0, deliveryRow.remainingPayablePaise - paidAmountPaise);
      let finalSettlementStatus = 'PAID';
      if (String(initialStatus).toUpperCase() === 'PROCESSING') {
        finalSettlementStatus = 'PROCESSING';
      } else if (remainingAfterPaise > 0) {
        finalSettlementStatus = 'PARTIALLY_PAID';
      }

      const dateCode = new Date().toISOString().slice(2, 10).replace(/-/g, '');
      const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      const settlementId = `SET-DEL-${dateCode}-${suffix}`;
      const receiptNumber = `REC-DEL-${Date.now().toString().slice(-8)}-${suffix}`;
      const parsedPayDate = paymentDate ? new Date(paymentDate) : new Date();
      const deliveryDateObj = new Date(deliveryRow.deliveryDate || order.createdAt);

      const [settlement] = await DeliverySettlement.create([{
        settlementId,
        settlementBatchId: settlementId,
        deliveryPartner: partner._id,
        order: order._id,
        orderNumber: order.orderNumber,
        deliveryAssignment: assignment?._id || undefined,
        deliveryId: deliveryRow.deliveryId,
        periodStart: deliveryDateObj,
        periodEnd: deliveryDateObj,
        deliveryCount: 1,
        baseEarningsPaise: deliveryRow.partnerEarningPaise,
        originalPayablePaise: deliveryRow.partnerEarningPaise,
        incentivesPaise: 0,
        netPayablePaise: deliveryRow.remainingPayablePaise,
        paidAmountPaise,
        remainingBalancePaise: remainingAfterPaise,
        paymentMethod: normalizedMethod,
        transactionReference: normalizedTxn,
        activeTransactionKey: normalizedTxn.toUpperCase(),
        utrNumber: normalizedTxn,
        bankReference: normalizedTxn,
        paymentDate: parsedPayDate,
        paymentTime: paymentTime || parsedPayDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        paymentProofUrl: resolvedProofUrl,
        paymentProofPublicId: resolvedProofPublicId,
        paymentProofFilename: paymentProofFilename || 'payment-proof',
        receiptFileUrl: receiptFileUrl || '',
        receiptNumber,
        adminNotes: adminNotes || `Admin Recorded / Bank Transfer Proof Submitted (${normalizedMethod})`,
        verificationMode: 'ADMIN_RECORDED_PROOF_SUBMITTED',
        status: finalSettlementStatus,
        submittedBy: adminUser?._id,
        submittedByName: adminUser?.name || 'Super Admin',
        approvedBy: adminUser?._id,
        settledAt: finalSettlementStatus === 'PAID' || finalSettlementStatus === 'PARTIALLY_PAID' ? parsedPayDate : null,
        statusHistory: [{
          status: finalSettlementStatus,
          timestamp: new Date(),
          changedBy: adminUser?.name || 'Super Admin',
          adminId: adminUser?._id,
          notes: `Settled ₹${(paidAmountPaise / 100).toFixed(2)} via ${normalizedMethod}. Ref: ${normalizedTxn}`
        }]
      }], session ? { session } : {});

      // Update Order settlement status ONLY as PAID/SETTLED when entire remaining balance becomes 0
      const orderSettleStatus =
        finalSettlementStatus === 'PROCESSING'
          ? 'PROCESSING'
          : (remainingAfterPaise === 0 ? 'SETTLED' : 'PARTIALLY_SETTLED');

      const totalPaidOnOrderAfter = deliveryRow.paidAmountPaise + (finalSettlementStatus === 'PROCESSING' ? 0 : paidAmountPaise);

      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            deliveryPaidPaise: totalPaidOnOrderAfter,
            deliverySettlementStatus: orderSettleStatus,
            deliverySettlementId: settlement._id
          }
        },
        session ? { session } : {}
      );

      if (assignment?._id) {
        await DeliveryAssignment.updateOne(
          { _id: assignment._id },
          { $set: { settlementStatus: orderSettleStatus } },
          session ? { session } : {}
        );
      }

      if (finalSettlementStatus !== 'PROCESSING') {
        await commissionEngine.postBalancedJournal({
          referenceType: 'SETTLEMENT',
          referenceId: settlementId,
          adminUser,
          session,
          entries: [
            {
              entryType: 'DELIVERY_PAYOUT',
              ledgerAccount: 'FLEET',
              accountName: 'Delivery Fleet Payable Clearing',
              direction: 'DEBIT',
              amountPaise: paidAmountPaise,
              partyType: 'DELIVERY_PARTNER',
              partyId: String(partner._id),
              description: `Delivery payout for ${deliveryRow.deliveryId} (${order.orderNumber}) via ${normalizedMethod}. Ref: ${normalizedTxn}`
            },
            {
              entryType: 'BANK_CLEARING',
              ledgerAccount: 'BANK',
              accountName: 'Platform Settlement Bank Account',
              direction: 'CREDIT',
              amountPaise: paidAmountPaise,
              partyType: 'DELIVERY_PARTNER',
              partyId: String(partner._id),
              description: `Bank transfer to runner ${partner.fullName} (${order.orderNumber}). Ref: ${normalizedTxn}`
            }
          ]
        });
      }

      const ledgerAfter = await recalculatePartnerWallet(partner._id, session);
      return { settlement, deliveryRow, ledgerAfter, remainingAfterPaise, receiptNumber };
    });
  } catch (err) {
    if (err.code === 11000) {
      throw Object.assign(new Error(`Duplicate transaction reference "${normalizedTxn}" detected at database constraint level.`), { statusCode: 409 });
    }
    throw err;
  }

  const { settlement, deliveryRow, ledgerAfter, remainingAfterPaise, receiptNumber } = txResult;

  // Record DeliveryEvent + Immutable AuditLog
  await recordDeliveryEvent({
    orderId: order._id,
    deliveryAssignmentId: assignment?._id || null,
    deliveryPartnerId: partner._id,
    eventType: remainingAfterPaise === 0 ? 'EARNINGS_SETTLED' : 'PARTIAL_SETTLEMENT_RECORDED',
    title: remainingAfterPaise === 0
      ? `Delivery Payment Settled (₹${(paidAmountPaise / 100).toFixed(2)})`
      : `Partial Settlement Recorded (₹${(paidAmountPaise / 100).toFixed(2)})`,
    previousStatus: deliveryRow.paymentStatus,
    newStatus: settlement.status,
    actorType: 'ADMIN',
    actorId: adminUser?._id,
    actorName: adminUser?.name || 'Super Admin',
    proofUrl: resolvedProofUrl,
    notes: `Method: ${normalizedMethod} | Ref: ${normalizedTxn} | Remaining: ₹${(remainingAfterPaise / 100).toFixed(2)}`,
    metadata: {
      settlementId: settlement.settlementId,
      receiptNumber,
      paidAmountPaise,
      remainingAfterPaise
    }
  });

  await auditService.logAction({
    adminId: adminUser?._id,
    adminName: adminUser?.name || 'Super Admin',
    role: adminUser?.role || 'SUPER_ADMIN',
    action: 'SETTLE_DELIVERY_PAYMENT',
    entity: 'DeliverySettlement',
    entityId: settlement._id,
    previousValue: {
      remainingPayablePaise: deliveryRow.remainingPayablePaise,
      paymentStatus: deliveryRow.paymentStatus
    },
    newValue: {
      settlementId: settlement.settlementId,
      deliveryId: deliveryRow.deliveryId,
      orderNumber: order.orderNumber,
      paidAmountPaise,
      remainingBalancePaise: remainingAfterPaise,
      transactionReference: normalizedTxn,
      paymentMethod: normalizedMethod,
      paymentProofUrl: resolvedProofUrl,
      status: settlement.status
    },
    ipAddress,
    notes: adminNotes || `Bank transfer proof recorded (${normalizedTxn})`
  });

  // Single Deduplicated In-App Notification for Delivery Partner
  if (partner.user?._id && settlement.status !== 'PROCESSING') {
    const existsNotif = await Notification.findOne({
      recipient: partner.user._id,
      type: 'SETTLEMENT_PROCESSED',
      'metadata.settlementId': settlement.settlementId
    }).lean();

    if (!existsNotif) {
      const formattedPayDate = new Date(settlement.paymentDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      await Notification.create({
        recipient: partner.user._id,
        role: 'DELIVERY_PARTNER',
        type: 'SETTLEMENT_PROCESSED',
        orderId: order._id,
        title: 'Payment Received Successfully',
        message: `Your delivery payment has been settled. Delivery ID: ${deliveryRow.deliveryId} | Amount Paid: ₹${(paidAmountPaise / 100).toFixed(2)} | Transaction ID: ${normalizedTxn} | Method: ${normalizedMethod} | Date: ${formattedPayDate} | Status: ${settlement.status}. Receipt is available in Earnings & Settlements.`,
        metadata: {
          settlementId: settlement.settlementId,
          deliveryId: deliveryRow.deliveryId,
          orderNumber: order.orderNumber,
          paidAmountPaise,
          transactionId: normalizedTxn,
          paymentMethod: normalizedMethod,
          status: settlement.status
        }
      });
    }
  }

  // Real-time Socket.IO broadcasts to authorized partner + admin rooms
  emitPartnerSettlementSocketEvents(partner, {
    partnerId: String(partner._id),
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    deliveryId: deliveryRow.deliveryId,
    settlementId: settlement.settlementId,
    receiptNumber,
    paidAmountPaise,
    remainingBalancePaise: remainingAfterPaise,
    paymentMethod: normalizedMethod,
    transactionId: normalizedTxn,
    paymentDate: settlement.paymentDate,
    paymentProofUrl: resolvedProofUrl,
    status: settlement.status,
    wallet: ledgerAfter.lifetimeSummary,
    timestamp: new Date()
  });

  broadcastEvent('finance:updated', { trigger: 'delivery_settlement_created', partnerId: String(partner._id), settlementId: settlement.settlementId });
  broadcastEvent('finance:ledger:posted', { referenceId: settlement.settlementId, type: 'DELIVERY_PAYOUT' });

  return {
    settlement,
    receiptNumber,
    remainingBalancePaise: remainingAfterPaise,
    wallet: ledgerAfter.lifetimeSummary
  };
}

/**
 * Authorized Reversal / Failed / Clearance Update (never deletes original payment)
 */
export async function updateOrReverseDeliverySettlement({
  settlementId,
  action,
  reason,
  adminUser,
  ipAddress = ''
}) {
  if (!reason || String(reason).trim().length < 5) {
    throw Object.assign(new Error('Mandatory audit reason (minimum 5 characters) is required for settlement adjustments.'), { statusCode: 400 });
  }

  const query = mongoose.Types.ObjectId.isValid(settlementId)
    ? { _id: settlementId }
    : { settlementId };

  const settlement = await DeliverySettlement.findOne(query);
  if (!settlement) {
    throw Object.assign(new Error('Settlement transaction record not found.'), { statusCode: 404 });
  }

  const partner = await DeliveryPartner.findById(settlement.deliveryPartner).populate('user', 'name').lean();
  const prevStatus = settlement.status;
  const upperAction = String(action || '').toUpperCase();

  let targetStatus = prevStatus;
  if (upperAction === 'REVERSE') {
    if (prevStatus === 'REVERSED') {
      throw Object.assign(new Error('Settlement is already reversed.'), { statusCode: 400 });
    }
    targetStatus = 'REVERSED';
  } else if (upperAction === 'MARK_FAILED') {
    targetStatus = 'FAILED';
  } else if (upperAction === 'MARK_PAID') {
    if (prevStatus !== 'PROCESSING') {
      throw Object.assign(new Error('Only PROCESSING settlements can be marked PAID via clearance.'), { statusCode: 400 });
    }
    targetStatus = settlement.remainingBalancePaise === 0 ? 'PAID' : 'PARTIALLY_PAID';
  } else {
    throw Object.assign(new Error('Unsupported action. Use REVERSE, MARK_FAILED, or MARK_PAID.'), { statusCode: 400 });
  }

  const ledgerAfter = await runWithTransaction(async (session) => {
    settlement.status = targetStatus;
    if (targetStatus === 'REVERSED' || targetStatus === 'FAILED') {
      settlement.activeTransactionKey = undefined; // Allow re-settlement cleanly if needed while keeping transactionReference permanently
      settlement.reversalDetails = {
        reversedAt: new Date(),
        reversedBy: adminUser?._id,
        reversedByName: adminUser?.name || 'Super Admin',
        reason: String(reason).trim()
      };
    } else if (targetStatus === 'PAID' || targetStatus === 'PARTIALLY_PAID') {
      settlement.settledAt = new Date();
    }

    settlement.statusHistory.push({
      status: targetStatus,
      timestamp: new Date(),
      changedBy: adminUser?.name || 'Super Admin',
      adminId: adminUser?._id,
      notes: String(reason).trim()
    });
    await settlement.save(session ? { session } : {});

    // Recompute order payment state & partner wallet atomically
    const tempLedger = await computePartnerAuthoritativeLedger(settlement.deliveryPartner, { session });
    if (settlement.order) {
      const ordRow = tempLedger.allDeliveries.find((d) => String(d.orderId) === String(settlement.order));
      const newOrdStatus = ordRow?.paymentStatus === 'PAID'
        ? 'SETTLED'
        : ordRow?.paymentStatus === 'PARTIALLY_PAID'
          ? 'PARTIALLY_SETTLED'
          : ordRow?.paymentStatus === 'PROCESSING'
            ? 'PROCESSING'
            : ordRow?.paymentStatus === 'FAILED'
              ? 'FAILED'
              : 'PENDING';

      await Order.updateOne(
        { _id: settlement.order },
        {
          $set: {
            deliveryPaidPaise: ordRow?.paidAmountPaise || 0,
            deliverySettlementStatus: newOrdStatus
          }
        },
        session ? { session } : {}
      );
      if (settlement.deliveryAssignment) {
        await DeliveryAssignment.updateOne(
          { _id: settlement.deliveryAssignment },
          { $set: { settlementStatus: newOrdStatus } },
          session ? { session } : {}
        );
      }
    }

    return await recalculatePartnerWallet(settlement.deliveryPartner, session);
  });

  await auditService.logAction({
    adminId: adminUser?._id,
    adminName: adminUser?.name || 'Super Admin',
    role: adminUser?.role || 'SUPER_ADMIN',
    action: `DELIVERY_SETTLEMENT_${upperAction}`,
    entity: 'DeliverySettlement',
    entityId: settlement._id,
    previousValue: { status: prevStatus, paidAmountPaise: settlement.paidAmountPaise },
    newValue: { status: targetStatus, reason },
    ipAddress,
    notes: reason
  });

  if (settlement.order) {
    await recordDeliveryEvent({
      orderId: settlement.order,
      deliveryPartnerId: settlement.deliveryPartner,
      eventType: `SETTLEMENT_${targetStatus}`,
      title: `Settlement ${targetStatus}: ${settlement.settlementId}`,
      previousStatus: prevStatus,
      newStatus: targetStatus,
      actorType: 'ADMIN',
      actorId: adminUser?._id,
      actorName: adminUser?.name || 'Super Admin',
      notes: reason,
      isException: targetStatus === 'REVERSED' || targetStatus === 'FAILED'
    });
  }

  if (partner) {
    emitPartnerSettlementSocketEvents(partner, {
      partnerId: String(partner._id),
      orderId: settlement.order ? String(settlement.order) : null,
      orderNumber: settlement.orderNumber,
      settlementId: settlement.settlementId,
      status: targetStatus,
      wallet: ledgerAfter.lifetimeSummary,
      timestamp: new Date()
    });
  }

  return { settlement, wallet: ledgerAfter.lifetimeSummary };
}

/**
 * Global Delivery Settlement Dashboard Overview for Admin ERP
 */
export async function getDeliverySettlementDashboardAdmin(filters = {}) {
  const { range = 'all', customStart, customEnd, status = 'ALL', search = '' } = filters;
  const partners = await DeliveryPartner.find({})
    .populate('user', 'name phone email')
    .sort({ createdAt: -1 })
    .lean();

  const partnerLedgers = await Promise.all(
    partners.map((p) => computePartnerAuthoritativeLedger(p._id, { range, customStart, customEnd }))
  );

  const unpaidDeliveries = [];
  for (const ledger of partnerLedgers) {
    for (const d of ledger.deliveries) {
      if (d.paymentStatus !== 'PAID') {
        unpaidDeliveries.push({
          ...d,
          partnerMongoId: ledger.partnerInfo._id,
          partnerId: ledger.partnerInfo.partnerId,
          partnerName: ledger.partnerInfo.fullName,
          bankDetails: ledger.partnerInfo.bankDetails
        });
      }
    }
  }

  const recentSettlements = await DeliverySettlement.find({})
    .populate('deliveryPartner', 'fullName bankDetails')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const recentAudits = await AuditLog.find({ entity: 'DeliverySettlement' })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const totals = {
    totalPartners: partnerLedgers.length,
    totalEarningsPaise: partnerLedgers.reduce((s, l) => s + l.lifetimeSummary.totalEarningsPaise, 0),
    pendingEarningsPaise: partnerLedgers.reduce((s, l) => s + l.lifetimeSummary.pendingEarningsPaise, 0),
    settledAmountPaise: partnerLedgers.reduce((s, l) => s + l.lifetimeSummary.settledAmountPaise, 0),
    processingAmountPaise: partnerLedgers.reduce((s, l) => s + l.lifetimeSummary.processingAmountPaise, 0),
    unpaidDeliveriesCount: unpaidDeliveries.length
  };

  return {
    totals,
    partnerLedgers: partnerLedgers
      .filter((l) => (status === 'ALL' ? true : l.partnerInfo.status === status))
      .filter((l) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          l.partnerInfo.fullName.toLowerCase().includes(q) ||
          l.partnerInfo.partnerId.toLowerCase().includes(q)
        );
      })
      .map((l) => ({
        partner: l.partnerInfo,
        lifetimeSummary: l.lifetimeSummary,
        periodSummary: l.periodSummary
      })),
    unpaidDeliveries,
    recentSettlements,
    recentAudits
  };
}

/**
 * Authorized Settlement Receipt Payload (Admin or Owning Partner Only)
 */
export async function getSettlementReceiptData(settlementId, requesterUser) {
  const query = mongoose.Types.ObjectId.isValid(settlementId)
    ? { _id: settlementId }
    : { settlementId };

  const settlement = await DeliverySettlement.findOne(query)
    .populate({
      path: 'deliveryPartner',
      populate: { path: 'user', select: 'name phone email' }
    })
    .populate('order', 'orderNumber trainNumber trainName deliveryStationCode deliveryStationName coach seat passengerName createdAt')
    .lean();

  if (!settlement) {
    throw Object.assign(new Error('Settlement receipt not found.'), { statusCode: 404 });
  }

  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER', 'OPERATIONS_MANAGER', 'DELIVERY_MANAGER'].includes(requesterUser?.role);
  if (!isAdmin) {
    const ownerUserId = String(settlement.deliveryPartner?.user?._id || settlement.deliveryPartner?.user || '');
    if (!ownerUserId || ownerUserId !== String(requesterUser?._id || '')) {
      throw Object.assign(new Error('Unauthorized access to delivery partner settlement receipt.'), { statusCode: 403 });
    }
  }

  return {
    receiptNumber: settlement.receiptNumber || `REC-${String(settlement._id).slice(-8).toUpperCase()}`,
    settlementId: settlement.settlementId || settlement.settlementBatchId,
    status: settlement.status,
    verificationMode: settlement.verificationMode || 'ADMIN_RECORDED_PROOF_SUBMITTED',
    verificationLabel: settlement.verificationMode === 'BANK_GATEWAY_VERIFIED'
      ? 'Bank Gateway Verified'
      : 'Admin Recorded / Bank Transfer Proof Submitted',
    deliveryPartner: {
      partnerId: `DP-${String(settlement.deliveryPartner?._id || '').slice(-6).toUpperCase()}`,
      fullName: settlement.deliveryPartner?.fullName || 'Delivery Partner',
      maskedPhone: maskPhone(settlement.deliveryPartner?.user?.phone),
      bankAccountHolder: settlement.deliveryPartner?.bankDetails?.accountHolder || '',
      bankName: settlement.deliveryPartner?.bankDetails?.bankName || '',
      maskedAccountNumber: maskAccountNumber(settlement.deliveryPartner?.bankDetails?.accountNumber),
      ifsc: settlement.deliveryPartner?.bankDetails?.ifsc || ''
    },
    delivery: {
      deliveryId: settlement.deliveryId || `DEL-${String(settlement.order?._id || '').slice(-6).toUpperCase()}`,
      orderNumber: settlement.orderNumber || settlement.order?.orderNumber || 'N/A',
      trainNumber: settlement.order?.trainNumber || '',
      stationCode: settlement.order?.deliveryStationCode || '',
      coach: settlement.order?.coach || '',
      seat: settlement.order?.seat || '',
      deliveryDate: settlement.periodStart || settlement.order?.createdAt
    },
    financials: {
      originalPayablePaise: settlement.originalPayablePaise || settlement.baseEarningsPaise || settlement.netPayablePaise,
      paidAmountPaise: settlement.paidAmountPaise || settlement.netPayablePaise,
      remainingBalancePaise: settlement.remainingBalancePaise || 0,
      paymentMethod: settlement.paymentMethod || 'IMPS',
      transactionId: settlement.transactionReference || settlement.utrNumber || 'N/A',
      utrNumber: settlement.utrNumber || settlement.transactionReference || 'N/A',
      paymentDate: settlement.paymentDate || settlement.settledAt || settlement.createdAt,
      paymentTime: settlement.paymentTime || ''
    },
    paymentProofUrl: settlement.paymentProofUrl || '',
    receiptFileUrl: settlement.receiptFileUrl || '',
    adminNotes: settlement.adminNotes || '',
    submittedByName: settlement.submittedByName || 'Super Admin',
    createdAt: settlement.createdAt
  };
}
