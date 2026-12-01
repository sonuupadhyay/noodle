import crypto from 'crypto';
import { DeliveryEvent } from '../models/DeliveryEvent.js';
import { broadcastEvent } from '../utils/socket.js';

const STATUS_TO_EVENT_MAP = {
  ORDER_PLACED: { eventType: 'ORDER_PLACED', title: 'Customer Placed Order' },
  PAYMENT_PENDING: { eventType: 'PAYMENT_INITIATED', title: 'Payment Initiated' },
  PAYMENT_CONFIRMED: { eventType: 'PAYMENT_SUCCESSFUL', title: 'Payment Successful & Order Confirmed' },
  VENDOR_ACCEPTED: { eventType: 'VENDOR_ACCEPTED', title: 'Vendor Accepted Order' },
  PREPARING: { eventType: 'PREPARING_STARTED', title: 'Vendor Started Preparation' },
  COOKING: { eventType: 'PREPARING_STARTED', title: 'Kitchen Cooking In Progress' },
  PACKED: { eventType: 'FOOD_PACKED', title: 'Cooking Completed & Food Packed' },
  READY_FOR_PICKUP: { eventType: 'READY_FOR_PICKUP', title: 'Order Marked Ready for Pickup' },
  PICKED_UP: { eventType: 'ORDER_PICKED_UP', title: 'Order Picked Up by Delivery Partner' },
  IN_TRANSIT: { eventType: 'TRAVELLING_TO_STATION', title: 'Partner Travelling to Railway Station' },
  ARRIVED_AT_STATION: { eventType: 'ARRIVED_AT_STATION', title: 'Partner Reached Railway Station Platform' },
  DELIVERED: { eventType: 'DELIVERY_COMPLETED', title: 'Delivery Completed & Handed Over at Seat' },
  CANCELLED: { eventType: 'CUSTOMER_CANCELLED', title: 'Order Cancelled', isException: true },
  VENDOR_REJECTED: { eventType: 'ADMIN_INTERVENTION', title: 'Vendor Rejected Order', isException: true },
  DELIVERY_FAILED: { eventType: 'DELIVERY_FAILED', title: 'Delivery Failed', isException: true },
  REFUND_INITIATED: { eventType: 'REFUND_INITIATED', title: 'Refund Initiated', isException: true },
  REFUNDED: { eventType: 'REFUND_COMPLETED', title: 'Refund Completed', isException: true },
  ESCALATED: { eventType: 'ADMIN_INTERVENTION', title: 'Admin Escalated Delivery', isException: true }
};

export function mapStatusToEventMeta(status) {
  return STATUS_TO_EVENT_MAP[status] || {
    eventType: status || 'ORDER_EVENT',
    title: (status || 'Operational Event').replace(/_/g, ' '),
    isException: false
  };
}

/**
 * Create an immutable server-timestamped DeliveryEvent record
 */
