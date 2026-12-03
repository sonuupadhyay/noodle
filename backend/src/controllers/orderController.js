import crypto from 'crypto';
import axios from 'axios';
import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { FoodItem } from '../models/FoodItem.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryAddress } from '../models/DeliveryAddress.js';
import { Payment } from '../models/Payment.js';
import { Coupon } from '../models/Coupon.js';
import { Notification } from '../models/Notification.js';
import { DeliveryEvent } from '../models/DeliveryEvent.js';
import { DeliveryTracking } from '../models/DeliveryTracking.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { feasibilityEngine } from '../services/feasibilityEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { platformFeeService } from '../services/platformFeeService.js';
import { orderEngine } from '../services/orderEngine.js';
import { deliveryAssignmentEngine } from '../services/deliveryAssignmentEngine.js';
import { generateOrderNumber, generateNumericOTP, hashString, calculateDistanceKm } from '../utils/helpers.js';
import { ENV } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { notifyOrderChange, broadcastEvent } from '../utils/socket.js';
import { recordDeliveryEvent, buildChronologicalTimeline } from '../services/deliveryEventService.js';

function isRazorpayConfigured() {
  return Boolean(ENV.RAZORPAY_KEY_ID && ENV.RAZORPAY_KEY_SECRET);
}

export async function getPaymentGatewayCapabilities(req, res) {
  const razorpayConfigured = isRazorpayConfigured();
  return sendSuccess(res, {
    codAvailable: true,
    onlineGatewayConfigured: razorpayConfigured,
    provider: razorpayConfigured ? 'RAZORPAY' : null,
    razorpayKeyId: razorpayConfigured ? ENV.RAZORPAY_KEY_ID : null
  });
}

export async function previewOrderPlatformFee(req, res, next) {
  try {
    const body = req.method === 'GET' ? req.query : req.body;
    const foodSubtotalPaise = Math.max(0, Math.round(Number(body?.foodSubtotalPaise || 0)));
    const vendorId = body?.vendorId || null;
    const city = body?.city || null;
    const pincode = body?.pincode || null;
    const distanceKm = body?.distanceKm !== undefined ? Number(body.distanceKm) : null;
    const discountPaise = Math.max(0, Math.round(Number(body?.discountPaise || 0)));

    let vendorFeePaise = null;
    if (vendorId) {
      const v = await Vendor.findById(vendorId).select('deliveryFeePaise freeDeliveryAbovePaise');
      if (v) {
        vendorFeePaise = v.freeDeliveryAbovePaise && foodSubtotalPaise >= v.freeDeliveryAbovePaise
          ? 0
          : (v.deliveryFeePaise ?? null);
      }
    }

    const pricing = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise,
      vendorId,
      customDiscountPaise: discountPaise,
      configuredDeliveryFeePaise: vendorFeePaise,
      city,
      pincode,
      distanceKm
    });
    const resolvedRule = await platformFeeService.resolveActiveRuleForVendor(vendorId);

    return sendSuccess(res, {
      ...pricing,
      activeRule: resolvedRule.effectiveRule
    });
  } catch (err) {
    next(err);
  }
}

