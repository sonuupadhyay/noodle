import { Order } from '../models/Order.js';
import { railwayService } from '../integrations/railway/railway.provider.js';
import { Notification } from '../models/Notification.js';
import { logger } from '../utils/logger.js';

export class TrainDelayMonitor {
  /**
   * Check all active orders and poll live running status
   */
  async checkActiveOrderTrains() {
    const activeOrders = await Order.find({
      orderStatus: { $in: ['PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP', 'PICKED_UP'] }
    });

    if (activeOrders.length === 0) return { checkedCount: 0 };

    let updatedCount = 0;
    for (const order of activeOrders) {
      try {
        const liveStatus = await railwayService.getLiveTrainStatus(order.trainNumber, order.deliveryStationCode);
        if (liveStatus?.data) {
          const delayMinutes = liveStatus.data.delayMinutes || 0;
          if (delayMinutes !== order.currentDelayMinutes) {
            const oldDelay = order.currentDelayMinutes;
            order.currentDelayMinutes = delayMinutes;
            order.expectedArrival = liveStatus.data.expectedArrivalIST;
            await order.save();

            // Create notification for customer
            await Notification.create({
              recipient: order.customer,
              role: 'CUSTOMER',
              title: `Train Running Update - Train ${order.trainNumber}`,
              message: `Your train ${order.trainNumber} (${order.trainName}) is currently delayed by ${delayMinutes} mins. Expected arrival at ${order.deliveryStationCode}: ${order.expectedArrival}.`,
              type: 'TRAIN_DELAY',
              orderId: order._id
            });

            updatedCount++;
            logger.info(`Train status updated for Order ${order.orderNumber}: Delay was ${oldDelay}m, now ${delayMinutes}m`);
          }
        }
      } catch (err) {
        logger.warn(`Failed checking train status for order ${order.orderNumber}: ${err.message}`);
      }
    }

    return { checkedCount: activeOrders.length, updatedCount };
  }
}

export const trainDelayMonitor = new TrainDelayMonitor();

