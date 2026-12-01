import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { Order } from '../models/Order.js';
import { logger } from '../utils/logger.js';
import { recordDeliveryEvent } from './deliveryEventService.js';

export class DeliveryAssignmentEngine {
  /**
   * Find available online delivery partners serving a station and dispatch assignment offer
   */
  async assignDeliveryPartner(orderId) {
    const order = await Order.findById(orderId);
    if (!order) return null;

    const stationCode = order.deliveryStationCode.toUpperCase();

    // Find online approved delivery partners for this station
    const partners = await DeliveryPartner.find({
      preferredStations: stationCode,
      status: 'APPROVED',
      isOnline: true
    }).populate('user', 'name phone');

    if (!partners || partners.length === 0) {
      logger.warn(`No online delivery partners found for station ${stationCode} (Order: ${order.orderNumber})`);
      return null;
    }

    // Select partner with lowest active assignments
    let selectedPartner = partners[0];
    let minAssignments = Infinity;

    for (const partner of partners) {
      const activeCount = await Order.countDocuments({
        deliveryPartner: partner._id,
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT'] }
      });
      if (activeCount < minAssignments) {
        minAssignments = activeCount;
        selectedPartner = partner;
      }
    }

    // Create assignment record with 15-minute expiry
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const assignment = await DeliveryAssignment.create({
      order: order._id,
      deliveryPartner: selectedPartner._id,
      stationCode,
      status: 'OFFERED',
      payoutPaise: order.pricing.deliveryPartnerPayablePaise || 3500,
      expiresAt
    });

    // Also assign partner tentatively to order
    order.deliveryPartner = selectedPartner._id;
    await order.save();

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryAssignmentId: assignment._id,
      deliveryPartnerId: selectedPartner._id,
      eventType: 'PARTNER_ASSIGNED',
      title: 'Delivery Partner Assigned & Offer Sent',
      previousStatus: order.orderStatus,
      newStatus: 'OFFERED',
      actorType: 'SYSTEM',
      actorName: 'Delivery Assignment Engine',
      notes: `Assigned to ${selectedPartner.fullName} at station ${stationCode}`,
      metadata: { stationCode, payoutPaise: assignment.payoutPaise }
    });

    logger.info(`Assigned Order ${order.orderNumber} to Delivery Partner ${selectedPartner.fullName} (${selectedPartner._id})`);
    return {
      assignment,
      deliveryPartner: selectedPartner
    };
  }
}

export const deliveryAssignmentEngine = new DeliveryAssignmentEngine();