export async function validateOrderFeasibility(req, res, next) {
  try {
    const { vendorId, deliveryAddress = {}, deliveryAddressId, itemsCount = 1, foodSubtotalPaise = 0 } = req.body;

    let resolvedAddr = deliveryAddress;
    if (deliveryAddressId && req.user) {
      const addrDoc = await DeliveryAddress.findOne({ _id: deliveryAddressId, customer: req.user._id });
      if (addrDoc) {
        resolvedAddr = {
          city: addrDoc.city,
          locality: addrDoc.locality,
          pincode: addrDoc.pincode,
          coordinates: addrDoc.location?.coordinates
        };
      }
    }

    const result = await feasibilityEngine.checkFeasibility({
      vendorId,
      deliveryAddress: resolvedAddr,
      orderQuantity: itemsCount,
      foodSubtotalPaise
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
      deliveryAddressId,
      deliveryAddress: bodyAddress,
      items,
      couponCode,
      paymentMethod = 'COD',
      specialInstructions = ''
    } = req.body;

    if (!items || items.length === 0) {
      return sendError(res, 'Order must contain at least one food item.', 400);
    }

    // Resolve home delivery address
    let resolvedAddr = null;
    if (deliveryAddressId) {
      const saved = await DeliveryAddress.findOne({ _id: deliveryAddressId, customer: req.user._id });
      if (!saved) return sendError(res, 'Selected delivery address not found.', 404);
      resolvedAddr = {
        label: saved.label,
        recipientName: saved.recipientName,
        phone: saved.phone,
        street: saved.street,
        apartment: saved.apartment,
        landmark: saved.landmark,
        locality: saved.locality,
        city: saved.city,
        state: saved.state,
        pincode: saved.pincode,
        deliveryInstructions: saved.deliveryInstructions,
        coordinates: saved.location?.coordinates
      };
    } else if (bodyAddress && bodyAddress.street && bodyAddress.city && bodyAddress.pincode) {
      resolvedAddr = {
        label: bodyAddress.label || 'Home',
        recipientName: bodyAddress.recipientName || req.user.name || 'Customer',
        phone: bodyAddress.phone || req.user.phone || '',
        street: bodyAddress.street,
        apartment: bodyAddress.apartment || '',
        landmark: bodyAddress.landmark || '',
        locality: bodyAddress.locality || bodyAddress.city,
        city: bodyAddress.city,
        state: bodyAddress.state || '',
        pincode: bodyAddress.pincode,
        deliveryInstructions: bodyAddress.deliveryInstructions || '',
        coordinates: Array.isArray(bodyAddress.coordinates) ? bodyAddress.coordinates : undefined
      };
    } else {
      return sendError(res, 'A complete delivery address (street, locality, city, PIN code) is required.', 400);
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return sendError(res, 'Selected restaurant does not exist.', 404);

    // Check real payment method availability before proceeding
    const normalizedMethod = String(paymentMethod || 'COD').toUpperCase();
    const isOnlineMethod = ['ONLINE', 'RAZORPAY', 'UPI', 'CARD', 'NETBANKING', 'WALLET'].includes(normalizedMethod);
    if (isOnlineMethod && !isRazorpayConfigured()) {
      return sendError(
        res,
        'Online payment gateway is not configured on this server. Please select Cash on Delivery (COD).',
        400,
        { code: 'ONLINE_GATEWAY_NOT_CONFIGURED' }
      );
    }

    // 1. Validate & Build Order Items + Food Subtotal
    let foodSubtotalPaise = 0;
    let mrpTotalPaise = 0;
    let itemDiscountTotalPaise = 0;
    let packagingFeePaise = 0;
    let totalQuantity = 0;
    const orderItems = [];

    for (const item of items) {
      const food = await FoodItem.findById(item.foodItemId).populate('category', 'name');
      if (!food || !food.isAvailable) {
        return sendError(res, `Food item "${item.name || item.foodItemId}" is unavailable.`, 400);
      }
      if (String(food.vendor) !== String(vendorId)) {
        return sendError(res, `All items in an order must be from the same restaurant.`, 400);
      }

      const qty = Math.max(1, Number(item.quantity || 1));
      totalQuantity += qty;

      const unitMrp = food.pricePaise || 0;
      const baseSelling = food.discountPricePaise || food.pricePaise || unitMrp;
      const customizations = Array.isArray(item.customizations) ? item.customizations : [];
      const customExtra = customizations.reduce((sum, c) => sum + Math.max(0, Number(c.extraPricePaise || 0)), 0);

      const unitPricePaise = baseSelling + customExtra;
      const effectiveMrp = Math.max(unitMrp + customExtra, unitPricePaise);
      const totalPricePaise = unitPricePaise * qty;
      const itemDisc = Math.max(0, (effectiveMrp - unitPricePaise) * qty);

      foodSubtotalPaise += totalPricePaise;
      mrpTotalPaise += effectiveMrp * qty;
      itemDiscountTotalPaise += itemDisc;
      packagingFeePaise += (food.packagingFeePaise || 0) * qty;

      orderItems.push({
        foodItem: food._id,
        name: food.name,
        categoryName: food.category?.name || '',
        image: food.images?.[0] || '',
        quantity: qty,
        unitPricePaise,
        totalPricePaise,
        customizations,
        specialInstructions: item.specialInstructions || '',
        jainTags: food.jainTags || {}
      });
    }

    // 2. Real Serviceability & Feasibility Check
    const feasibility = await feasibilityEngine.checkFeasibility({
      vendorId,
      deliveryAddress: resolvedAddr,
      orderQuantity: totalQuantity,
      foodSubtotalPaise
    });
    if (!feasibility.isFeasible) {
      return sendError(res, feasibility.reason, 400, { feasibility });
    }

    // Compute Distance
    let distanceKm = feasibility.details?.distanceKm ?? null;
    if (distanceKm === null && resolvedAddr.coordinates?.length === 2 && vendor.address?.location?.coordinates?.length === 2) {
      distanceKm = calculateDistanceKm(
        resolvedAddr.coordinates[1],
        resolvedAddr.coordinates[0],
        vendor.address.location.coordinates[1],
        vendor.address.location.coordinates[0]
      );
    }

    // 3. Validate Coupon
    let customDiscountPaise = 0;
    let appliedCouponCode = undefined;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase(), isActive: true });
      if (coupon && (!coupon.minOrderPaise || foodSubtotalPaise >= coupon.minOrderPaise)) {
        let disc = coupon.discountType === 'PERCENTAGE'
          ? Math.round((foodSubtotalPaise * coupon.discountValue) / 100)
          : coupon.discountValue * 100;
        if (coupon.discountType === 'PERCENTAGE' && coupon.maxDiscountPaise && disc > coupon.maxDiscountPaise) {
          disc = coupon.maxDiscountPaise;
        }
        customDiscountPaise = Math.min(disc, foodSubtotalPaise);
        appliedCouponCode = coupon.code;
      }
    }

    // 4. Calculate Pricing
    let configuredDeliveryFeePaise = vendor.deliveryFeePaise ?? null;
    if (vendor.freeDeliveryAbovePaise && foodSubtotalPaise >= vendor.freeDeliveryAbovePaise) {
      configuredDeliveryFeePaise = 0;
    }

    const pricingCalc = await commissionEngine.calculateOrderPricing({
      foodSubtotalPaise,
      vendorId,
      customDiscountPaise,
      configuredDeliveryFeePaise,
      city: resolvedAddr.city,
      pincode: resolvedAddr.pincode,
      distanceKm,
      mrpPaise: mrpTotalPaise,
      itemDiscountPaise: itemDiscountTotalPaise
    });

    const totalWithPackaging = pricingCalc.totalPayablePaise + packagingFeePaise;
    const pricing = {
      mrpPaise: pricingCalc.mrpPaise,
      itemDiscountPaise: pricingCalc.itemDiscountPaise,
      foodSubtotalPaise: pricingCalc.foodSubtotalPaise,
      packagingFeePaise,
      platformFeePaise: pricingCalc.platformFeePaise,
      platformFeeBasePaise: pricingCalc.platformFeeSnapshot?.baseFeePaise || pricingCalc.platformFeePaise,
      platformFeeGstPaise: pricingCalc.feeGstPaise || 0,
      deliveryFeePaise: pricingCalc.deliveryFeePaise,
      discountPaise: pricingCalc.totalDiscountPaise,
      couponCode: appliedCouponCode,
      taxPaise: pricingCalc.taxPaise,
      totalGstPaise: pricingCalc.taxPaise,
      totalPayablePaise: totalWithPackaging,
      commissionRatePercent: pricingCalc.platformCommissionPercent,
      platformCommissionPaise: pricingCalc.platformCommissionPaise,
      vendorEarningPaise: pricingCalc.vendorPayablePaise,
      deliveryPartnerPayablePaise: pricingCalc.deliveryPartnerPayablePaise,
      platformDeliveryMarginPaise: Math.max(0, pricingCalc.deliveryFeePaise - pricingCalc.deliveryPartnerPayablePaise),
      netPlatformEarningsPaise: pricingCalc.platformCommissionPaise + pricingCalc.platformFeePaise,
      pricingRuleSnapshot: {
        commissionSource: pricingCalc.commissionSource,
        commissionRatePercent: pricingCalc.platformCommissionPercent,
        vendorSharePercent: 100 - pricingCalc.platformCommissionPercent,
        calculationBasis: pricingCalc.calculationBasis,
        ruleVersionDate: new Date()
      }
    };

    const orderNumber = generateOrderNumber();
    const rawDeliveryOtp = generateNumericOTP(4);
    const rawPickupOtp = generateNumericOTP(4);
    const estMins = feasibility.details?.estimatedDeliveryMinutes || vendor.estimatedDeliveryMinutes || 35;

    const initialOrderStatus = isOnlineMethod ? 'PAYMENT_PENDING' : 'CONFIRMED';
    const initialPaymentStatus = isOnlineMethod ? 'PENDING' : 'COD_PENDING';

    const order = await Order.create({
      orderNumber,
      customer: req.user._id,
      vendor: vendorId,
      deliveryAddressId: deliveryAddressId || undefined,
      deliveryAddress: resolvedAddr,
      estimatedDeliveryMinutes: estMins,
      estimatedDeliveryAt: new Date(Date.now() + estMins * 60 * 1000),
      distanceKm,
      items: orderItems,
      pricing,
      orderStatus: initialOrderStatus,
      statusHistory: [{
        status: initialOrderStatus,
        timestamp: new Date(),
        changedBy: 'CUSTOMER',
        note: isOnlineMethod
          ? 'Order created awaiting online payment verification'
          : `Order confirmed with Cash on Delivery to ${resolvedAddr.locality}, ${resolvedAddr.city}`
      }],
      deliveryOTP: {
        code: hashString(rawDeliveryOtp),
        devDisplayOtp: rawDeliveryOtp
      },
      vendorPickupOTP: {
        code: hashString(rawPickupOtp),
        devDisplayOtp: rawPickupOtp
      },
      paymentStatus: initialPaymentStatus,
      paymentMethod: isOnlineMethod ? 'RAZORPAY' : 'COD',
      specialInstructions
    });

    let gatewayOrder = null;
    if (isOnlineMethod) {
      // Create real Razorpay Order via Razorpay Orders REST API
      const authHeader = Buffer.from(`${ENV.RAZORPAY_KEY_ID}:${ENV.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await axios.post(
        'https://api.razorpay.com/v1/orders',
        {
          amount: totalWithPackaging,
          currency: 'INR',
          receipt: orderNumber,
          notes: { orderId: String(order._id), vendorId: String(vendorId) }
        },
        {
          headers: { Authorization: `Basic ${authHeader}`, 'Content-Type': 'application/json' },
          timeout: 10000
        }
      );
      gatewayOrder = rzpRes.data;

      const payment = await Payment.create({
        transactionId: `TXN-${orderNumber}`,
        order: order._id,
        customer: req.user._id,
        amountPaise: totalWithPackaging,
        gateway: 'RAZORPAY',
        gatewayOrderId: gatewayOrder.id,
        method: normalizedMethod === 'ONLINE' ? 'UPI' : normalizedMethod,
        status: 'CREATED'
      });
      order.paymentId = payment._id;
      await order.save();

      return sendSuccess(
        res,
        {
          order,
          requiresOnlinePayment: true,
          razorpayKeyId: ENV.RAZORPAY_KEY_ID,
          paymentOrderId: gatewayOrder.id,
          amountPaise: totalWithPackaging
        },
        'Order created. Please complete online payment.',
        201
      );
    }

    // COD Order Confirmed: Create Payment record, Ledgers, Notifications, Assign Delivery Partner & Clear Cart
    const payment = await Payment.create({
      transactionId: `COD-${orderNumber}`,
      order: order._id,
      customer: req.user._id,
      amountPaise: totalWithPackaging,
      gateway: 'COD',
      method: 'COD',
      status: 'PENDING'
    });
    order.paymentId = payment._id;
    await order.save();

    await commissionEngine.recordOrderLedgers({
      ...order.toObject(),
      pricing: {
        ...pricing,
        platformCommissionPercent: pricing.commissionRatePercent,
        vendorPayablePaise: pricing.vendorEarningPaise,
        couponDiscountPaise: pricing.discountPaise
      }
    });

    await Notification.create({
      recipient: order.customer,
      role: 'CUSTOMER',
      title: 'Order Confirmed!',
      message: `Your Pure Jain order #${order.orderNumber} from ${vendor.kitchenName} is confirmed! Estimated delivery: ${estMins} mins.`,
      type: 'ORDER_UPDATE',
      orderId: order._id
    });

    await recordDeliveryEvent({
      orderId: order._id,
      eventType: 'ORDER_PLACED',
      title: 'Customer Placed Order (COD)',
      newStatus: 'CONFIRMED',
      actorType: 'CUSTOMER',
      actorId: req.user._id,
      actorName: resolvedAddr.recipientName || req.user.name || 'Customer',
      notes: `Order #${order.orderNumber} for delivery to ${resolvedAddr.locality}, ${resolvedAddr.city} - ${resolvedAddr.pincode}`
    });

    await deliveryAssignmentEngine.assignDeliveryPartner(order._id);

    await Cart.findOneAndUpdate(
      { customer: req.user._id },
      { items: [], vendor: undefined, appliedCoupon: undefined }
    );

    notifyOrderChange(order, 'order_created');
    broadcastEvent('finance:updated', { trigger: 'cod_order_confirmed', orderNumber: order.orderNumber });

    return sendSuccess(
      res,
      {
        order,
        requiresOnlinePayment: false
      },
      'Order placed successfully!',
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function verifyPayment(req, res, next) {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, method = 'UPI' } = req.body;
    const order = await Order.findOne({ _id: orderId, customer: req.user._id }).populate('vendor', 'kitchenName estimatedDeliveryMinutes');
    if (!order) return sendError(res, 'Order not found.', 404);

    if (!isRazorpayConfigured()) {
      return sendError(res, 'Online payment gateway is not configured on this server.', 400);
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return sendError(res, 'Missing payment verification signature parameters.', 400);
    }

    const expectedSignature = crypto
      .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return sendError(res, 'Payment signature verification failed. Order not confirmed.', 400);
    }

    const payment = await Payment.findOne({ order: order._id });
    if (payment) {
      payment.status = 'CAPTURED';
      payment.gatewayOrderId = razorpay_order_id;
      payment.gatewayPaymentId = razorpay_payment_id;
      payment.signature = razorpay_signature;
      payment.method = method;
      await payment.save();
    }

    order.paymentStatus = 'PAID';
    await order.save();

    await orderEngine.transitionStatus(order._id, 'PAYMENT_CONFIRMED', 'PAYMENT_GATEWAY', 'Razorpay signature verified');

    broadcastEvent('finance:updated', { trigger: 'payment_captured', orderNumber: order.orderNumber });
    broadcastEvent('finance:ledger:posted', { referenceId: order.orderNumber, type: 'ORDER' });

    await Notification.create({
      recipient: order.customer,
      role: 'CUSTOMER',
      title: 'Order Confirmed!',
      message: `Your Jain meal order #${order.orderNumber} from ${order.vendor?.kitchenName || 'Restaurant'} is confirmed.`,
      type: 'ORDER_UPDATE',
      orderId: order._id
    });

    await deliveryAssignmentEngine.assignDeliveryPartner(order._id);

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

    if (status === 'active') {
      query.orderStatus = {
        $in: ['PENDING', 'ORDER_PLACED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT']
      };
    } else if (status === 'completed') {
      query.orderStatus = 'DELIVERED';
    } else if (status === 'cancelled') {
      query.orderStatus = { $in: ['CANCELLED', 'REJECTED', 'VENDOR_REJECTED', 'DELIVERY_FAILED', 'REFUND_INITIATED', 'REFUNDED'] };
    }

    const orders = await Order.find(query)
      .populate('vendor', 'kitchenName logoUrl bannerUrl address rating ownerName estimatedDeliveryMinutes')
      .populate('deliveryPartner', 'fullName vehicle rating')
      .populate('items.foodItem', 'name images pricePaise discountPricePaise')
      .sort({ createdAt: -1 });

    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
}

