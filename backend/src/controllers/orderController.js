import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { FoodItem } from '../models/FoodItem.js';
import { Payment } from '../models/Payment.js';
import { Coupon } from '../models/Coupon.js';
import { Notification } from '../models/Notification.js';
import { feasibilityEngine } from '../services/feasibilityEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { platformFeeService } from '../services/platformFeeService.js';
import { orderEngine } from '../services/orderEngine.js';
import { deliveryAssignmentEngine } from '../services/deliveryAssignmentEngine.js';
import { generateOrderNumber, generateNumericOTP, hashString } from '../utils/helpers.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { notifyOrderChange, broadcastEvent } from '../utils/socket.js';
import { recordDeliveryEvent } from '../services/deliveryEventService.js';

export async function previewOrderPlatformFee(req, res, next) {
  try {
    const body = req.method === 'GET' ? req.query : req.body;
    const foodSubtotalPaise = Math.max(0, Math.round(Number(body?.foodSubtotalPaise || 0)));
    const vendorId = body?.vendorId || null;
    const snapshot = await platformFeeService.calculatePlatformFee({
      foodSubtotalPaise,
      vendorId
    });
    const resolvedRule = await platformFeeService.resolveActiveRuleForVendor(vendorId);
    return sendSuccess(res, {
      ...snapshot,
      activeRule: resolvedRule.effectiveRule
    });
  } catch (err) {
    next(err);
  }
}

