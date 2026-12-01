import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { DeliveryTracking } from '../models/DeliveryTracking.js';
import { Order } from '../models/Order.js';
import { Station } from '../models/Station.js';
import { Vendor } from '../models/Vendor.js';
import { Notification } from '../models/Notification.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { DeliverySettlement } from '../models/DeliverySettlement.js';
import { orderEngine } from '../services/orderEngine.js';
import { ENV } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent } from '../utils/socket.js';
import { uploadBase64ToCloudinary } from '../services/uploadService.js';
import { recordDeliveryEvent } from '../services/deliveryEventService.js';
import { computePartnerAuthoritativeLedger, getSettlementReceiptData } from '../services/deliverySettlementService.js';

async function resolveImageUri(uri, folder) {
  if (!uri || typeof uri !== 'string') return uri;
  if (uri.startsWith('data:image/') || uri.startsWith('data:application/pdf')) {
    try {
      const res = await uploadBase64ToCloudinary(uri, { folder });
      return res.url || uri;
    } catch (e) {
      console.warn(`[resolveImageUri] Cloudinary base64 upload failed for ${folder}:`, e.message);
      return uri;
    }
  }
  return uri;
}

function createToken(userId, role) {
  return jwt.sign({ id: userId, role }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN
  });
}

export async function getDeliveryProfile(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id })
      .populate('user', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'selectedRestaurantIds',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'registeredVendors',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      });
    if (!partner) return sendError(res, 'Delivery partner profile not found.', 404);
    return sendSuccess(res, partner);
  } catch (err) {
    next(err);
  }
}

