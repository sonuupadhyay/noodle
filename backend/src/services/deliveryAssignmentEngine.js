import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { Order } from '../models/Order.js';
import { logger } from '../utils/logger.js';
import { recordDeliveryEvent } from './deliveryEventService.js';

export class DeliveryAssignmentEngine {
  /**
   * Find available online delivery partners serving the customer's city/pincode or restaurant
   */
  async assignDeliveryPartner(orderId) {
    const order = await Order.findById(orderId);
    if (!order) return null;

    const city = String(order.deliveryAddress?.city || '').trim();
    const pincode = String(order.deliveryAddress?.pincode || '').trim();

    const ors = [];
    if (pincode) ors.push({ servicePincodes: pincode });
    if (city) ors.push({ operatingCity: new RegExp(`^${city}$`, 'i') });
    if (order.vendor) {
      ors.push({ vendor: order.vendor }, { registeredVendors: order.vendor }, { selectedRestaurantIds: order.vendor });
    }

    let partners = await DeliveryPartner.find({
      ...(ors.length > 0 ? { $or: ors } : {}),
      status: 'APPROVED',
      isOnline: true
    }).populate('user', 'name phone');

    if (!partners || partners.length === 0) {
      partners = await DeliveryPartner.find({
        status: 'APPROVED',
        isOnline: true
      }).populate('user', 'name phone').limit(10);
    }

    if (!partners || partners.length === 0) {
      logger.warn(`No online delivery partners found for ${city || pincode || 'area'} (Order: ${order.orderNumber})`);
      return null;
    }

    // Select partner with lowest active assignments
    let selectedPartner = partners[0];
    let minAssignments = Infinity;

    for (const partner of partners) {
      const activeCount = await Order.countDocuments({
        deliveryPartner: partner._id,
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] }
      });
      if (activeCount < minAssignments) {
        minAssignments = activeCount;
        selectedPartner = partner;
      }
    }

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const assignment = await DeliveryAssignment.create({
      order: order._id,
      deliveryPartner: selectedPartner._id,
      city: city || 'Local',
      pincode: pincode || '',
      status: 'OFFERED',
      payoutPaise: order.pricing.deliveryPartnerPayablePaise || 3500,
      expiresAt
    });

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
      notes: `Assigned to ${selectedPartner.fullName} for delivery in ${city || pincode}`,
      metadata: { city, pincode, payoutPaise: assignment.payoutPaise }
    });

    logger.info(`Assigned Order ${order.orderNumber} to Delivery Partner ${selectedPartner.fullName} (${selectedPartner._id})`);
    return {
      assignment,
      deliveryPartner: selectedPartner
    };
  }
}

export const deliveryAssignmentEngine = new DeliveryAssignmentEngine();