export async function validateOrderFeasibility(req, res, next) {
  try {
    const { vendorId, stationCode, trainEtaMinutes = 90, itemsCount = 1 } = req.body;

    const result = await feasibilityEngine.checkFeasibility({
      trainEtaMinutesFromNow: trainEtaMinutes,
      vendorId,
      stationCode,
      orderQuantity: itemsCount
    });

    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function createOrder(req, res, next) {
  try {
    const {
      vendorId,
      trainNumber,
      trainName,
      pnrNumber,
      boardingStation,
      destinationStation,
      deliveryStationCode,
      deliveryStationName,
      coach,
      seat,
      passengerName,
      passengerPhone,
      alternatePhone,
      journeyDate,
      expectedArrival,
      scheduledArrival,
      expectedPlatformArrival,
      items,
      couponCode
    } = req.body;

    if (!items || items.length === 0) {
      return sendError(res, 'Order must contain at least one food item.', 400);
    }

    // 1. Calculate Food Subtotal & Configured Dynamic Delivery Charges
    let foodSubtotalPaise = 0;
    let configuredDeliveryFeePaise = 0;
    let mrpTotalPaise = 0;
    let itemDiscountTotalPaise = 0;
    const orderItems = [];
    const deliveryFeeBreakdown = [];

    for (const item of items) {
      const food = await FoodItem.findById(item.foodItemId);
      if (!food) {
        return sendError(res, `Food item ${item.name || item.foodItemId} not found.`, 404);
      }
      const unitMrp = food.pricePaise || (food.price ? Math.round(food.price * 100) : 0);
      const unitSelling = food.discountPricePaise || food.pricePaise || unitMrp;
      const effectiveMrp = Math.max(unitMrp, unitSelling);

      const subtotal = unitSelling * item.quantity;
      const itemMrpTotal = effectiveMrp * item.quantity;
      const itemDisc = Math.max(0, (effectiveMrp - unitSelling) * item.quantity);

      foodSubtotalPaise += subtotal;
      mrpTotalPaise += itemMrpTotal;
      itemDiscountTotalPaise += itemDisc;

      const itemDeliveryPaise = food.deliveryChargePaise !== undefined
        ? food.deliveryChargePaise
        : (food.deliveryCharge ? Math.round(food.deliveryCharge * 100) : 0);
      
      // Fixed per-order delivery charge: calculated once per order, never multiplied by quantity
      if (itemDeliveryPaise > configuredDeliveryFeePaise) {
        configuredDeliveryFeePaise = itemDeliveryPaise;
      }

      deliveryFeeBreakdown.push({
        foodItemId: food._id,
        name: food.name,
        quantity: item.quantity,
        perItemDeliveryChargePaise: itemDeliveryPaise,
        totalDeliveryChargePaise: itemDeliveryPaise,
        applicableDeliveryChargePaise: itemDeliveryPaise
      });

      orderItems.push({
        foodItem: food._id,
        name: food.name,
        quantity: item.quantity,
        pricePaise: unitSelling,
        mrpPaise: effectiveMrp,
        subtotalPaise: subtotal,
        deliveryCharge: itemDeliveryPaise / 100,
        deliveryChargePaise: itemDeliveryPaise,
        specialInstructions: item.specialInstructions || ''
      });
    }

    // Fallback to configured global delivery fee if no dish-specific delivery fee was set
    if (configuredDeliveryFeePaise === 0) {
      const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
      configuredDeliveryFeePaise = settings?.financial?.defaultDeliveryFeePaise ?? settings?.financial?.deliveryFeePaise ?? 2000;
    }

    // 2. Validate and Apply Coupon if provided
    let customDiscountPaise = 0;
    let appliedCouponData = null;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase(), isActive: true });
      if (coupon && (!coupon.minOrderPaise || foodSubtotalPaise >= coupon.minOrderPaise)) {
        let disc = 0;
        if (coupon.discountType === 'PERCENTAGE') {
          disc = Math.round((foodSubtotalPaise * coupon.discountValue) / 100);
          if (coupon.maxDiscountPaise && disc > coupon.maxDiscountPaise) {
            disc = coupon.maxDiscountPaise;
          }
        } else {
          disc = coupon.discountValue * 100;
        }
        customDiscountPaise = Math.min(disc, foodSubtotalPaise);
        appliedCouponData = {
          code: coupon.code,
          discountPaise: customDiscountPaise
        };
      }
    }

    // 3. Compute Pricing via Commission Engine with Configured Dynamic Delivery Fee & 5-Row Snapshot
    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise,
      vendorId,
      customDiscountPaise,
      configuredDeliveryFeePaise,
      mrpPaise: mrpTotalPaise,
      itemDiscountPaise: itemDiscountTotalPaise
    });

    const orderNumber = generateOrderNumber();

    // 4. Generate initial Pickup OTP and Delivery OTP
    const rawDeliveryOtp = generateNumericOTP(4);
    const rawPickupOtp = generateNumericOTP(4);

    const order = await Order.create({
      orderNumber,
      customer: req.user._id,
      vendor: vendorId,
      trainNumber,
      trainName: trainName || `Train ${trainNumber}`,
      pnrNumber: pnrNumber || '',
      boardingStation: boardingStation || '',
      destinationStation: destinationStation || '',
      deliveryStationCode: deliveryStationCode.toUpperCase(),
      deliveryStationName: deliveryStationName || deliveryStationCode,
      coach: coach.toUpperCase(),
      seat: seat.toUpperCase(),
      passengerName: passengerName || req.user.name,
      passengerPhone: passengerPhone || req.user.phone,
      alternatePhone,
      journeyDate: new Date(journeyDate || Date.now()),
      expectedArrival: expectedArrival || '18:30',
      scheduledArrival: scheduledArrival || '18:30',
      expectedPlatformArrival: expectedPlatformArrival || expectedArrival || '18:30',
      items: orderItems,
      pricing,
      deliveryChargeTotal: pricing.deliveryFeePaise / 100,
      deliveryChargeTotalPaise: pricing.deliveryFeePaise,
      deliveryFeeBreakdown,
      deliveryEarning: pricing.deliveryPartnerPayablePaise / 100,
      deliveryEarningPaise: pricing.deliveryPartnerPayablePaise,
      deliverySettlementStatus: 'PENDING',
      deliveryEarningsCredited: false,
      coupon: appliedCouponData || undefined,
      orderStatus: 'ORDER_PLACED',
      statusHistory: [{
        status: 'ORDER_PLACED',
        timestamp: new Date(),
        changedBy: 'CUSTOMER',
        note: 'Order placed by customer at seat ' + seat
      }],
      deliveryOTP: {
        code: hashString(rawDeliveryOtp),
        devDisplayOtp: rawDeliveryOtp
      },
      vendorPickupOTP: {
        code: hashString(rawPickupOtp),
        devDisplayOtp: rawPickupOtp
      },
      paymentStatus: 'PENDING'
    });

    // Create payment intent
    const payment = await Payment.create({
      transactionId: `TXN-${orderNumber}`,
      order: order._id,
      customer: req.user._id,
      amountPaise: pricing.totalPayablePaise,
      gateway: 'RAZORPAY_MOCK',
      gatewayOrderId: `pay_ord_${orderNumber}`,
      status: 'CREATED'
    });

    // Note: Do NOT clear cart here - cart is preserved if payment is cancelled or abandoned
    // Cart will be cleared automatically in verifyPayment once payment is confirmed

    notifyOrderChange(order, 'order_created');

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: order.deliveryPartner || null,
      eventType: 'ORDER_PLACED',
      title: 'Customer Placed Order',
      newStatus: 'ORDER_PLACED',
      actorType: 'CUSTOMER',
      actorId: req.user._id,
      actorName: passengerName || req.user.name || 'Customer',
      notes: `Order placed for train ${trainNumber}, coach ${coach}, seat ${seat}`
    });

    await recordDeliveryEvent({
      orderId: order._id,
      eventType: 'PAYMENT_INITIATED',
      title: 'Payment Initiated',
      previousStatus: 'ORDER_PLACED',
      newStatus: 'CREATED',
      actorType: 'CUSTOMER',
      actorId: req.user._id,
      actorName: passengerName || req.user.name || 'Customer',
      notes: `Gateway order ${payment.gatewayOrderId} created for ₹${(pricing.totalPayablePaise / 100).toFixed(2)}`
    });

    return sendSuccess(res, {
      order,
      paymentOrderId: payment.gatewayOrderId,
      amountPaise: pricing.totalPayablePaise
    }, 'Order created successfully. Please complete payment.', 201);
  } catch (err) {
    next(err);
  }
}

