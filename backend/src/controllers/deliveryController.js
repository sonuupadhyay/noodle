import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { DeliveryTracking } from '../models/DeliveryTracking.js';
import { Order } from '../models/Order.js';
import { Station } from '../models/Station.js';
import { Notification } from '../models/Notification.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { DeliverySettlement } from '../models/DeliverySettlement.js';
import { orderEngine } from '../services/orderEngine.js';
import { ENV } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent } from '../utils/socket.js';

function createToken(userId, role) {
  return jwt.sign({ id: userId, role }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN
  });
}

export async function getDeliveryProfile(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id }).populate('user', 'name phone email');
    if (!partner) return sendError(res, 'Delivery partner profile not found.', 404);
    return sendSuccess(res, partner);
  } catch (err) {
    next(err);
  }
}

export async function updateDeliveryProfile(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Delivery partner profile not found.', 404);

    const {
      fullName,
      preferredStations,
      vehicle,
      bankDetails,
      address,
      serviceDetails
    } = req.body;

    if (fullName) partner.fullName = fullName;
    if (preferredStations && Array.isArray(preferredStations)) {
      partner.preferredStations = preferredStations
        .map(s => (typeof s === 'string' ? s.trim().toUpperCase() : s?.code || s?.stationCode ? (s.code || s.stationCode).toString().toUpperCase() : ''))
        .filter(Boolean);
    }
    if (vehicle) partner.vehicle = { ...partner.vehicle, ...vehicle };
    if (bankDetails) partner.bankDetails = { ...partner.bankDetails, ...bankDetails };
    if (address) partner.address = { ...partner.address, ...address };
    if (serviceDetails) partner.serviceDetails = { ...partner.serviceDetails, ...serviceDetails };

    await partner.save();
    return sendSuccess(res, partner, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
}

export async function registerDeliveryPartner(req, res, next) {
  try {
    const {
      phone,
      email,
      fullName,
      address = {},
      preferredStations = [],
      vehicle = {},
      bankDetails = {},
      documents = {},
      serviceDetails = {}
    } = req.body;

    let targetUserId = req.user ? req.user._id : null;

    if (!targetUserId) {
      if (!phone || phone.length < 10) {
        return sendError(res, 'A valid 10-digit mobile number is required.', 400);
      }

      let user = await User.findOne({ phone });
      if (!user) {
        user = await User.create({
          phone,
          email: email || `delivery_${phone.slice(-4)}@pavitrajainmeals.com`,
          name: fullName || `Delivery Fleet ${phone.slice(-4)}`,
          role: 'DELIVERY_PARTNER',
          isActive: true
        });
      } else {
        user.role = 'DELIVERY_PARTNER';
        if (fullName) user.name = fullName;
        if (email) user.email = email;
        await user.save();
      }
      targetUserId = user._id;
    }

    let existingPartner = await DeliveryPartner.findOne({ user: targetUserId });
    if (existingPartner) {
      return sendError(res, 'A delivery partner profile already exists for this mobile number.', 400);
    }

    const sanitizedStations = (Array.isArray(preferredStations) ? preferredStations : [])
      .map(s => (typeof s === 'string' ? s.trim().toUpperCase() : s?.code || s?.stationCode ? (s.code || s.stationCode).toString().toUpperCase() : ''))
      .filter(Boolean);

    const partner = await DeliveryPartner.create({
      user: targetUserId,
      fullName: fullName || req.user?.name || `Delivery Partner ${phone?.slice(-4)}`,
      preferredStations: sanitizedStations.length > 0 ? sanitizedStations : ['BPL'],
      address: {
        fullAddress: address?.fullAddress || '',
        city: address?.city || '',
        pincode: address?.pincode || ''
      },
      vehicle: {
        vehicleType: vehicle?.vehicleType || 'Motorcycle',
        vehicleNumber: (vehicle?.vehicleNumber || '').toString().trim().toUpperCase(),
        drivingLicenseNumber: (vehicle?.drivingLicenseNumber || '').toString().trim().toUpperCase()
      },
      bankDetails: {
        accountHolder: bankDetails?.accountHolder || '',
        bankName: bankDetails?.bankName || '',
        accountNumber: bankDetails?.accountNumber || '',
        ifsc: (bankDetails?.ifsc || '').toString().trim().toUpperCase()
      },
      documents: {
        aadhaarNumber: documents?.aadhaarNumber || '',
        drivingLicenseNumber: (documents?.drivingLicenseNumber || vehicle?.drivingLicenseNumber || '').toString().trim().toUpperCase(),
        vehicleRcNumber: (documents?.vehicleRcNumber || vehicle?.vehicleNumber || '').toString().trim().toUpperCase(),
        policeVerificationStatus: documents?.policeVerificationStatus || 'DECLARED_CLEAN'
      },
      serviceDetails,
      status: 'PENDING',
      isOnline: false
    });

    const token = createToken(targetUserId, 'DELIVERY_PARTNER');

    // Notify Admin of new delivery partner registration
    broadcastEvent('delivery_partner_registered', {
      partnerId: partner._id,
      fullName: partner.fullName,
      phone,
      preferredStations: partner.preferredStations
    });

    return sendSuccess(res, {
      partner,
      token,
      user: {
        id: targetUserId,
        name: partner.fullName,
        phone,
        role: 'DELIVERY_PARTNER'
      }
    }, 'Delivery partner registration submitted successfully. Your documents are pending admin verification.', 201);
  } catch (err) {
    next(err);
  }
}

export async function toggleAvailability(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Delivery partner account not found.', 404);

    if (partner.status !== 'APPROVED') {
      return sendError(res, `Account is currently ${partner.status.replace(/_/g, ' ')}. Only APPROVED delivery partners can switch to ONLINE.`, 403);
    }

    partner.isOnline = !partner.isOnline;
    partner.dutyStatus = partner.isOnline ? 'AVAILABLE' : 'OFFLINE';
    await partner.save();

    broadcastEvent('delivery_partner_status_changed', {
      partnerId: partner._id,
      isOnline: partner.isOnline,
      dutyStatus: partner.dutyStatus
    });

    return sendSuccess(res, {
      isOnline: partner.isOnline,
      dutyStatus: partner.dutyStatus
    }, `You are now ${partner.isOnline ? 'ONLINE and ready for station delivery dispatches' : 'OFFLINE'}.`);
  } catch (err) {
    next(err);
  }
}

