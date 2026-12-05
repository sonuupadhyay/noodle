import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { User } from '../models/User.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { Order } from '../models/Order.js';
import { logger } from './logger.js';
import mongoose from 'mongoose';

let ioInstance = null;

const ADMIN_ROLES = new Set([
  'SUPER_ADMIN',
  'OPERATIONS_MANAGER',
  'VENDOR_MANAGER',
  'DELIVERY_MANAGER',
  'CUSTOMER_SUPPORT',
  'FINANCE_MANAGER',
  'MARKETING_MANAGER',
  'ADMIN'
]);

export function initSocket(io) {
  ioInstance = io;
  logger.info('Socket.IO event dispatcher initialized');
}

export function getIO() {
  return ioInstance;
}

async function resolveSocketUser(socket) {
  const authHeader = socket.handshake.headers?.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = String(socket.handshake.auth?.token || bearerToken || '').trim();
  if (!token) return null;

  const decoded = jwt.verify(token, ENV.JWT_SECRET);
  const user = await User.findById(decoded.id).select('_id role isActive isVerified isBlocked tokenVersion').lean();
  if (!user || user.isBlocked || user.isActive === false || user.isVerified === false) {
    throw new Error('Unauthorized socket user');
  }
  if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (user.tokenVersion || 0)) {
    throw new Error('Socket session invalidated');
  }

  let vendorId = null;
  let partnerId = null;
  if (user.role === 'VENDOR') {
    const v = await Vendor.findOne({ user: user._id }).select('_id').lean();
    vendorId = v?._id?.toString() || null;
  } else if (user.role === 'DELIVERY_PARTNER') {
    const dp = await DeliveryPartner.findOne({ user: user._id }).select('_id').lean();
    partnerId = dp?._id?.toString() || null;
  }

  return {
    id: user._id.toString(),
    role: user.role,
    vendorId,
    partnerId
  };
}

async function authorizeRoomAccess(user, room) {
  const cleanRoom = String(room || '').trim();
  if (!cleanRoom) return { allowed: false, error: 'Invalid room name' };
  if (!user) return { allowed: false, error: 'Authentication required to join private rooms' };

  if (ADMIN_ROLES.has(user.role)) {
    return { allowed: true };
  }

  if (cleanRoom === 'super_admin_room' || cleanRoom === 'admin_room') {
    return { allowed: false, error: 'Admin authorization required' };
  }
  if (cleanRoom === 'vendors_room') {
    return user.role === 'VENDOR'
      ? { allowed: true }
      : { allowed: false, error: 'Vendor authorization required' };
  }
  if (cleanRoom.startsWith('vendor_')) {
    const targetVendorId = cleanRoom.slice('vendor_'.length);
    return user.role === 'VENDOR' && user.vendorId === targetVendorId
      ? { allowed: true }
      : { allowed: false, error: 'Cannot access another restaurant room' };
  }
  if (cleanRoom === 'delivery_partner_room') {
    return user.role === 'DELIVERY_PARTNER'
      ? { allowed: true }
      : { allowed: false, error: 'Delivery partner authorization required' };
  }
  if (cleanRoom.startsWith('partner_')) {
    const targetPartnerId = cleanRoom.slice('partner_'.length);
    return user.role === 'DELIVERY_PARTNER' && user.partnerId === targetPartnerId
      ? { allowed: true }
      : { allowed: false, error: 'Cannot access another delivery partner room' };
  }
  if (cleanRoom.startsWith('user_') || cleanRoom.startsWith('customer_')) {
    const targetUserId = cleanRoom.includes('customer_')
      ? cleanRoom.slice('customer_'.length)
      : cleanRoom.slice('user_'.length);
    return user.id === targetUserId
      ? { allowed: true }
      : { allowed: false, error: 'Cannot access another user private room' };
  }
  if (cleanRoom.startsWith('order_')) {
    const ref = cleanRoom.slice('order_'.length);
    const query = mongoose.Types.ObjectId.isValid(ref)
      ? { $or: [{ _id: ref }, { orderNumber: ref }] }
      : { orderNumber: ref };
    const order = await Order.findOne(query).select('customer vendor deliveryPartner').lean();
    if (!order) {
      return { allowed: false, error: 'Order not found' };
    }
    const isOrderCustomer = order.customer?.toString() === user.id;
    const isOrderVendor = Boolean(user.vendorId) && order.vendor?.toString() === user.vendorId;
    const isOrderPartner = Boolean(user.partnerId) && order.deliveryPartner?.toString() === user.partnerId;
    if (isOrderCustomer || isOrderVendor || isOrderPartner) {
      return { allowed: true };
    }
    return { allowed: false, error: 'Not authorized to access this order room' };
  }

  return { allowed: false, error: 'Unrecognized or unauthorized room' };
}