export async function updateDeliveryProfile(req, res, next) {
  try {
    const partner = await DeliveryPartner.findOne({ user: req.user._id })
      .populate('user', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'selectedRestaurantIds',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'registeredVendors',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      });
    if (!partner) return sendError(res, 'Delivery partner profile not found.', 404);

    const {
      fullName,
      preferredStations,
      vehicle,
      bankDetails,
      address,
      serviceDetails,
      profilePhotoUrl,
      profilePhoto
    } = req.body;

    const photoUrl = profilePhotoUrl || profilePhoto;
    if (photoUrl) {
      partner.profilePhotoUrl = photoUrl;
      if (!partner.documents) partner.documents = {};
      partner.documents.profilePhotoUrl = photoUrl;
      await User.findByIdAndUpdate(req.user._id, { profilePhoto: photoUrl });
    }

    if (fullName) {
      partner.fullName = fullName;
      await User.findByIdAndUpdate(req.user._id, { name: fullName });
    }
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

    // Broadcast profile & bank details update in real time to Admin ERP and partner listeners
    const updatePayload = {
      partnerId: partner._id,
      fullName: partner.fullName,
      profilePhotoUrl: partner.profilePhotoUrl,
      bankDetails: partner.bankDetails || {},
      updatedAt: new Date()
    };
    broadcastEvent('delivery_partner_updated', updatePayload);
    if (bankDetails) {
      broadcastEvent('partner:bank_updated', updatePayload);
      broadcastEvent('admin:settlement:updated', { ...updatePayload, trigger: 'partner_bank_updated' });
    }

    const refreshed = await DeliveryPartner.findById(partner._id)
      .populate('user', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'selectedRestaurantIds',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'registeredVendors',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      });
    return sendSuccess(res, refreshed, 'Profile updated successfully.');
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
      serviceDetails = {},
      profilePhotoUrl = '',
      profilePhoto = '',
      // Dual-Mode Work Preferences
      workMode = 'CITY_WIDE',
      selectedRestaurantIds = [],
      restaurantAgreementAccepted = false,
      operatingState = '',
      operatingCity = '',
      serviceStations = [],
      workingHoursType = 'Flexible'
    } = req.body;

    let targetUserId = req.user ? req.user._id : null;

    let resolvedPhotoUrl = profilePhotoUrl || profilePhoto || documents?.profilePhotoUrl || '';
    if (resolvedPhotoUrl && (resolvedPhotoUrl.startsWith('data:image/') || resolvedPhotoUrl.startsWith('data:application/pdf'))) {
      resolvedPhotoUrl = await resolveImageUri(resolvedPhotoUrl, 'pavitra-jain-meals/delivery-partners');
    }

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
          isActive: false,
          profilePhoto: resolvedPhotoUrl
        });
      } else {
        user.role = 'DELIVERY_PARTNER';
        if (fullName) user.name = fullName;
        if (email) user.email = email;
        if (resolvedPhotoUrl) user.profilePhoto = resolvedPhotoUrl;
        await user.save();
      }
      targetUserId = user._id;
    }

    let existingPartner = await DeliveryPartner.findOne({ user: targetUserId });
    if (existingPartner && existingPartner.status !== 'PENDING') {
      return sendError(res, 'A delivery partner profile already exists for this mobile number.', 400);
    }

    let sanitizedStations = (Array.isArray(preferredStations) ? preferredStations : [])
      .map(s => (typeof s === 'string' ? s.trim().toUpperCase() : s?.code || s?.stationCode ? (s.code || s.stationCode).toString().toUpperCase() : ''))
      .filter(Boolean);

    // If Restaurant-Specific, ensure restaurants exist and pre-fill their stations
    const validRestaurantIds = Array.isArray(selectedRestaurantIds) ? selectedRestaurantIds.filter(Boolean) : [];
    if (workMode === 'RESTAURANT_SPECIFIC' && validRestaurantIds.length > 0) {
      const restVendors = await Vendor.find({ _id: { $in: validRestaurantIds } });
      restVendors.forEach(v => {
        if (v.deliveryStations) {
          v.deliveryStations.forEach(stn => {
            if (!sanitizedStations.includes(stn.toUpperCase())) sanitizedStations.push(stn.toUpperCase());
          });
        }
      });
    }

    const partnerCity = operatingCity || address?.city || '';
    const partnerState = operatingState || address?.state || '';

    let partner;
    if (existingPartner) {
      existingPartner.fullName = fullName || req.user?.name || existingPartner.fullName;
      existingPartner.workMode = workMode === 'RESTAURANT_SPECIFIC' ? 'RESTAURANT_SPECIFIC' : 'CITY_WIDE';
      existingPartner.vendor = workMode === 'RESTAURANT_SPECIFIC' && validRestaurantIds.length > 0 ? validRestaurantIds[0] : null;
      existingPartner.registeredVendors = workMode === 'RESTAURANT_SPECIFIC' ? validRestaurantIds : [];
      existingPartner.selectedRestaurantIds = workMode === 'RESTAURANT_SPECIFIC' ? validRestaurantIds : [];
      existingPartner.restaurantAgreementAccepted = Boolean(restaurantAgreementAccepted);
      existingPartner.operatingState = partnerState;
      existingPartner.operatingCity = partnerCity;
      existingPartner.serviceStations = sanitizedStations.length > 0 ? sanitizedStations : ['BPL'];
      existingPartner.workingHoursType = ['FULL_TIME', 'PART_TIME', 'Flexible'].includes(workingHoursType) ? workingHoursType : 'Flexible';
      existingPartner.preferredStations = sanitizedStations.length > 0 ? sanitizedStations : ['BPL'];
      existingPartner.address = {
        fullAddress: address?.fullAddress || existingPartner.address?.fullAddress || '',
        city: partnerCity,
        pincode: address?.pincode || existingPartner.address?.pincode || ''
      };
      existingPartner.vehicle = {
        vehicleType: vehicle?.vehicleType || existingPartner.vehicle?.vehicleType || 'Motorcycle',
        vehicleNumber: (vehicle?.vehicleNumber || existingPartner.vehicle?.vehicleNumber || '').toString().trim().toUpperCase(),
        drivingLicenseNumber: (vehicle?.drivingLicenseNumber || existingPartner.vehicle?.drivingLicenseNumber || '').toString().trim().toUpperCase()
      };
      existingPartner.bankDetails = {
        accountHolder: bankDetails?.accountHolder || existingPartner.bankDetails?.accountHolder || '',
        bankName: bankDetails?.bankName || existingPartner.bankDetails?.bankName || '',
        accountNumber: bankDetails?.accountNumber || existingPartner.bankDetails?.accountNumber || '',
        ifsc: (bankDetails?.ifsc || existingPartner.bankDetails?.ifsc || '').toString().trim().toUpperCase()
      };
      existingPartner.documents = {
        aadhaarNumber: documents?.aadhaarNumber || existingPartner.documents?.aadhaarNumber || '',
        drivingLicenseNumber: (documents?.drivingLicenseNumber || vehicle?.drivingLicenseNumber || existingPartner.documents?.drivingLicenseNumber || '').toString().trim().toUpperCase(),
        vehicleRcNumber: (documents?.vehicleRcNumber || vehicle?.vehicleNumber || existingPartner.documents?.vehicleRcNumber || '').toString().trim().toUpperCase(),
        policeVerificationStatus: documents?.policeVerificationStatus || existingPartner.documents?.policeVerificationStatus || 'DECLARED_CLEAN'
      };
      existingPartner.serviceDetails = {
        ...existingPartner.serviceDetails,
        ...serviceDetails,
        workingHours: workingHoursType || 'Flexible'
      };
      await existingPartner.save();
      partner = existingPartner;
    } else {
      partner = await DeliveryPartner.create({
        user: targetUserId,
        fullName: fullName || req.user?.name || `Delivery Partner ${phone?.slice(-4)}`,
        workMode: workMode === 'RESTAURANT_SPECIFIC' ? 'RESTAURANT_SPECIFIC' : 'CITY_WIDE',
        vendor: workMode === 'RESTAURANT_SPECIFIC' && validRestaurantIds.length > 0 ? validRestaurantIds[0] : null,
        registeredVendors: workMode === 'RESTAURANT_SPECIFIC' ? validRestaurantIds : [],
        selectedRestaurantIds: workMode === 'RESTAURANT_SPECIFIC' ? validRestaurantIds : [],
        restaurantAgreementAccepted: Boolean(restaurantAgreementAccepted),
        operatingState: partnerState,
        operatingCity: partnerCity,
        serviceStations: sanitizedStations.length > 0 ? sanitizedStations : ['BPL'],
        workingHoursType: ['FULL_TIME', 'PART_TIME', 'Flexible'].includes(workingHoursType) ? workingHoursType : 'Flexible',
        preferredStations: sanitizedStations.length > 0 ? sanitizedStations : ['BPL'],
        address: {
          fullAddress: address?.fullAddress || '',
          city: partnerCity,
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
          policeVerificationStatus: documents?.policeVerificationStatus || 'DECLARED_CLEAN',
          profilePhotoUrl: resolvedPhotoUrl
        },
        profilePhotoUrl: resolvedPhotoUrl,
        serviceDetails: {
          ...serviceDetails,
          workingHours: workingHoursType || 'Flexible'
        },
        status: 'PENDING',
        isOnline: false,
        dutyStatus: 'OFFLINE'
      });
    }

    // If Restaurant-Specific, register with each selected restaurant
    if (workMode === 'RESTAURANT_SPECIFIC' && validRestaurantIds.length > 0) {
      await Vendor.updateMany(
        { _id: { $in: validRestaurantIds } },
        { $addToSet: { deliveryPartners: partner._id } }
      );
    }

    // Notice: Do NOT issue an operational JWT token for PENDING registration!
    // Delivery partner must be approved by admin before they can log in.
    const token = null;

    // Notify Admin of new delivery partner registration
    broadcastEvent('delivery_partner_registered', {
      partnerId: partner._id,
      fullName: partner.fullName,
      phone,
      workMode: partner.workMode,
      operatingCity: partner.operatingCity,
      preferredStations: partner.preferredStations
    });

    return sendSuccess(res, {
      partner,
      token: null,
      isApproved: false,
      status: partner.status || 'PENDING',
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

// Public status check endpoint for onboarding partners
export async function checkDeliveryPartnerStatus(req, res, next) {
  try {
    const { phone } = req.query;
    if (!phone || phone.length < 10) {
      return sendError(res, 'Valid 10-digit mobile number required.', 400);
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const user = await User.findOne({ phone: cleanPhone });
    if (!user) {
      return sendError(res, 'No registered delivery partner found for this phone number.', 404, { isRegistered: false });
    }
    const partner = await DeliveryPartner.findOne({ user: user._id });
    if (!partner) {
      return sendError(res, 'No delivery partner profile found.', 404, { isRegistered: false });
    }

    return sendSuccess(res, {
      id: partner._id,
      phone: cleanPhone,
      fullName: partner.fullName,
      status: partner.status,
      isApproved: partner.status === 'APPROVED',
      workMode: partner.workMode,
      operatingCity: partner.operatingCity,
      preferredStations: partner.preferredStations,
      submittedAt: partner.createdAt
    }, 'Delivery partner status fetched successfully.');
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

    if (partner.isOnline) {
      broadcastEvent('delivery_partner_online', { partnerId: partner._id });
      broadcastEvent('delivery_partner_available', { partnerId: partner._id });
    } else {
      broadcastEvent('delivery_partner_offline', { partnerId: partner._id });
    }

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
    const partner = await DeliveryPartner.findOne({ user: req.user._id })
      .populate('user', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'selectedRestaurantIds',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'registeredVendors',
        select: 'kitchenName ownerName phone address city state deliveryStations profilePhoto kitchenPhotos status rating fssaiNumber fssaiExpiry kitchenType operatingHours cookingCapacity jainDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      });
    if (!partner) return sendError(res, 'Delivery partner profile not found.', 404);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const isRestSpecific = partner.workMode === 'RESTAURANT_SPECIFIC';
    const restIds = (partner.selectedRestaurantIds && partner.selectedRestaurantIds.length > 0)
      ? partner.selectedRestaurantIds
      : (partner.vendor ? [partner.vendor] : []);

    let newAssignmentsQuery = {
      deliveryPartner: partner._id,
      status: 'OFFERED',
      expiresAt: { $gt: new Date() }
    };

    const [
      allOfferedAssignments,
      activeDeliveries,
      completedToday
    ] = await Promise.all([
      DeliveryAssignment.find(newAssignmentsQuery)
        .populate({
          path: 'order',
          populate: [
            { path: 'vendor', select: 'kitchenName profilePhoto kitchenPhotos address ownerName' },
            { path: 'customer', select: 'name phone' }
          ]
        }),
      Order.find({
        deliveryPartner: partner._id,
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] }
      }).populate('vendor', 'kitchenName profilePhoto kitchenPhotos address ownerName'),
      Order.countDocuments({
        deliveryPartner: partner._id,
        orderStatus: 'DELIVERED',
        updatedAt: { $gte: todayStart }
      })
    ]);

    let filteredAssignments = allOfferedAssignments;
    if (isRestSpecific && restIds.length > 0) {
      filteredAssignments = allOfferedAssignments.filter(a =>
        a.order && a.order.vendor && restIds.some(r => r.toString() === (a.order.vendor._id || a.order.vendor).toString())
      );
    }

    return sendSuccess(res, {
      partner,
      stats: {
        isOnline: partner.isOnline,
        status: partner.status,
        workMode: partner.workMode,
        operatingCity: partner.operatingCity,
        newAssignmentsCount: filteredAssignments.length,
        activeDeliveriesCount: activeDeliveries.length,
        completedToday,
        totalEarningsPaise: partner.earningsPaise?.total || 0,
        pendingSettlementPaise: partner.earningsPaise?.pendingSettlement || 0
      },
      newAssignments: filteredAssignments,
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

    const isRestSpecific = partner.workMode === 'RESTAURANT_SPECIFIC';
    const restIds = (partner.selectedRestaurantIds && partner.selectedRestaurantIds.length > 0)
      ? partner.selectedRestaurantIds
      : (partner.vendor ? [partner.vendor] : []);

    let assignments = await DeliveryAssignment.find({
      deliveryPartner: partner._id,
      status: { $in: ['OFFERED', 'ACCEPTED'] }
    }).populate({
      path: 'order',
      populate: [
        { path: 'vendor', select: 'kitchenName profilePhoto kitchenPhotos address ownerName' },
        { path: 'customer', select: 'name phone' }
      ]
    }).sort({ createdAt: -1 });

    if (isRestSpecific && restIds.length > 0) {
      assignments = assignments.filter(a =>
        a.order && a.order.vendor && restIds.some(r => r.toString() === (a.order.vendor._id || a.order.vendor).toString())
      );
    }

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

    // Atomic active check
    const activeCount = await Order.countDocuments({
      deliveryPartner: partner._id,
      orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] }
    });
    if (activeCount > 0) {
      return sendError(res, 'You already have an active in-progress delivery.', 400);
    }

    assignment.status = 'ACCEPTED';
    assignment.deliveryPartner = partner._id;
    assignment.respondedAt = new Date();
    await assignment.save();

    const order = await Order.findById(assignment.order);
    if (order) {
      order.deliveryPartner = partner._id;
      await order.save();
    }

    partner.dutyStatus = 'BUSY';
    await partner.save();

    if (order) {
      await recordDeliveryEvent({
        orderId: order._id,
        deliveryAssignmentId: assignment._id,
        deliveryPartnerId: partner._id,
        eventType: 'PARTNER_ACCEPTED',
        title: 'Partner Accepted Assignment',
        previousStatus: 'OFFERED',
        newStatus: 'ACCEPTED',
        actorType: 'DELIVERY_PARTNER',
        actorId: partner._id,
        actorName: partner.fullName || req.user?.name || 'Delivery Partner',
        notes: `Partner accepted assignment at station ${assignment.stationCode}`
      });
    }

    broadcastEvent('assignment_accepted', {
      assignmentId: assignment._id,
      partnerId: partner._id,
      orderNumber: order?.orderNumber
    });
    broadcastEvent('delivery_assignment_accepted', {
      assignmentId: assignment._id,
      partnerId: partner._id,
      orderNumber: order?.orderNumber
    });
    broadcastEvent('delivery_partner_busy', {
      partnerId: partner._id,
      orderNumber: order?.orderNumber
    });
    broadcastEvent('delivery_partner_updated', {
      partnerId: partner._id,
      dutyStatus: 'BUSY',
      isOnline: true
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

    await recordDeliveryEvent({
      orderId: assignment.order,
      deliveryAssignmentId: assignment._id,
      deliveryPartnerId: assignment.deliveryPartner || null,
      eventType: 'PARTNER_REJECTED',
      title: 'Partner Declined Assignment',
      previousStatus: 'OFFERED',
      newStatus: 'REJECTED',
      actorType: 'DELIVERY_PARTNER',
      actorId: assignment.deliveryPartner || null,
      actorName: req.user?.name || 'Delivery Partner',
      notes: reason,
      isException: true
    });

    broadcastEvent('assignment_rejected', {
      assignmentId: assignment._id,
      reason
    });
    broadcastEvent('delivery_assignment_rejected', {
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
    if (!partner) return sendError(res, 'Partner profile not found.', 404);

    if (!otp || otp.length !== 4) {
      return sendError(res, 'Please enter a 4-digit Delivery OTP given by passenger.', 400);
    }

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found', 404);

    const result = await orderEngine.verifyDeliveryOTP(orderId, otp, partner._id);
    if (!result.success) {
      return sendError(res, result.message, 400);
    }

    // Dynamic Delivery Partner Earning = exact customer delivery charge configured for this order
    const payoutPaise = (order.pricing?.deliveryPartnerPayablePaise !== undefined && order.pricing?.deliveryPartnerPayablePaise !== null)
      ? order.pricing.deliveryPartnerPayablePaise
      : (order.pricing?.deliveryFeePaise || 0);

    // Prevent duplicate credits using strict order-based idempotency check
    if (!order.deliveryEarningsCredited) {
      partner.earningsPaise = partner.earningsPaise || { total: 0, pendingSettlement: 0, paid: 0 };
      partner.earningsPaise.total = (partner.earningsPaise.total || 0) + payoutPaise;
      partner.earningsPaise.pendingSettlement = (partner.earningsPaise.pendingSettlement || 0) + payoutPaise;
      partner.totalDeliveries = (partner.totalDeliveries || 0) + 1;
      await partner.save();

      order.deliveryEarningsCredited = true;
      order.deliveryEarning = payoutPaise / 100;
      order.deliveryEarningPaise = payoutPaise;
      order.deliverySettlementStatus = 'PENDING';
      order.deliveryPartner = partner._id;
      order.deliveryPartnerId = partner._id;
      await order.save();

      // Update DeliveryAssignment
      await DeliveryAssignment.updateMany(
        { order: order._id, deliveryPartner: partner._id },
        {
          $set: {
            status: 'COMPLETED',
            completedAt: new Date(),
            deliveryCharge: (order.pricing?.deliveryFeePaise || 0) / 100,
            partnerEarning: payoutPaise / 100,
            partnerEarningPaise: payoutPaise,
            settlementStatus: 'PENDING'
          }
        }
      );

      await recordDeliveryEvent({
        orderId: order._id,
        deliveryPartnerId: partner._id,
        eventType: 'EARNINGS_CREDITED',
        title: 'Partner Earnings Credited',
        newStatus: 'PENDING_SETTLEMENT',
        actorType: 'SYSTEM',
        actorName: 'Delivery Payroll Engine',
        notes: `₹${(payoutPaise / 100).toFixed(2)} credited to ${partner.fullName}'s pending payout ledger`,
        metadata: { payoutPaise, deliveryChargePaise: order.pricing?.deliveryFeePaise || 0 }
      });

      broadcastEvent('delivery_completed', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        partnerId: partner._id,
        payoutPaise
      });

      broadcastEvent('earnings_updated', {
        partnerId: partner._id,
        totalEarningsPaise: partner.earningsPaise.total,
        payoutPaise
      });
    }

    const payoutRupees = (payoutPaise / 100).toFixed(2);
    return sendSuccess(res, {
      payoutPaise,
      payoutRupees,
      totalEarningsPaise: partner.earningsPaise.total
    }, `Delivery verified! ₹${payoutRupees} payout credited to your wallet.`);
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
    await order.save();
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

    const ledger = await computePartnerAuthoritativeLedger(partner._id, {
      range: req.query.range || 'all',
      customStart: req.query.customStart,
      customEnd: req.query.customEnd,
      paymentStatus: req.query.paymentStatus || 'ALL',
      search: req.query.search || ''
    });

    const formattedHistory = ledger.deliveries.map((d) => ({
      _id: d.orderId,
      orderId: d.orderId,
      deliveryId: d.deliveryId,
      orderNumber: d.orderNumber,
      restaurantName: d.vendorName || 'Jain Kitchen Partner',
      deliveryDate: d.deliveryDate,
      deliveryStation: d.stationName || d.stationCode || 'Station Platform',
      deliveryStationCode: d.stationCode,
      deliveryCharge: d.deliveryChargePaise / 100,
      deliveryChargePaise: d.deliveryChargePaise,
      partnerEarnings: d.partnerEarningPaise / 100,
      partnerEarningsPaise: d.partnerEarningPaise,
      paidAmountPaise: d.paidAmountPaise,
      remainingPayablePaise: d.remainingPayablePaise,
      settlementStatus: d.paymentStatus,
      paymentStatus: d.paymentStatus,
      settlementId: d.settlementId,
      transactionId: d.transactionId,
      paymentMethod: d.paymentMethod,
      paymentDate: d.paymentDate,
      paymentProofUrl: d.paymentProofUrl,
      receiptFileUrl: d.receiptFileUrl,
      receiptNumber: d.receiptNumber,
      adminNotes: d.adminNotes,
      verificationMode: d.verificationMode,
      trainNumber: d.trainNumber,
      trainName: d.trainName,
      coach: d.coach,
      seat: d.seat
    }));

    const ls = ledger.lifetimeSummary;

    return sendSuccess(res, {
      partnerInfo: ledger.partnerInfo,
      earnings: {
        total: ls.totalEarningsPaise,
        today: ls.todayEarningsPaise,
        weekly: ls.weeklyEarningsPaise,
        monthly: ls.monthlyEarningsPaise,
        pendingSettlement: ls.pendingEarningsPaise,
        processing: ls.processingAmountPaise,
        paid: ls.settledAmountPaise
      },
      metrics: {
        totalEarningsPaise: ls.totalEarningsPaise,
        todayEarningsPaise: ls.todayEarningsPaise,
        weeklyEarningsPaise: ls.weeklyEarningsPaise,
        monthlyEarningsPaise: ls.monthlyEarningsPaise,
        pendingEarningsPaise: ls.pendingEarningsPaise,
        processingAmountPaise: ls.processingAmountPaise,
        settledAmountPaise: ls.settledAmountPaise,
        completedDeliveries: ls.completedDeliveries,
        paidDeliveriesCount: ls.paidDeliveriesCount,
        unpaidDeliveriesCount: ls.unpaidDeliveriesCount,
        totalTransactions: ls.totalTransactions
      },
      lifetimeSummary: ls,
      periodSummary: ledger.periodSummary,
      totalDeliveries: ls.completedDeliveries,
      history: formattedHistory,
      deliveries: ledger.deliveries,
      settlements: ledger.settlements
    });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function getDeliverySettlementReceiptPartner(req, res, next) {
  try {
    const receipt = await getSettlementReceiptData(req.params.settlementId, req.user);
    return sendSuccess(res, receipt);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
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
    const { subject, category = 'Delivery Delay', message, orderId, priority = 'HIGH' } = req.body;
    const ticket = await SupportTicket.create({
      ticketNumber: `DP-TKT-${Date.now().toString().slice(-6)}`,
      raisedBy: req.user._id,
      user: req.user._id,
      role: 'DELIVERY_PARTNER',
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

export async function getRestaurantsList(req, res, next) {
  try {
    const { city, station } = req.query;
    const query = { status: { $in: ['APPROVED', 'PENDING_VERIFICATION'] } };
    if (city) {
      query['address.city'] = new RegExp(city.trim(), 'i');
    }
    if (station) {
      query.deliveryStations = station.trim().toUpperCase();
    }
    const restaurants = await Vendor.find(query)
      .select('kitchenName ownerName address profilePhoto kitchenPhotos deliveryStations operatingHours rating jainDeclaration status')
      .sort({ createdAt: -1 });

    const formatted = restaurants.map(r => ({
      _id: r._id,
      id: r._id,
      kitchenName: r.kitchenName,
      ownerName: r.ownerName,
      profilePhoto: r.profilePhoto || (r.kitchenPhotos && r.kitchenPhotos[0]) || '',
      city: r.address?.city || '',
      fullAddress: r.address?.street ? `${r.address.street}, ${r.address.city}` : (r.address?.city || ''),
      deliveryStations: r.deliveryStations || [],
      isOpen: r.operatingHours?.isOpen !== false,
      operatingHours: r.operatingHours,
      rating: r.rating?.average || 4.8,
      ratingCount: r.rating?.count || 0,
      jainDeclaration: r.jainDeclaration,
      status: r.status
    }));

    return sendSuccess(res, formatted);
  } catch (err) {
    next(err);
  }
}