export async function getDeliveryDashboard(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Delivery partner profile not found.', 404);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      newAssignments,
      activeDeliveries,
      completedToday
    ] = await Promise.all([
      DeliveryAssignment.find({ deliveryPartner: partner._id, status: 'OFFERED', expiresAt: { $gt: new Date() } })
        .populate({
          path: 'order',
          populate: [
            { path: 'vendor', select: 'kitchenName address ownerName' },
            { path: 'customer', select: 'name phone' }
          ]
        }),
      Order.find({
        deliveryPartner: partner._id,
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] }
      }).populate('vendor', 'kitchenName address ownerName'),
      Order.countDocuments({
        deliveryPartner: partner._id,
        orderStatus: 'DELIVERED',
        updatedAt: { $gte: todayStart }
      })
    ]);

    return sendSuccess(res, {
      partner,
      stats: {
        isOnline: partner.isOnline,
        status: partner.status,
        newAssignmentsCount: newAssignments.length,
        activeDeliveriesCount: activeDeliveries.length,
        completedToday,
        totalEarningsPaise: partner.earningsPaise?.total || 0,
        pendingSettlementPaise: partner.earningsPaise?.pendingSettlement || 0
      },
      newAssignments,
      activeDeliveries
    });
  } catch (err) {
    next(err);
  }
}

export async function getAssignments(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Partner not found', 404);

    const assignments = await DeliveryAssignment.find({
      deliveryPartner: partner._id,
      status: { $in: ['OFFERED', 'ACCEPTED'] }
    }).populate({
      path: 'order',
      populate: [
        { path: 'vendor', select: 'kitchenName address ownerName' },
        { path: 'customer', select: 'name phone' }
      ]
    }).sort({ createdAt: -1 });

    return sendSuccess(res, assignments);
  } catch (err) {
    next(err);
  }
}