export async function verifyPayment(req, res, next) {
  try {
    const { orderId, paymentOrderId, transactionId, method = 'UPI' } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found.', 404);

    // Update payment record
    const payment = await Payment.findOne({ order: order._id });
    if (payment) {
      payment.status = 'CAPTURED';
      payment.gatewayPaymentId = transactionId || `txn_${Date.now()}`;
      payment.method = method;
      await payment.save();
    }

    order.payment = {
      gateway: 'RAZORPAY_MOCK',
      transactionId: transactionId || `txn_${Date.now()}`,
      paidAt: new Date()
    };
    order.paymentStatus = 'PAID';
    await order.save();

    // Transition state machine to PAYMENT_CONFIRMED & trigger ledgers
    await orderEngine.transitionStatus(order._id, 'PAYMENT_CONFIRMED', 'PAYMENT_GATEWAY', 'Payment verified successfully');

    broadcastEvent('finance:updated', { trigger: 'payment_captured', orderNumber: order.orderNumber });
    broadcastEvent('finance:ledger:posted', { referenceId: order.orderNumber, type: 'ORDER' });

    // Notify customer
    await Notification.create({
      recipient: order.customer,
      role: 'CUSTOMER',
      title: 'Order Confirmed!',
      message: `Your Jain food order #${order.orderNumber} for train ${order.trainNumber} has been confirmed. Kitchen has been notified.`,
      type: 'ORDER_UPDATE',
      orderId: order._id
    });

    // Automatically trigger delivery partner assignment
    await deliveryAssignmentEngine.assignDeliveryPartner(order._id);

    // Clear cart in database only AFTER payment is verified and confirmed
    await Cart.findOneAndUpdate(
      { customer: order.customer },
      { items: [], vendor: undefined, appliedCoupon: undefined }
    );

    return sendSuccess(res, { order }, 'Payment verified and order confirmed.');
  } catch (err) {
    next(err);
  }
}

export async function getCustomerOrders(req, res, next) {
  try {
    const { status } = req.query;
    const query = { customer: req.user._id };

    if (status === 'upcoming') {
      query.orderStatus = { $in: ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP'] };
    } else if (status === 'active') {
      query.orderStatus = { $in: ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] };
    } else if (status === 'completed') {
      query.orderStatus = 'DELIVERED';
    } else if (status === 'cancelled') {
      query.orderStatus = { $in: ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED', 'REFUNDED'] };
    }

    const orders = await Order.find(query)
      .populate('vendor', 'kitchenName address rating ownerName')
      .populate('deliveryPartner', 'fullName')
      .populate('items.foodItem', 'name imageUrl pricePaise discountPricePaise')
      .sort({ createdAt: -1 });

    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
}

export async function getOrderDetail(req, res, next) {
  try {
    const order = await Order.findById(req.params.id)
      .populate('vendor', 'kitchenName address rating ownerName fssaiNumber jainDeclaration')
      .populate('deliveryPartner', 'fullName vehicle rating')
      .populate('customer', 'name phone')
      .populate('items.foodItem', 'name imageUrl pricePaise discountPricePaise');

    if (!order) return sendError(res, 'Order not found.', 404);

    return sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
}

export async function cancelOrder(req, res, next) {
  try {
    const { reason = 'Cancelled by passenger' } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 'Order not found.', 404);

    if (['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION', 'DELIVERED'].includes(order.orderStatus)) {
      return sendError(res, 'Cannot cancel order once preparation has reached packing or dispatch stage.', 400);
    }

    order.cancellationReason = reason;
    await orderEngine.transitionStatus(order._id, 'CANCELLED', 'CUSTOMER', reason);

    if (order.paymentStatus === 'PAID') {
      await orderEngine.transitionStatus(order._id, 'REFUND_INITIATED', 'SYSTEM', 'Automatic refund on cancellation');
    }

    return sendSuccess(res, order, 'Order cancelled successfully.');
  } catch (err) {
    next(err);
  }
}

