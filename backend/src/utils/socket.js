import { logger } from './logger.js';

let ioInstance = null;

export function initSocket(io) {
  ioInstance = io;
  logger.info('Socket.IO event dispatcher initialized');
}

export function getIO() {
  return ioInstance;
}

export function broadcastEvent(event, data) {
  if (ioInstance) {
    ioInstance.emit(event, data);
    logger.debug(`Broadcast event: ${event}`);
  }
}

export function notifyOrderChange(order, eventType = 'order_updated') {
  if (ioInstance) {
    const orderIdStr = order._id ? order._id.toString() : String(order.id || '');
    const payload = {
      orderId: orderIdStr,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      pricing: order.pricing,
      deliveryStationCode: order.deliveryStationCode,
      deliveryOTP: order.deliveryOTP,
      statusHistory: order.statusHistory,
      updatedAt: new Date(),
      order
    };

    // 1. Global event broadcast to all multi-portal connected listeners
    ioInstance.emit(eventType, payload);
    ioInstance.emit('order_status_updated', payload);

    // 2. Direct order-specific channels & rooms
    if (orderIdStr) {
      ioInstance.emit(`order_${orderIdStr}`, payload);
      ioInstance.to(`order_${orderIdStr}`).emit('order_updated', payload);
      ioInstance.to(`order_${orderIdStr}`).emit('order_status_updated', payload);
    }
    if (order.orderNumber) {
      ioInstance.emit(`order_${order.orderNumber}`, payload);
      ioInstance.to(`order_${order.orderNumber}`).emit('order_updated', payload);
    }

    ioInstance.emit('dashboard_stats_updated', {
      timestamp: new Date(),
      trigger: eventType,
      orderNumber: order.orderNumber
    });
    logger.info(`⚡ Socket broadcast: Order ${order.orderNumber} -> ${order.orderStatus}`);
  }
}