export async function acceptAssignment(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Partner not found', 404);

    const assignment = await DeliveryAssignment.findById(req.params.id);
    if (!assignment) return sendError(res, 'Assignment not found', 404);

    if (assignment.status !== 'OFFERED') {
      return sendError(res, `Assignment is already ${assignment.status.toLowerCase()}`, 400);
    }

    assignment.status = 'ACCEPTED';
    assignment.respondedAt = new Date();
    await assignment.save();

    const order = await Order.findById(assignment.order);
    if (order) {
      order.deliveryPartner = partner._id;
      await order.save();
    }

    broadcastEvent('assignment_accepted', {
      assignmentId: assignment._id,
      partnerId: partner._id,
      orderNumber: order?.orderNumber
    });

    return sendSuccess(res, assignment, 'Assignment accepted! Please proceed to the vendor kitchen for pickup.');
  } catch (err) {
    next(err);
  }
}

export async function rejectAssignment(req, res, next) {
  try {
    const { reason = 'Partner not in station vicinity' } = req.body;
    const assignment = await DeliveryAssignment.findById(req.params.id);
    if (!assignment) return sendError(res, 'Assignment not found', 404);

    assignment.status = 'REJECTED';
    assignment.rejectionReason = reason;
    assignment.respondedAt = new Date();
    await assignment.save();

    broadcastEvent('assignment_rejected', {
      assignmentId: assignment._id,
      reason
    });

    return sendSuccess(res, assignment, 'Assignment declined. Operations notified.');
  } catch (err) {
    next(err);
  }
}

export async function getDeliveryOrderDetail(req, res, next) {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate('vendor', 'kitchenName address rating ownerName fssaiNumber jainDeclaration')
      .populate('customer', 'name phone')
      .select('+deliveryOTP.code +vendorPickupOTP.devDisplayOtp +deliveryOTP.devDisplayOtp');

    if (!order) return sendError(res, 'Order not found', 404);
    return sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
}

export async function markPickedUp(req, res, next) {
  try {
    const { pickupOtp } = req.body;
    const orderId = req.params.orderId;

    if (!pickupOtp) {
      return sendError(res, 'Pickup OTP or QR verification is required.', 400);
    }

    const result = await orderEngine.verifyPickupOTP(orderId, pickupOtp);
    if (!result.success) {
      return sendError(res, result.message, 400);
    }

    return sendSuccess(res, null, 'Food package verified & picked up! Please proceed to railway station platform.');
  } catch (err) {
    next(err);
  }
}

export async function markArrivedAtStation(req, res, next) {
  try {
    const orderId = req.params.orderId;

    const order = await orderEngine.transitionStatus(
      orderId,
      'ARRIVED_AT_STATION',
      'DELIVERY_PARTNER',
      `Partner arrived at station platform for train ${req.body.trainNumber || ''}`
    );

    return sendSuccess(res, order, 'Marked arrived at station. Passenger has received Delivery OTP.');
  } catch (err) {
    next(err);
  }
}

export async function verifyDeliveryOtp(req, res, next) {
  try {
    const { otp } = req.body;
    const orderId = req.params.orderId;
    const partner = await DeliveryPartner.findOne({ user: req.user._id });

    if (!otp || otp.length !== 4) {
      return sendError(res, 'Please enter a 4-digit Delivery OTP given by passenger.', 400);
    }

    const result = await orderEngine.verifyDeliveryOTP(orderId, otp, partner._id);
    if (!result.success) {
      return sendError(res, result.message, 400);
    }

    // Book delivery earnings for partner (₹35 per delivery payout)
    const payoutPaise = 3500;
    partner.earningsPaise.total = (partner.earningsPaise.total || 0) + payoutPaise;
    partner.earningsPaise.pendingSettlement = (partner.earningsPaise.pendingSettlement || 0) + payoutPaise;
    partner.totalDeliveries = (partner.totalDeliveries || 0) + 1;
    await partner.save();

    return sendSuccess(res, {
      payoutPaise,
      totalEarningsPaise: partner.earningsPaise.total
    }, 'Delivery verified! ₹35 payout credited to your wallet.');
  } catch (err) {
    next(err);
  }
}