export async function recordDeliveryEvent({
  orderId,
  deliveryAssignmentId = null,
  deliveryPartnerId = null,
  eventType,
  title,
  previousStatus = '',
  newStatus = '',
  actorType = 'SYSTEM',
  actorId = null,
  actorName = 'System',
  notes = '',
  location = null,
  proofUrl = '',
  isException = false,
  metadata = {}
}) {
  if (!orderId) return null;

  try {
    const eventId = `EVT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const doc = await DeliveryEvent.create({
      eventId,
      order: orderId,
      deliveryAssignment: deliveryAssignmentId || undefined,
      deliveryPartner: deliveryPartnerId || undefined,
      eventType: eventType || 'ORDER_EVENT',
      title: title || (eventType || 'Operational Event').replace(/_/g, ' '),
      previousStatus,
      newStatus,
      timestamp: new Date(),
      actorType,
      actorId: actorId || undefined,
      actorName: actorName || actorType || 'System',
      notes,
      location: location || undefined,
      proofUrl: proofUrl || '',
      isException: Boolean(isException),
      metadata
    });

    broadcastEvent('delivery_event_recorded', {
      eventId: doc.eventId,
      orderId: orderId.toString(),
      deliveryPartnerId: deliveryPartnerId ? deliveryPartnerId.toString() : null,
      eventType: doc.eventType,
      title: doc.title,
      newStatus: doc.newStatus,
      timestamp: doc.timestamp
    });

    return doc;
  } catch (err) {
    console.warn('[DeliveryEventService] Failed to record delivery event:', err.message);
    return null;
  }
}

/**
 * Compiles strictly genuine chronological timeline events from recorded DeliveryEvent,
 * Order statusHistory, DeliveryAssignment timestamps, Payment/Refund logs, OTP logs, and AuditLogs.
 * Never fabricates timestamps for unrecorded historical events.
 */
export function buildChronologicalTimeline({
  order,
  assignment = null,
  deliveryEvents = [],
  payments = [],
  refunds = [],
  auditLogs = []
}) {
  const entries = [];
  const seenKeys = new Set();

  const pushEntry = (item) => {
    if (!item.timestamp) return;
    const ts = new Date(item.timestamp);
    if (Number.isNaN(ts.getTime())) return;
    // Deduplicate identical eventType within 2s unless notes differ
    const bucket = Math.floor(ts.getTime() / 2000);
    const dedupKey = `${item.eventType}_${bucket}_${item.newStatus || ''}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);
    entries.push({
      ...item,
      timestamp: ts.toISOString()
    });
  };

  // 1. Primary immutable DeliveryEvent rows
  (deliveryEvents || []).forEach((ev) => {
    pushEntry({
      eventId: ev.eventId,
      eventType: ev.eventType,
      title: ev.title,
      timestamp: ev.timestamp,
      previousStatus: ev.previousStatus || '',
      newStatus: ev.newStatus || '',
      actorType: ev.actorType || 'SYSTEM',
      actorName: ev.actorName || ev.actorType || 'System',
      notes: ev.notes || '',
      location: ev.location?.label || (ev.location?.coordinates?.length === 2 ? `${ev.location.coordinates[1].toFixed(4)}, ${ev.location.coordinates[0].toFixed(4)}` : ''),
      proofUrl: ev.proofUrl || '',
      isException: Boolean(ev.isException),
      source: 'DELIVERY_EVENT'
    });
  });

  // 2. Payment transactions (recorded gateway timestamps)
  (payments || []).forEach((p) => {
    pushEntry({
      eventId: `PAY-INIT-${p._id.toString().slice(-6)}`,
      eventType: 'PAYMENT_INITIATED',
      title: 'Payment Initiated',
      timestamp: p.createdAt,
      previousStatus: 'ORDER_PLACED',
      newStatus: 'PAYMENT_PENDING',
      actorType: 'PAYMENT_GATEWAY',
      actorName: p.gateway || 'Razorpay',
      notes: `Gateway order ${p.gatewayOrderId || 'created'} for ₹${((p.amountPaise || 0) / 100).toFixed(2)}`,
      isException: false,
      source: 'PAYMENT'
    });
    if (p.status === 'CAPTURED') {
      pushEntry({
        eventId: `PAY-CAP-${p._id.toString().slice(-6)}`,
        eventType: 'PAYMENT_SUCCESSFUL',
        title: 'Payment Successful',
        timestamp: p.updatedAt,
        previousStatus: 'PAYMENT_PENDING',
        newStatus: 'PAYMENT_CONFIRMED',
        actorType: 'PAYMENT_GATEWAY',
        actorName: p.gateway || 'Razorpay',
        notes: `Captured via ${p.method || 'UPI'} (${p.gatewayPaymentId || p.gatewayOrderId || 'Verified'})`,
        isException: false,
        source: 'PAYMENT'
      });
    }
  });

  // 3. Order statusHistory entries (historical & live status transitions)
  (order?.statusHistory || []).forEach((h, idx) => {
    const meta = mapStatusToEventMeta(h.status);
    pushEntry({
      eventId: `HIST-${idx}-${h.status}`,
      eventType: meta.eventType,
      title: meta.title,
      timestamp: h.timestamp,
      previousStatus: '',
      newStatus: h.status,
      actorType: h.changedBy || 'SYSTEM',
      actorName: h.changedBy || 'System',
      notes: h.note || '',
      isException: Boolean(meta.isException),
      source: 'ORDER_HISTORY'
    });
  });

  // 4. Assignment timestamps (offered / accepted / rejected / completed)
  if (assignment) {
    if (assignment.offeredAt || assignment.createdAt) {
      pushEntry({
        eventId: `ASN-OFF-${assignment._id.toString().slice(-6)}`,
        eventType: 'PARTNER_ASSIGNED',
        title: 'Delivery Partner Assigned & Notified',
        timestamp: assignment.offeredAt || assignment.createdAt,
        previousStatus: order?.orderStatus || '',
        newStatus: 'OFFERED',
        actorType: 'SYSTEM',
        actorName: 'Dispatch Engine',
        notes: `Station ${assignment.stationCode} dispatch assigned (${assignment.status})`,
        isException: false,
        source: 'ASSIGNMENT'
      });
    }
    if (assignment.respondedAt && assignment.status === 'ACCEPTED') {
      pushEntry({
        eventId: `ASN-ACC-${assignment._id.toString().slice(-6)}`,
        eventType: 'PARTNER_ACCEPTED',
        title: 'Delivery Partner Accepted Assignment',
        timestamp: assignment.respondedAt,
        previousStatus: 'OFFERED',
        newStatus: 'ACCEPTED',
        actorType: 'DELIVERY_PARTNER',
        actorName: 'Delivery Runner',
        notes: 'Runner accepted delivery task and proceeded toward kitchen',
        isException: false,
        source: 'ASSIGNMENT'
      });
    } else if (assignment.respondedAt && assignment.status === 'REJECTED') {
      pushEntry({
        eventId: `ASN-REJ-${assignment._id.toString().slice(-6)}`,
        eventType: 'PARTNER_UNAVAILABLE',
        title: 'Delivery Partner Declined Assignment',
        timestamp: assignment.respondedAt,
        previousStatus: 'OFFERED',
        newStatus: 'REJECTED',
        actorType: 'DELIVERY_PARTNER',
        actorName: 'Delivery Runner',
        notes: assignment.rejectionReason || 'Partner unavailable',
        isException: true,
        source: 'ASSIGNMENT'
      });
    }
  }

  // 5. Pickup & Delivery OTP verifications
  if (order?.vendorPickupOTP?.verifiedAt) {
    pushEntry({
      eventId: `OTP-PICK-${order._id.toString().slice(-6)}`,
      eventType: 'PICKUP_OTP_VERIFIED',
      title: 'Pickup OTP Verified & Package Quantity Confirmed',
      timestamp: order.vendorPickupOTP.verifiedAt,
      previousStatus: 'READY_FOR_PICKUP',
      newStatus: 'PICKED_UP',
      actorType: 'DELIVERY_PARTNER',
      actorName: 'Delivery Partner & Kitchen',
      notes: 'Kitchen handover OTP verified; sealed meal taken into runner custody',
      isException: false,
      source: 'OTP_VERIFICATION'
    });
  }

  if (order?.deliveryOTP?.verifiedAt) {
    pushEntry({
      eventId: `OTP-DEL-${order._id.toString().slice(-6)}`,
      eventType: 'DELIVERY_OTP_VERIFIED',
      title: 'Delivery OTP Verified & Food Handed Over at Seat',
      timestamp: order.deliveryOTP.verifiedAt,
      previousStatus: 'ARRIVED_AT_STATION',
      newStatus: 'DELIVERED',
      actorType: 'DELIVERY_PARTNER',
      actorName: 'Passenger & Delivery Partner',
      notes: `Passenger verified 4-digit delivery OTP at Coach ${order.coach}, Seat ${order.seat}`,
      isException: false,
      source: 'OTP_VERIFICATION'
    });
  }

  // 6. Refunds & Admin Audit interventions
  (refunds || []).forEach((r) => {
    pushEntry({
      eventId: `REF-${r._id.toString().slice(-6)}`,
      eventType: 'REFUND_INITIATED',
      title: `Refund ${r.status === 'PROCESSED' ? 'Processed' : 'Initiated'}`,
      timestamp: r.processedAt || r.createdAt,
      previousStatus: order?.orderStatus || '',
      newStatus: r.status,
      actorType: 'ADMIN',
      actorName: 'Finance Operations',
      notes: `${r.reason} — ₹${((r.amountPaise || 0) / 100).toFixed(2)}`,
      isException: true,
      source: 'REFUND'
    });
  });

  (auditLogs || []).forEach((a) => {
    if (a.action === 'REVEAL_SENSITIVE_PNR_CUSTOMER_DATA') return; // Access log, not delivery milestone
    pushEntry({
      eventId: `AUD-${a._id.toString().slice(-6)}`,
      eventType: 'ADMIN_INTERVENTION',
      title: `Admin Action: ${a.action.replace(/_/g, ' ')}`,
      timestamp: a.createdAt,
      previousStatus: a.previousValue?.status || '',
      newStatus: a.newValue?.status || '',
      actorType: 'ADMIN',
      actorName: a.adminName || 'Super Admin',
      notes: a.notes || a.newValue?.reason || '',
      isException: ['ESCALATE_ORDER', 'REASSIGN_DELIVERY_PARTNER', 'REASSIGN_VENDOR'].includes(a.action),
      source: 'AUDIT_LOG'
    });
  });

  // Ensure initial ORDER_PLACED if legacy order had empty statusHistory
  if (order?.createdAt && !entries.some((e) => e.eventType === 'ORDER_PLACED')) {
    pushEntry({
      eventId: `ORD-CREATED-${order._id.toString().slice(-6)}`,
      eventType: 'ORDER_PLACED',
      title: 'Customer Placed Order',
      timestamp: order.createdAt,
      previousStatus: '',
      newStatus: 'ORDER_PLACED',
      actorType: 'CUSTOMER',
      actorName: order.passengerName || 'Passenger',
      notes: `Order ${order.orderNumber} created for Train ${order.trainNumber}, Coach ${order.coach}, Seat ${order.seat}`,
      isException: false,
      source: 'ORDER_RECORD'
    });
  }

  entries.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  // Explicit completeness indicators for standard milestones so older orders cleanly report unrecorded checkpoints
  const standardMilestones = [
    { key: 'ORDER_PLACED', label: 'Customer Placed Order' },
    { key: 'PAYMENT_SUCCESSFUL', label: 'Payment Successful' },
    { key: 'VENDOR_ACCEPTED', label: 'Vendor Accepted Order' },
    { key: 'PREPARING_STARTED', label: 'Vendor Started Preparation' },
    { key: 'FOOD_PACKED', label: 'Food Packed & Sealed' },
    { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup' },
    { key: 'PARTNER_ASSIGNED', label: 'Delivery Partner Assigned' },
    { key: 'PARTNER_ACCEPTED', label: 'Partner Accepted Assignment' },
    { key: 'PICKUP_OTP_VERIFIED', label: 'Pickup OTP Verified' },
    { key: 'ORDER_PICKED_UP', label: 'Order Picked Up' },
    { key: 'ARRIVED_AT_STATION', label: 'Partner Reached Railway Station' },
    { key: 'DELIVERY_OTP_VERIFIED', label: 'Delivery OTP Verified' },
    { key: 'DELIVERY_COMPLETED', label: 'Delivery Completed' }
  ];

  const recordedEventTypes = new Set(entries.map((e) => e.eventType));
  const milestoneChecklist = standardMilestones.map((m) => {
    const matched = entries.find((e) => e.eventType === m.key);
    return {
      eventType: m.key,
      label: m.label,
      recorded: Boolean(matched),
      timestamp: matched?.timestamp || null,
      statusText: matched ? 'Recorded' : 'Historical timestamp not recorded'
    };
  });

  return {
    timeline: entries,
    milestoneChecklist,
    recordedCount: entries.length,
    isLegacyPartialHistory: entries.length < 4 && recordedEventTypes.size < 4
  };
}
