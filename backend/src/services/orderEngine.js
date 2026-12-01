import { Order } from '../models/Order.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { commissionEngine } from './commissionEngine.js';
import { generateNumericOTP, hashString } from '../utils/helpers.js';
import { ENV } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { notifyOrderChange, broadcastEvent } from '../utils/socket.js';
import { recordDeliveryEvent, mapStatusToEventMeta } from './deliveryEventService.js';

// Enforced state transition table
const ALLOWED_TRANSITIONS = {
  ORDER_PLACED: ['PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'CANCELLED'],
  PAYMENT_PENDING: ['PAYMENT_CONFIRMED', 'CANCELLED'],
  PAYMENT_CONFIRMED: ['VENDOR_ACCEPTED', 'VENDOR_REJECTED', 'CANCELLED', 'REFUND_INITIATED'],
  VENDOR_ACCEPTED: ['PREPARING', 'CANCELLED', 'REFUND_INITIATED'],
  PREPARING: ['PACKED', 'CANCELLED'],
  PACKED: ['READY_FOR_PICKUP', 'PICKED_UP', 'CANCELLED'],
  READY_FOR_PICKUP: ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION', 'CANCELLED', 'DELIVERY_FAILED'],
  PICKED_UP: ['IN_TRANSIT', 'ARRIVED_AT_STATION', 'DELIVERED', 'DELIVERY_FAILED'],
  IN_TRANSIT: ['ARRIVED_AT_STATION', 'DELIVERED', 'DELIVERY_FAILED'],
  ARRIVED_AT_STATION: ['DELIVERED', 'DELIVERY_FAILED'],
  DELIVERED: [],
  VENDOR_REJECTED: ['REFUND_INITIATED'],
  CANCELLED: ['REFUND_INITIATED'],
  DELIVERY_FAILED: ['REFUND_INITIATED'],
  REFUND_INITIATED: ['REFUNDED'],
  REFUNDED: []
};

export class OrderEngine {
  /**
   * Transition order state with validation & history log
   */
  async transitionStatus(orderId, newStatus, changedBy = 'SYSTEM', note = '') {
    const order = await Order.findById(orderId).select('+deliveryOTP.code +vendorPickupOTP.code');
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    const currentStatus = order.orderStatus;
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];

    if (!allowed.includes(newStatus) && changedBy !== 'SUPER_ADMIN') {
      throw new Error(`Invalid state transition: Cannot transition from ${currentStatus} to ${newStatus}`);
    }

    order.orderStatus = newStatus;
    order.statusHistory.push({
      status: newStatus,
      timestamp: new Date(),
      changedBy,
      note
    });

    // Generate Delivery OTP when food is packed, ready, picked up, or arriving at platform
    if (['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'].includes(newStatus) && (!order.deliveryOTP || !order.deliveryOTP.code)) {
      const rawDeliveryOtp = generateNumericOTP(4);
      order.deliveryOTP = {
        code: hashString(rawDeliveryOtp),
        devDisplayOtp: rawDeliveryOtp,
        attemptCount: 0,
        isVerified: false
      };
    }

    // Generate Vendor Pickup OTP if needed
    if (newStatus === 'PACKED' && (!order.vendorPickupOTP || !order.vendorPickupOTP.code)) {
      const rawPickupOtp = generateNumericOTP(4);
      order.vendorPickupOTP = {
        code: hashString(rawPickupOtp),
        devDisplayOtp: rawPickupOtp,
        isVerified: false
      };
    }

    // If order confirmed, ensure ledgers are booked
    if (newStatus === 'PAYMENT_CONFIRMED') {
      order.paymentStatus = 'PAID';
      await commissionEngine.recordOrderLedgers(order);
    }

    // Complete active delivery assignment and release delivery partner back to AVAILABLE
    if (newStatus === 'DELIVERED' && order.deliveryPartner) {
      try {
        await DeliveryAssignment.updateMany(
          { order: order._id, deliveryPartner: order.deliveryPartner, status: { $in: ['OFFERED', 'ACCEPTED'] } },
          { status: 'COMPLETED' }
        );

        const remainingActive = await Order.countDocuments({
          deliveryPartner: order.deliveryPartner,
          _id: { $ne: order._id },
          orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] }
        });

        const partner = await DeliveryPartner.findById(order.deliveryPartner);
        if (partner) {
          partner.totalDeliveries = (partner.totalDeliveries || 0) + 1;
          if (remainingActive === 0) {
            partner.dutyStatus = partner.isOnline ? 'AVAILABLE' : 'OFFLINE';
          }
          await partner.save();

          broadcastEvent('delivery_partner_updated', {
            partnerId: partner._id,
            dutyStatus: partner.dutyStatus,
            isOnline: partner.isOnline,
            totalDeliveries: partner.totalDeliveries
          });
        }
      } catch (err) {
        logger.error(`Error completing delivery partner assignment: ${err.message}`);
      }
    }

    if (['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(newStatus) && order.deliveryPartner) {
      try {
        await DeliveryAssignment.updateMany(
          { order: order._id, deliveryPartner: order.deliveryPartner, status: { $in: ['OFFERED', 'ACCEPTED'] } },
          { status: 'CANCELLED' }
        );

        const remainingActive = await Order.countDocuments({
          deliveryPartner: order.deliveryPartner,
          _id: { $ne: order._id },
          orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] }
        });

        if (remainingActive === 0) {
          const partner = await DeliveryPartner.findById(order.deliveryPartner);
          if (partner) {
            partner.dutyStatus = partner.isOnline ? 'AVAILABLE' : 'OFFLINE';
            await partner.save();
            broadcastEvent('delivery_partner_updated', {
              partnerId: partner._id,
              dutyStatus: partner.dutyStatus,
              isOnline: partner.isOnline
            });
          }
        }
      } catch (err) {
        logger.error(`Error releasing delivery partner on cancellation: ${err.message}`);
      }
    }

    await order.save();
    logger.info(`Order ${order.orderNumber} transitioned: ${currentStatus} -> ${newStatus} by ${changedBy}`);
    notifyOrderChange(order, 'order_updated');

    const evtMeta = mapStatusToEventMeta(newStatus);
    const resolvedActorType = changedBy?.includes('VENDOR')
      ? 'VENDOR'
      : changedBy?.includes('DELIVERY_PARTNER')
        ? 'DELIVERY_PARTNER'
        : changedBy?.includes('CUSTOMER')
          ? 'CUSTOMER'
          : changedBy?.includes('ADMIN')
            ? 'ADMIN'
            : 'SYSTEM';

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: order.deliveryPartner || order.deliveryPartnerId || null,
      eventType: evtMeta.eventType,
      title: evtMeta.title,
      previousStatus: currentStatus,
      newStatus,
      actorType: resolvedActorType,
      actorName: changedBy || 'System',
      notes: note || '',
      isException: Boolean(evtMeta.isException),
      metadata: {
        orderNumber: order.orderNumber,
        stationCode: order.deliveryStationCode,
        trainNumber: order.trainNumber
      }
    });

    if (newStatus === 'ARRIVED_AT_STATION') {
      broadcastEvent('order_arrived_station', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: newStatus,
        station: order.deliveryStationCode,
        timestamp: new Date()
      });
      broadcastEvent('delivery_location_updated', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: newStatus,
        station: order.deliveryStationCode,
        timestamp: new Date()
      });
    }

    if (newStatus === 'DELIVERED') {
      broadcastEvent('order_delivered', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: newStatus,
        deliveredAt: new Date()
      });
    }

    return order;
  }

  /**
   * Verify Pickup OTP entered by delivery partner at vendor's kitchen
   */
  async verifyPickupOTP(orderId, inputOtp) {
    const order = await Order.findById(orderId).select('+vendorPickupOTP.code');
    if (!order) {
      return { success: false, message: 'Order not found' };
    }

    if (order.orderStatus !== 'READY_FOR_PICKUP' && order.orderStatus !== 'PACKED') {
      return { success: false, message: `Cannot pick up order in status ${order.orderStatus}` };
    }

    const inputHash = hashString(inputOtp);
    if (inputHash !== order.vendorPickupOTP?.code && inputOtp !== order.vendorPickupOTP?.devDisplayOtp) {
      return { success: false, message: 'Invalid Pickup OTP provided.' };
    }

    order.vendorPickupOTP.isVerified = true;
    order.vendorPickupOTP.verifiedAt = new Date();
    await order.save();

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: order.deliveryPartner || order.deliveryPartnerId || null,
      eventType: 'PICKUP_OTP_VERIFIED',
      title: 'Vendor Pickup OTP Verified',
      previousStatus: order.orderStatus,
      newStatus: 'PICKED_UP',
      actorType: 'DELIVERY_PARTNER',
      actorName: 'Delivery Partner',
      notes: 'Package handed over at vendor kitchen after OTP verification'
    });

    await this.transitionStatus(orderId, 'PICKED_UP', 'DELIVERY_PARTNER', 'Verified with Vendor Pickup OTP');
    return { success: true, message: 'Pickup OTP verified successfully. Order is now PICKED_UP.' };
  }

  /**
   * Verify Delivery OTP given by passenger to delivery partner at platform
   */
  async verifyDeliveryOTP(orderId, inputOtp, deliveryPartnerId) {
    const order = await Order.findById(orderId).select('+deliveryOTP.code');
    if (!order) {
      return { success: false, message: 'Order not found' };
    }

    if (order.deliveryPartner && deliveryPartnerId && order.deliveryPartner.toString() !== deliveryPartnerId.toString()) {
      return { success: false, message: 'Unauthorized delivery partner for this order.' };
    }

    if (order.orderStatus !== 'ARRIVED_AT_STATION' && order.orderStatus !== 'IN_TRANSIT' && order.orderStatus !== 'PICKED_UP') {
      return { success: false, message: `Cannot complete delivery for order in ${order.orderStatus} status.` };
    }

    if (!order.deliveryOTP || (!order.deliveryOTP.code && !order.deliveryOTP.devDisplayOtp)) {
      const rawDeliveryOtp = generateNumericOTP(4);
      order.deliveryOTP = {
        code: hashString(rawDeliveryOtp),
        devDisplayOtp: rawDeliveryOtp,
        attemptCount: 0,
        isVerified: false
      };
      await order.save();
    }

    if (order.deliveryOTP.attemptCount >= 5) {
      return { success: false, message: 'Maximum delivery OTP verification attempts exceeded. Please contact admin support.' };
    }

    const inputHash = hashString(inputOtp);
    const matchesCode = order.deliveryOTP?.code && inputHash === order.deliveryOTP.code;
    const matchesDisplay = order.deliveryOTP?.devDisplayOtp && inputOtp === order.deliveryOTP.devDisplayOtp;

    if (!matchesCode && !matchesDisplay) {
      order.deliveryOTP.attemptCount = (order.deliveryOTP.attemptCount || 0) + 1;
      await order.save();
      return {
        success: false,
        message: `Incorrect Delivery OTP. ${5 - order.deliveryOTP.attemptCount} attempts left.`
      };
    }

    order.deliveryOTP.isVerified = true;
    order.deliveryOTP.verifiedAt = new Date();
    await order.save();

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: order.deliveryPartner || order.deliveryPartnerId || deliveryPartnerId || null,
      eventType: 'DELIVERY_OTP_VERIFIED',
      title: 'Customer Delivery OTP Verified',
      previousStatus: order.orderStatus,
      newStatus: 'DELIVERED',
      actorType: 'DELIVERY_PARTNER',
      actorId: deliveryPartnerId || null,
      actorName: 'Delivery Partner',
      notes: 'Passenger verified 4-digit OTP at train seat'
    });

    await this.transitionStatus(orderId, 'DELIVERED', 'DELIVERY_PARTNER', 'Verified with Passenger Delivery OTP');
    return { success: true, message: 'Delivery OTP verified! Order DELIVERED successfully.' };
  }
}

export const orderEngine = new OrderEngine();

