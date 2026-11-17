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
    ioInstance.emit(eventType, {
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      pricing: order.pricing,
      deliveryStationCode: order.deliveryStationCode,
      updatedAt: new Date()
    });
    ioInstance.emit('dashboard_stats_updated', {
      timestamp: new Date(),
      trigger: eventType,
      orderNumber: order.orderNumber
    });
  }
}