export async function reportDeliveryFailure(req, res, next) {
  try {
    const { failureReason, notes } = req.body;
    const orderId = req.params.orderId;

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found', 404);

    order.deliveryFailureReason = failureReason;
    order.deliveryNotes = notes;
    await orderEngine.transitionStatus(orderId, 'DELIVERY_FAILED', 'DELIVERY_PARTNER', `Delivery exception: ${failureReason} - ${notes}`);

    return sendSuccess(res, order, 'Delivery exception reported to Admin Operations.');
  } catch (err) {
    next(err);
  }
}

export async function recordLocationPing(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner || !partner.isOnline) {
      return sendSuccess(res, null, 'Ignored offline location.');
    }

    const { latitude, longitude, speed, heading, orderId } = req.body;
    if (latitude && longitude) {
      partner.currentLocation = {
        type: 'Point',
        coordinates: [longitude, latitude],
        lastUpdated: new Date(),
        speed: speed || 0,
        heading: heading || 0
      };
      await partner.save();

      if (orderId) {
        await DeliveryTracking.create({
          order: orderId,
          deliveryPartner: partner._id,
          location: { type: 'Point', coordinates: [longitude, latitude] },
          speed,
          heading
        });

        broadcastEvent('delivery_location_update', {
          orderId,
          partnerId: partner._id,
          latitude,
          longitude,
          speed,
          heading,
          timestamp: new Date()
        });
      }
    }

    return sendSuccess(res, null, 'Location ping registered.');
  } catch (err) {
    next(err);
  }
}

export async function getEarnings(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Partner not found', 404);

    const completedDeliveries = await Order.find({
      deliveryPartner: partner._id,
      orderStatus: 'DELIVERED'
    }).select('orderNumber deliveryStationCode items pricing createdAt');

    const settlements = await DeliverySettlement.find({ deliveryPartner: partner._id }).sort({ createdAt: -1 });

    return sendSuccess(res, {
      earnings: partner.earningsPaise,
      totalDeliveries: partner.totalDeliveries,
      history: completedDeliveries,
      settlements
    });
  } catch (err) {
    next(err);
  }
}

export async function getDeliveryHistory(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id });
    if (!partner) return sendError(res, 'Partner not found', 404);

    const orders = await Order.find({ deliveryPartner: partner._id })
      .populate('vendor', 'kitchenName address')
      .sort({ createdAt: -1 });

    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
}

export async function getDeliveryNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id,
      role: 'DELIVERY_PARTNER'
    }).sort({ createdAt: -1 }).limit(30);

    return sendSuccess(res, notifications);
  } catch (err) {
    next(err);
  }
}

export async function createDeliverySupportTicket(req, res, next) {
  try {
    const { subject, category = 'DELIVERY_ISSUE', message, orderId, priority = 'HIGH' } = req.body;
    const ticket = await SupportTicket.create({
      ticketNumber: `DP-TKT-${Date.now().toString().slice(-6)}`,
      user: req.user._id,
      order: orderId || undefined,
      category,
      subject,
      description: message,
      priority,
      status: 'OPEN'
    });

    return sendSuccess(res, ticket, 'Support ticket created. Operations team has been notified.', 201);
  } catch (err) {
    next(err);
  }
}

export async function getStationsList(req, res, next) {
  try {
    const stations = await Station.find({ isActive: true }).sort({ stationCode: 1 });
    const formatted = stations.map(s => ({
      _id: s._id,
      code: s.stationCode,
      name: s.stationName,
      stationCode: s.stationCode,
      stationName: s.stationName,
      city: s.city,
      state: s.state,
      platforms: s.platforms
    }));
    return sendSuccess(res, formatted);
  } catch (err) {
    next(err);
  }
}