export async function getOrderDetail(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id })
      .populate('vendor', 'kitchenName logoUrl bannerUrl address rating ownerName fssaiLicense jainFoodDeclaration')
      .populate('deliveryPartner', 'fullName vehicle rating user')
      .populate('customer', 'name phone')
      .populate('items.foodItem', 'name images pricePaise discountPricePaise');

    if (!order) return sendError(res, 'Order not found.', 404);

    return sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
}

export async function trackOrder(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id })
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours')
      .populate({
        path: 'deliveryPartner',
        select: 'fullName vehicle rating currentLocation isOnline dutyStatus',
        populate: { path: 'user', select: 'phone' }
      });

    if (!order) return sendError(res, 'Order not found.', 404);

    const [events, trackingPings] = await Promise.all([
      DeliveryEvent.find({ order: order._id }).sort({ timestamp: 1 }).lean(),
      DeliveryTracking.find({ order: order._id }).sort({ recordedAt: -1 }).limit(15).lean()
    ]);

    const timelineResult = buildChronologicalTimeline({ order: order.toObject(), events });

    return sendSuccess(res, {
      order,
      timeline: timelineResult.timeline,
      milestoneChecklist: timelineResult.milestoneChecklist,
      latestPartnerLocation: order.deliveryPartner?.currentLocation || trackingPings?.[0]?.location || null,
      trackingPings
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelOrder(req, res, next) {
  try {
    const { reason = 'Cancelled by customer' } = req.body;
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
    if (!order) return sendError(res, 'Order not found.', 404);

    if (['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT', 'DELIVERED'].includes(order.orderStatus)) {
      return sendError(res, 'Cannot cancel order once food is packed or out for delivery.', 400);
    }

    order.cancellationReason = reason;
    order.cancelledAt = new Date();
    await orderEngine.transitionStatus(order._id, 'CANCELLED', 'CUSTOMER', reason);

    if (order.paymentStatus === 'PAID') {
      await orderEngine.transitionStatus(order._id, 'REFUND_INITIATED', 'SYSTEM', 'Automatic refund initiated on customer cancellation');
    }

    return sendSuccess(res, order, 'Order cancelled successfully.');
  } catch (err) {
    next(err);
  }
}

export async function reorderOrder(req, res, next) {
  try {
    const previousOrder = await Order.findOne({ _id: req.params.id, customer: req.user._id });
    if (!previousOrder) return sendError(res, 'Order not found.', 404);

    const vendor = await Vendor.findById(previousOrder.vendor);
    if (!vendor || vendor.status !== 'APPROVED') {
      return sendError(res, 'This restaurant is currently unavailable.', 400);
    }

    const cartItems = [];
    for (const prevItem of previousOrder.items) {
      const food = await FoodItem.findById(prevItem.foodItem);
      if (food && food.isAvailable) {
        const baseSelling = food.discountPricePaise || food.pricePaise;
        const customExtra = (prevItem.customizations || []).reduce((s, c) => s + (c.extraPricePaise || 0), 0);
        cartItems.push({
          foodItem: food._id,
          name: food.name,
          image: food.images?.[0] || '',
          quantity: prevItem.quantity,
          pricePaise: baseSelling + customExtra,
          customizations: prevItem.customizations || [],
          specialInstructions: prevItem.specialInstructions || ''
        });
      }
    }

    if (cartItems.length === 0) {
      return sendError(res, 'None of the items from this order are currently available.', 400);
    }

    let cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) cart = new Cart({ customer: req.user._id });
    cart.vendor = vendor._id;
    cart.items = cartItems;
    cart.appliedCoupon = undefined;
    if (previousOrder.deliveryAddress) {
      cart.deliveryAddress = previousOrder.deliveryAddress;
      cart.deliveryAddressId = previousOrder.deliveryAddressId;
    }
    await cart.save();

    const populated = await Cart.findById(cart._id)
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes');
    return sendSuccess(res, populated, 'Previous order items added to your cart.');
  } catch (err) {
    next(err);
  }
}