export function attachSocketHandlers(io) {
  initSocket(io);

  io.use(async (socket, next) => {
    try {
      socket.data.user = await resolveSocketUser(socket);
      next();
    } catch (err) {
      next(new Error(err.message || 'Unauthorized socket connection'));
    }
  });

  io.on('connection', (socket) => {
    const u = socket.data.user;
    if (u) {
      socket.join(`user_${u.id}`);
      if (ADMIN_ROLES.has(u.role)) {
        socket.join('super_admin_room');
      } else if (u.role === 'VENDOR') {
        socket.join('vendors_room');
        if (u.vendorId) socket.join(`vendor_${u.vendorId}`);
      } else if (u.role === 'DELIVERY_PARTNER') {
        socket.join('delivery_partner_room');
        if (u.partnerId) socket.join(`partner_${u.partnerId}`);
      } else if (u.role === 'CUSTOMER') {
        socket.join(`customer_${u.id}`);
      }
    }

    socket.on('join_room', async (room, ack) => {
      try {
        const verdict = await authorizeRoomAccess(socket.data.user, room);
        if (!verdict.allowed) {
          socket.emit('room_access_denied', { room, error: verdict.error });
          if (typeof ack === 'function') ack({ ok: false, error: verdict.error });
          return;
        }
        socket.join(room);
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Room verification error' });
      }
    });

    socket.on('leave_room', (room) => {
      if (room) socket.leave(String(room));
    });
  });
}

export function broadcastEvent(event, data, targetRooms = null) {
  if (!ioInstance) return;
  if (Array.isArray(targetRooms) && targetRooms.length > 0) {
    ioInstance.to([...new Set(targetRooms)]).emit(event, data);
  } else {
    ioInstance.emit(event, data);
  }
  logger.debug(`Broadcast event: ${event}`);
}

export function notifyOrderChange(order, eventType = 'order_updated') {
  if (!ioInstance || !order) return;

  const orderIdStr = order._id ? order._id.toString() : String(order.id || '');
  const customerId = order.customer?._id ? order.customer._id.toString() : order.customer ? String(order.customer) : '';
  const vendorId = order.vendor?._id ? order.vendor._id.toString() : order.vendor ? String(order.vendor) : '';
  const partnerId = order.deliveryPartner?._id
    ? order.deliveryPartner._id.toString()
    : order.deliveryPartner
    ? String(order.deliveryPartner)
    : '';

  const payload = {
    orderId: orderIdStr,
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    pricing: order.pricing,
    deliveryCity: order.deliveryAddress?.city,
    deliveryOTP: order.deliveryOTP,
    statusHistory: order.statusHistory,
    updatedAt: new Date(),
    order
  };

  // Scope sensitive order events strictly to authorized participants (never broadcast globally to other users/vendors)
  const rooms = ['super_admin_room'];
  if (orderIdStr) rooms.push(`order_${orderIdStr}`);
  if (order.orderNumber) rooms.push(`order_${order.orderNumber}`);
  if (customerId) {
    rooms.push(`user_${customerId}`, `customer_${customerId}`);
  }
  if (vendorId) rooms.push(`vendor_${vendorId}`);
  if (partnerId) rooms.push(`partner_${partnerId}`);

  const scopedRooms = [...new Set(rooms)];
  const emitter = ioInstance.to(scopedRooms);

  const canonicalEvents = new Set([eventType, 'order_updated', 'order_status_updated', 'order-status-updated']);
  if (eventType === 'order_created' || order.orderStatus === 'ORDER_PLACED') {
    canonicalEvents.add('new-order');
  }
  if (order.orderStatus === 'VENDOR_ACCEPTED') canonicalEvents.add('order-accepted');
  if (order.orderStatus === 'VENDOR_REJECTED' || order.orderStatus === 'REJECTED') canonicalEvents.add('order-rejected');
  if (order.orderStatus === 'PREPARING') canonicalEvents.add('food-preparation-started');
  if (order.orderStatus === 'PACKED' || order.orderStatus === 'READY_FOR_PICKUP') canonicalEvents.add('food-ready');
  if (order.orderStatus === 'PICKED_UP') canonicalEvents.add('delivery-picked-up');
  if (order.orderStatus === 'DELIVERED') canonicalEvents.add('delivery-completed');
  if (eventType === 'delivery_assigned') canonicalEvents.add('delivery-assigned');
  if (eventType === 'payment_confirmed' || order.paymentStatus === 'PAID') canonicalEvents.add('payment-status-updated');

  for (const evt of canonicalEvents) {
    emitter.emit(evt, payload);
  }
  if (orderIdStr) emitter.emit(`order_${orderIdStr}`, payload);
  if (order.orderNumber) emitter.emit(`order_${order.orderNumber}`, payload);

  const statsRooms = ['super_admin_room', ...(vendorId ? [`vendor_${vendorId}`] : [])];
  ioInstance.to([...new Set(statsRooms)]).emit('dashboard_stats_updated', {
    timestamp: new Date(),
    trigger: eventType,
    orderNumber: order.orderNumber
  });
  logger.info(`⚡ Socket scoped broadcast: Order ${order.orderNumber} -> ${order.orderStatus}`);
}
