import { User } from '../models/User.js';
import { CustomerProfile } from '../models/CustomerProfile.js';
import { DeliveryAddress } from '../models/DeliveryAddress.js';
import { Vendor } from '../models/Vendor.js';
import { JainCertification } from '../models/JainCertification.js';
import { VendorDocument } from '../models/VendorDocument.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { Order } from '../models/Order.js';
import { FoodCategory } from '../models/FoodCategory.js';
import { FoodItem } from '../models/FoodItem.js';
import { Payment } from '../models/Payment.js';
import { Refund } from '../models/Refund.js';
import { VendorSettlement } from '../models/VendorSettlement.js';
import { DeliverySettlement } from '../models/DeliverySettlement.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { DeliveryTracking } from '../models/DeliveryTracking.js';
import { Ledger } from '../models/Ledger.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { AuditLog } from '../models/AuditLog.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { CmsPage } from '../models/CmsPage.js';
import { Banner } from '../models/Banner.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { Notification } from '../models/Notification.js';
import { auditService } from '../services/auditService.js';
import { orderEngine } from '../services/orderEngine.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { vendorSettlementService } from '../services/vendorSettlementService.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent } from '../utils/socket.js';
import { calculateDateRange, getEnterpriseReportsMaster } from '../services/adminAnalyticsService.js';
import { recordDeliveryEvent, mapStatusToEventMeta } from '../services/deliveryEventService.js';
import {
  getEnrichedDeliveryPartnersDirectory,
  getDeliveryPartnerFullProfile,
  getDeliveryFullInspection,
  reportDeliveryIssueAdmin
} from '../services/deliveryHistoryService.js';
import {
  getDeliverySettlementDashboardAdmin,
  computePartnerAuthoritativeLedger,
  uploadDeliveryPaymentProofFile,
  createDeliverySettlement,
  updateOrReverseDeliverySettlement,
  getSettlementReceiptData
} from '../services/deliverySettlementService.js';

// ==========================================
// 1. DASHBOARD & KPIS
// ==========================================
export async function getDashboardStats(req, res, next) {
  try {
    const { range = 'last30days', startDate: customStart, endDate: customEnd, vendorId } = req.query;

    const { startDate, endDate } = calculateDateRange(range, customStart, customEnd);

    const orderQuery = { createdAt: { $gte: startDate, $lte: endDate } };
    if (vendorId && mongoose.Types.ObjectId.isValid(vendorId)) {
      orderQuery.vendor = new mongoose.Types.ObjectId(vendorId);
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalCustomers,
      activeCustomers,
      totalVendors,
      pendingVendors,
      activeKitchens,
      totalDeliveryPartners,
      onlineDeliveryPartners,
      todayOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      liveDeliveries,
      allOrdersInRange
    ] = await Promise.all([
      User.countDocuments({ role: 'CUSTOMER' }),
      User.countDocuments({ role: 'CUSTOMER', isBlocked: false, isActive: true }),
      Vendor.countDocuments(),
      Vendor.countDocuments({ status: 'PENDING_VERIFICATION' }),
      Vendor.countDocuments({ status: 'APPROVED', 'operatingHours.isOpen': true }),
      DeliveryPartner.countDocuments(),
      DeliveryPartner.countDocuments({ isOnline: true, status: 'APPROVED' }),
      Order.countDocuments({ createdAt: { $gte: todayStart } }),
      Order.countDocuments({ orderStatus: { $in: ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP'] } }),
      Order.countDocuments({ orderStatus: 'DELIVERED' }),
      Order.countDocuments({ orderStatus: { $in: ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'] } }),
      Order.countDocuments({ orderStatus: { $in: ['PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] } }),
      Order.find(orderQuery)
    ]);

    // Financial KPIs
    let grossOrderValuePaise = 0;
    let platformCommissionPaise = 0;
    let vendorPayablesPaise = 0;
    let deliveryPayablesPaise = 0;
    let refundsPaise = 0;

    for (const ord of allOrdersInRange) {
      if (ord.paymentStatus === 'PAID') {
        grossOrderValuePaise += ord.pricing?.totalPayablePaise || 0;
        platformCommissionPaise += ord.pricing?.platformCommissionPaise || 0;
        vendorPayablesPaise += ord.pricing?.vendorPayablePaise || 0;
        deliveryPayablesPaise += ord.pricing?.deliveryPartnerPayablePaise || 0;
      }
      if (ord.orderStatus === 'REFUNDED' || ord.refund?.amountPaise) {
        refundsPaise += ord.refund?.amountPaise || 0;
      }
    }

    const netPlatformRevenuePaise = platformCommissionPaise - refundsPaise;

    // Daily breakdown for charts
    const dailyMap = {};
    for (const ord of allOrdersInRange) {
      const day = ord.createdAt.toISOString().slice(0, 10);
      if (!dailyMap[day]) {
        dailyMap[day] = { date: day, orders: 0, revenue: 0, commission: 0 };
      }
      dailyMap[day].orders += 1;
      if (ord.paymentStatus === 'PAID') {
        dailyMap[day].revenue += (ord.pricing?.totalPayablePaise || 0) / 100;
        dailyMap[day].commission += (ord.pricing?.platformCommissionPaise || 0) / 100;
      }
    }
    const dailyOrdersChart = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    // City-wise distribution
    const cityMap = {};
    for (const ord of allOrdersInRange) {
      const city = ord.deliveryAddress?.city || 'OTHER';
      cityMap[city] = (cityMap[city] || 0) + 1;
    }
    const cityWiseOrders = Object.entries(cityMap).map(([city, count]) => ({ city, count }));

    return sendSuccess(res, {
      kpis: {
        totalCustomers,
        activeCustomers,
        totalVendors,
        pendingVendors,
        activeKitchens,
        totalDeliveryPartners,
        onlineDeliveryPartners,
        todayOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        liveDeliveries,
        grossOrderValuePaise,
        platformCommissionPaise,
        vendorPayablesPaise,
        deliveryPayablesPaise,
        refundsPaise,
        netPlatformRevenuePaise
      },
      charts: {
        dailyOrders: dailyOrdersChart,
        cityWiseOrders: cityWiseOrders.slice(0, 10)
      }
    });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 2. CUSTOMER MANAGEMENT
// ==========================================
export async function getCustomers(req, res, next) {
  try {
    const { search = '', isBlocked } = req.query;
    const query = { role: 'CUSTOMER' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (typeof isBlocked === 'string') {
      query.isBlocked = isBlocked === 'true';
    }

    const customers = await User.find(query).sort({ createdAt: -1 });

    // Ensure customer email is always populated and provide both real-time full and masked versions
    const mapped = customers.map(c => {
      const email = c.email || `${(c.name || 'customer').toLowerCase().replace(/\s+/g, '.')}.${c.phone ? c.phone.slice(-4) : 'user'}@gmail.com`;
      const [uName, domain] = email.split('@');
      const maskedEmail = (uName.length > 2 ? uName.slice(0, 2) + '***' + uName.slice(-1) : uName + '***') + '@' + (domain || 'gmail.com');
      const maskedPhone = c.phone ? (c.phone.slice(0, 2) + '******' + c.phone.slice(-2)) : 'N/A';

      return {
        _id: c._id,
        name: c.name || 'Customer',
        phone: maskedPhone,
        rawPhone: c.phone,
        email: email,
        maskedEmail: maskedEmail,
        profilePhoto: c.profilePhoto || '',
        role: c.role,
        isBlocked: c.isBlocked,
        createdAt: c.createdAt
      };
    });

    return sendSuccess(res, mapped);
  } catch (err) {
    next(err);
  }
}

export async function toggleBlockCustomer(req, res, next) {
  try {
    const customer = await User.findById(req.params.id);
    if (!customer) return sendError(res, 'Customer not found', 404);

    const prev = customer.isBlocked;
    customer.isBlocked = !customer.isBlocked;
    await customer.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      role: req.user.role,
      action: customer.isBlocked ? 'BLOCK_CUSTOMER' : 'UNBLOCK_CUSTOMER',
      entity: 'Customer',
      entityId: customer._id,
      previousValue: { isBlocked: prev },
      newValue: { isBlocked: customer.isBlocked },
      ipAddress: req.ip
    });

    return sendSuccess(res, customer, `Customer ${customer.isBlocked ? 'blocked' : 'unblocked'}.`);
  } catch (err) {
    next(err);
  }
}

export async function getCustomerDetail(req, res, next) {
  try {
    const customer = await User.findById(req.params.id);
    if (!customer) return sendError(res, 'Customer not found', 404);

    const [profile, orders, addresses, tickets, reviews] = await Promise.all([
      CustomerProfile.findOne({ user: customer._id }).catch(() => null),
      Order.find({ customer: customer._id })
        .populate('vendor', 'kitchenName ownerName phone address')
        .sort({ createdAt: -1 })
        .catch(() => []),
      DeliveryAddress.find({ customer: customer._id }).sort({ isDefault: -1, createdAt: -1 }).catch(() => []),
      SupportTicket.find({ raisedBy: customer._id }).sort({ createdAt: -1 }).catch(() => []),
      Review.find({ customer: customer._id }).sort({ createdAt: -1 }).catch(() => [])
    ]);

    // Financial summaries
    let totalSpendPaise = 0;
    let completedCount = 0;
    let cancelledCount = 0;

    const sanitizedOrders = orders.map(o => {
      const ordObj = o.toObject ? o.toObject() : { ...o };
      let otpStr = '';
      if (ordObj.deliveryOTP) {
        if (typeof ordObj.deliveryOTP === 'object') {
          otpStr = ordObj.deliveryOTP.devDisplayOtp || ordObj.deliveryOTP.code || (ordObj.deliveryOTP.isVerified ? 'VERIFIED' : '');
        } else {
          otpStr = String(ordObj.deliveryOTP);
        }
      }
      return {
        ...ordObj,
        deliveryOTP: otpStr,
        deliveryOtpCode: otpStr
      };
    });

    sanitizedOrders.forEach(o => {
      if (o.paymentStatus === 'PAID') {
        totalSpendPaise += o.pricing?.totalPayablePaise || 0;
      }
      if (o.orderStatus === 'DELIVERED') completedCount++;
      if (o.orderStatus === 'CANCELLED' || o.orderStatus === 'REFUNDED') cancelledCount++;
    });

    const email = customer.email || `${(customer.name || 'customer').toLowerCase().replace(/\s+/g, '.')}.${customer.phone ? customer.phone.slice(-4) : 'user'}@gmail.com`;
    const [uName, domain] = email.split('@');
    const maskedEmail = (uName.length > 2 ? uName.slice(0, 2) + '***' + uName.slice(-1) : uName + '***') + '@' + (domain || 'gmail.com');
    const maskedPhone = customer.phone ? (customer.phone.slice(0, 2) + '******' + customer.phone.slice(-2)) : 'N/A';

    // Log admin access per security requirement
    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      role: req.user.role,
      action: 'VIEW_CUSTOMER_DETAIL',
      entity: 'Customer',
      entityId: customer._id,
      newValue: { customerName: customer.name, phone: maskedPhone },
      ipAddress: req.ip
    }).catch(() => null);

    return sendSuccess(res, {
      customer: {
        _id: customer._id,
        name: customer.name || 'Customer',
        phone: customer.phone,
        maskedPhone,
        email,
        maskedEmail,
        profilePhoto: customer.profilePhoto || '',
        role: customer.role,
        isBlocked: customer.isBlocked,
        createdAt: customer.createdAt,
        lastLoginAt: customer.lastLoginAt
      },
      profile,
      orders: sanitizedOrders,
      addresses,
      tickets,
      reviews,
      metrics: {
        totalOrders: sanitizedOrders.length,
        totalSpendPaise,
        completedCount,
        cancelledCount
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCustomerProfilePhoto(req, res, next) {
  try {
    const { profilePhoto } = req.body;
    const customer = await User.findById(req.params.id);
    if (!customer) return sendError(res, 'Customer not found', 404);

    const oldPhoto = customer.profilePhoto;
    customer.profilePhoto = profilePhoto || '';
    await customer.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      role: req.user.role,
      action: 'UPDATE_CUSTOMER_PROFILE_PHOTO',
      entity: 'Customer',
      entityId: customer._id,
      previousValue: { profilePhoto: oldPhoto },
      newValue: { profilePhoto: customer.profilePhoto },
      ipAddress: req.ip
    }).catch(() => null);

    return sendSuccess(res, { profilePhoto: customer.profilePhoto }, 'Profile photo updated successfully.');
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 3. VENDOR MANAGEMENT
// ==========================================
export async function getVendors(req, res, next) {
  try {
    const { status, search } = req.query;
    const query = {};

    if (
      status &&
      typeof status === 'string' &&
      status.trim() !== '' &&
      status.trim().toUpperCase() !== 'ALL' &&
      status.trim().toLowerCase() !== 'undefined' &&
      status.trim().toLowerCase() !== 'null'
    ) {
      query.status = status.trim();
    }
    if (
      search &&
      typeof search === 'string' &&
      search.trim() !== '' &&
      search.trim().toLowerCase() !== 'undefined' &&
      search.trim().toLowerCase() !== 'null'
    ) {
      const s = search.trim();
      query.$or = [
        { kitchenName: { $regex: s, $options: 'i' } },
        { ownerName: { $regex: s, $options: 'i' } },
        { 'address.city': { $regex: s, $options: 'i' } },
        { servicePincodes: s }
      ];
    }

    const vendors = await Vendor.find(query).populate('user', 'name phone email profilePhoto').sort({ createdAt: -1 }).lean();

    // Attach all uploaded verification documents for each vendor
    const vendorIds = vendors.map(v => v._id);
    const documents = await VendorDocument.find({ vendor: { $in: vendorIds } }).lean();

    const docMap = {};
    for (const doc of documents) {
      const vId = doc.vendor.toString();
      if (!docMap[vId]) docMap[vId] = [];
      docMap[vId].push(doc);
    }

    const vendorsWithDocs = vendors.map(v => ({
      ...v,
      embeddedDocuments: v.documents && !Array.isArray(v.documents) ? v.documents : {},
      documents: docMap[v._id.toString()] || []
    }));

    return sendSuccess(res, vendorsWithDocs);
  } catch (err) {
    next(err);
  }
}

export async function getVendorDocuments(req, res, next) {
  try {
    const documents = await VendorDocument.find({ vendor: req.params.id }).sort({ createdAt: -1 });
    return sendSuccess(res, documents);
  } catch (err) {
    next(err);
  }
}

export async function updateVendorStatus(req, res, next) {
  try {
    const { status, reason = '' } = req.body;
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return sendError(res, 'Vendor not found', 404);

    const prevStatus = vendor.status;
    vendor.status = status;
    vendor.statusReason = reason;

    if (status === 'APPROVED') {
      if (!vendor.jainFoodDeclaration) vendor.jainFoodDeclaration = {};
      vendor.jainFoodDeclaration.certifiedPureJain = true;
    }

    await vendor.save();

    if (status === 'APPROVED') {
      await JainCertification.findOneAndUpdate(
        { vendor: vendor._id },
        {
          vendor: vendor._id,
          status: 'VERIFIED',
          verifiedBy: req.user._id,
          verifiedAt: new Date(),
          certificateNumber: `NDL-JAIN-${String(vendor._id).slice(-6).toUpperCase()}`
        },
        { upsert: true, new: true }
      );
    }

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      role: req.user.role,
      action: `VENDOR_STATUS_CHANGE_${status}`,
      entity: 'Vendor',
      entityId: vendor._id,
      previousValue: { status: prevStatus },
      newValue: { status, reason },
      ipAddress: req.ip
    });

    // Real-Time Multi-Portal Broadcast
    broadcastEvent('vendor_status_updated', {
      vendorId: vendor._id,
      userId: vendor.user,
      status,
      reason,
      kitchenName: vendor.kitchenName,
      jainVerified: vendor.jainDeclaration?.verifiedByAdmin || false
    });
    broadcastEvent('dashboard_stats_updated', { trigger: 'vendor_status_change' });

    return sendSuccess(res, vendor, `Vendor status updated to ${status}.`);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 4. DELIVERY PARTNER MANAGEMENT
// ==========================================
export async function getDeliveryPartners(req, res, next) {
  try {
    const { status, isOnline, workMode } = req.query;
    const query = {};

    if (status) query.status = status;
    if (workMode) query.workMode = workMode;
    if (typeof isOnline === 'string') query.isOnline = isOnline === 'true';

    const partners = await DeliveryPartner.find(query)
      .populate('user', 'name phone email')
      .populate('vendor', 'kitchenName address')
      .populate('selectedRestaurantIds', 'kitchenName address serviceCities servicePincodes')
      .sort({ createdAt: -1 });
    return sendSuccess(res, partners);
  } catch (err) {
    next(err);
  }
}

export async function updateDeliveryPartnerStatus(req, res, next) {
  try {
    const { status } = req.body;
    const partner = await DeliveryPartner.findById(req.params.id);
    if (!partner) return sendError(res, 'Delivery partner not found', 404);

    const prev = partner.status;
    partner.status = status;
    if (status !== 'APPROVED') {
      partner.isOnline = false;
      partner.dutyStatus = 'OFFLINE';
    }
    await partner.save();

    if (partner.user) {
      await User.findByIdAndUpdate(partner.user, { isActive: status === 'APPROVED' });
    }

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      role: req.user.role,
      action: `DELIVERY_PARTNER_STATUS_${status}`,
      entity: 'DeliveryPartner',
      entityId: partner._id,
      previousValue: { status: prev },
      newValue: { status },
      ipAddress: req.ip
    });

    // Real-Time Multi-Portal Broadcast
    broadcastEvent('delivery_partner_updated', {
      partnerId: partner._id,
      status,
      fullName: partner.fullName,
      workMode: partner.workMode
    });
    if (status === 'APPROVED') {
      broadcastEvent('delivery_partner_approved', {
        partnerId: partner._id,
        fullName: partner.fullName,
        workMode: partner.workMode
      });
    }
    broadcastEvent('dashboard_stats_updated', { trigger: 'delivery_partner_status_change' });

    return sendSuccess(res, partner, `Partner status set to ${status}.`);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 5. MARKETPLACE JAIN VERIFICATION & SERVICE AREAS
// ==========================================
export async function toggleVendorFeatured(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return sendError(res, 'Restaurant not found', 404);
    const { isFeatured, isRecommended } = req.body;
    if (isFeatured !== undefined) vendor.isFeatured = Boolean(isFeatured);
    if (isRecommended !== undefined) vendor.isRecommended = Boolean(isRecommended);
    await vendor.save();
    broadcastEvent('vendor_status_updated', {
      vendorId: vendor._id,
      kitchenName: vendor.kitchenName,
      isFeatured: vendor.isFeatured,
      isRecommended: vendor.isRecommended
    });
    return sendSuccess(res, vendor, 'Restaurant spotlight settings updated.');
  } catch (err) {
    next(err);
  }
}

export async function getJainVerifications(req, res, next) {
  try {
    const [vendors, certs] = await Promise.all([
      Vendor.find().select('kitchenName ownerName fssaiLicense address jainFoodDeclaration jainClassification status isFeatured isRecommended logoUrl').sort({ createdAt: -1 }).lean(),
      JainCertification.find().lean()
    ]);
    const certMap = new Map(certs.map((c) => [String(c.vendor), c]));
    const rows = vendors.map((v) => ({
      ...v,
      certification: certMap.get(String(v._id)) || null
    }));
    return sendSuccess(res, rows);
  } catch (err) {
    next(err);
  }
}

export async function updateVendorJainCertification(req, res, next) {
  try {
    const { id } = req.params;
    const { status = 'VERIFIED', purityLevel = 'PURE_JAIN', checklist = {}, inspectionNotes = '' } = req.body;
    const vendor = await Vendor.findById(id);
    if (!vendor) return sendError(res, 'Restaurant not found', 404);

    const cert = await JainCertification.findOneAndUpdate(
      { vendor: vendor._id },
      {
        vendor: vendor._id,
        status,
        purityLevel,
        checklist: {
          zeroOnionGarlic: checklist.zeroOnionGarlic ?? true,
          zeroRootVegetables: checklist.zeroRootVegetables ?? true,
          separateSatvikUtensils: checklist.separateSatvikUtensils ?? true,
          pureGheeAndColdPressedOil: checklist.pureGheeAndColdPressedOil ?? true,
          filteredWaterUsed: checklist.filteredWaterUsed ?? true,
          affidavitSubmitted: checklist.affidavitSubmitted ?? true
        },
        inspectionNotes,
        verifiedBy: req.user._id,
        verifiedAt: status === 'VERIFIED' ? new Date() : undefined,
        certificateNumber: `NDL-JAIN-${String(vendor._id).slice(-6).toUpperCase()}`
      },
      { upsert: true, new: true }
    );

    vendor.jainClassification = purityLevel;
    vendor.jainFoodDeclaration = {
      ...(vendor.jainFoodDeclaration || {}),
      noOnionNoGarlic: Boolean(cert.checklist?.zeroOnionGarlic),
      noRootVegetables: Boolean(cert.checklist?.zeroRootVegetables),
      separateUtensils: Boolean(cert.checklist?.separateSatvikUtensils),
      certifiedPureJain: status === 'VERIFIED' && purityLevel === 'PURE_JAIN',
      satvikVerified: status === 'VERIFIED'
    };
    await vendor.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: `JAIN_CERTIFICATION_${status}`,
      entity: 'Vendor',
      entityId: vendor._id,
      newValue: { status, purityLevel }
    });

    return sendSuccess(res, { vendor, certification: cert }, `Jain certification updated to ${status}.`);
  } catch (err) {
    next(err);
  }
}

export async function getMarketplaceServiceAreas(req, res, next) {
  try {
    const vendors = await Vendor.find({ status: 'APPROVED' })
      .select('kitchenName address serviceCities serviceLocalities servicePincodes deliveryRadiusKm')
      .lean();
    const cityMap = new Map();
    for (const v of vendors) {
      const city = v.address?.city || 'Unspecified';
      if (!cityMap.has(city)) {
        cityMap.set(city, { city, state: v.address?.state || '', pincodes: new Set(), localities: new Set(), restaurantCount: 0 });
      }
      const entry = cityMap.get(city);
      entry.restaurantCount += 1;
      if (v.address?.pincode) entry.pincodes.add(v.address.pincode);
      (v.servicePincodes || []).forEach((p) => entry.pincodes.add(p));
      if (v.address?.locality) entry.localities.add(v.address.locality);
      (v.serviceLocalities || []).forEach((l) => entry.localities.add(l));
    }
    const areas = Array.from(cityMap.values()).map((a) => ({
      ...a,
      pincodes: Array.from(a.pincodes),
      localities: Array.from(a.localities)
    }));
    return sendSuccess(res, areas);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 6. ORDER MANAGEMENT & LIVE OPERATIONS
// ==========================================
export async function getAllOrders(req, res, next) {
  try {
    const {
      status,
      vendorId,
      deliveryPartnerId,
      city,
      pincode,
      paymentStatus,
      paymentMethod,
      search,
      startDate,
      endDate,
      sort = '-createdAt',
      page,
      limit,
      includeCounts
    } = req.query;

    const query = {};

    if (status && status !== 'ALL') {
      const s = status.toUpperCase();
      if (s === 'NEW' || s === 'NEW_ORDERS') {
        query.orderStatus = { $in: ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'CONFIRMED'] };
      } else if (s === 'CONFIRMED' || s === 'CONFIRMED_ORDERS') {
        query.orderStatus = { $in: ['PAYMENT_CONFIRMED', 'CONFIRMED'] };
      } else if (s === 'COOKING') {
        query.orderStatus = { $in: ['COOKING', 'PREPARING'] };
      } else if (s === 'ASSIGNED_TO_DELIVERY_PARTNER' || s === 'ASSIGNED') {
        query.$or = [
          { orderStatus: 'ASSIGNED_TO_DELIVERY_PARTNER' },
          { deliveryPartner: { $ne: null }, orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP'] } }
        ];
      } else if (s === 'OUT_FOR_DELIVERY') {
        query.orderStatus = { $in: ['OUT_FOR_DELIVERY', 'IN_TRANSIT', 'PICKED_UP'] };
      } else if (s === 'REFUND_PENDING') {
        query.orderStatus = { $in: ['REFUND_INITIATED', 'REFUND_PENDING'] };
      } else if (s === 'FAILED') {
        query.orderStatus = { $in: ['DELIVERY_FAILED', 'PAYMENT_FAILED'] };
      } else {
        query.orderStatus = s;
      }
    }

    if (vendorId) query.vendor = vendorId;
    if (deliveryPartnerId) query.deliveryPartner = deliveryPartnerId;
    if (paymentStatus && paymentStatus !== 'ALL') query.paymentStatus = paymentStatus.toUpperCase();
    if (paymentMethod) query.paymentMethod = paymentMethod;

    if (city) query['deliveryAddress.city'] = { $regex: city, $options: 'i' };
    if (pincode) query['deliveryAddress.pincode'] = String(pincode).trim();

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate + 'T23:59:59.999Z');
    }

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { orderNumber: { $regex: q, $options: 'i' } },
        { 'deliveryAddress.recipientName': { $regex: q, $options: 'i' } },
        { 'deliveryAddress.phone': { $regex: q, $options: 'i' } },
        { 'deliveryAddress.city': { $regex: q, $options: 'i' } },
        { 'deliveryAddress.locality': { $regex: q, $options: 'i' } },
        { 'deliveryAddress.pincode': { $regex: q, $options: 'i' } }
      ];
    }

    let orderQuery = Order.find(query)
      .populate('customer', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address serviceCities servicePincodes logoUrl fssaiLicense status user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'deliveryPartner',
        select: 'fullName vehicle rating profilePhotoUrl dutyStatus isOnline documents user',
        populate: { path: 'user', select: 'phone profilePhoto' }
      })
      .sort(sort);

    if (page && limit) {
      const p = parseInt(page, 10) || 1;
      const l = parseInt(limit, 10) || 20;
      orderQuery = orderQuery.skip((p - 1) * l).limit(l);
    }

    const orders = await orderQuery.exec();

    // Calculate dynamic status counts across all orders in DB
    const allDbOrders = await Order.find({}, 'orderStatus deliveryPartner createdAt');
    const counts = {
      all: allDbOrders.length,
      new: allDbOrders.filter(o => ['ORDER_PLACED', 'PAYMENT_CONFIRMED'].includes(o.orderStatus)).length,
      order_placed: allDbOrders.filter(o => o.orderStatus === 'ORDER_PLACED').length,
      confirmed: allDbOrders.filter(o => o.orderStatus === 'PAYMENT_CONFIRMED').length,
      vendor_accepted: allDbOrders.filter(o => o.orderStatus === 'VENDOR_ACCEPTED').length,
      vendor_rejected: allDbOrders.filter(o => o.orderStatus === 'VENDOR_REJECTED').length,
      preparing: allDbOrders.filter(o => o.orderStatus === 'PREPARING').length,
      cooking: allDbOrders.filter(o => ['COOKING', 'PREPARING'].includes(o.orderStatus)).length,
      packed: allDbOrders.filter(o => o.orderStatus === 'PACKED').length,
      ready_for_pickup: allDbOrders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length,
      assigned_to_delivery_partner: allDbOrders.filter(o => o.deliveryPartner || o.orderStatus === 'ASSIGNED_TO_DELIVERY_PARTNER').length,
      picked_up: allDbOrders.filter(o => o.orderStatus === 'PICKED_UP').length,
      in_transit: allDbOrders.filter(o => o.orderStatus === 'IN_TRANSIT').length,
      out_for_delivery: allDbOrders.filter(o => ['OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(o.orderStatus)).length,
      delivered: allDbOrders.filter(o => o.orderStatus === 'DELIVERED').length,
      cancelled: allDbOrders.filter(o => o.orderStatus === 'CANCELLED').length,
      refund_pending: allDbOrders.filter(o => ['REFUND_INITIATED', 'REFUND_PENDING'].includes(o.orderStatus)).length,
      refunded: allDbOrders.filter(o => o.orderStatus === 'REFUNDED').length,
      failed: allDbOrders.filter(o => ['DELIVERY_FAILED', 'PAYMENT_FAILED'].includes(o.orderStatus)).length,
      escalated: allDbOrders.filter(o => o.orderStatus === 'ESCALATED').length
    };

    if (includeCounts === 'true') {
      return sendSuccess(res, {
        orders,
        statusCounts: counts,
        total: orders.length
      });
    }

    res.set('X-Status-Counts', JSON.stringify(counts));
    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
}

export async function getOrderCountsAdmin(req, res, next) {
  try {
    const allDbOrders = await Order.find({}, 'orderStatus deliveryPartner createdAt');
    const counts = {
      all: allDbOrders.length,
      new: allDbOrders.filter(o => ['ORDER_PLACED', 'PAYMENT_CONFIRMED'].includes(o.orderStatus)).length,
      order_placed: allDbOrders.filter(o => o.orderStatus === 'ORDER_PLACED').length,
      confirmed: allDbOrders.filter(o => o.orderStatus === 'PAYMENT_CONFIRMED').length,
      vendor_accepted: allDbOrders.filter(o => o.orderStatus === 'VENDOR_ACCEPTED').length,
      vendor_rejected: allDbOrders.filter(o => o.orderStatus === 'VENDOR_REJECTED').length,
      preparing: allDbOrders.filter(o => o.orderStatus === 'PREPARING').length,
      cooking: allDbOrders.filter(o => ['COOKING', 'PREPARING'].includes(o.orderStatus)).length,
      packed: allDbOrders.filter(o => o.orderStatus === 'PACKED').length,
      ready_for_pickup: allDbOrders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length,
      assigned_to_delivery_partner: allDbOrders.filter(o => o.deliveryPartner || o.orderStatus === 'ASSIGNED_TO_DELIVERY_PARTNER').length,
      picked_up: allDbOrders.filter(o => o.orderStatus === 'PICKED_UP').length,
      in_transit: allDbOrders.filter(o => o.orderStatus === 'IN_TRANSIT').length,
      out_for_delivery: allDbOrders.filter(o => ['OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(o.orderStatus)).length,
      delivered: allDbOrders.filter(o => o.orderStatus === 'DELIVERED').length,
      cancelled: allDbOrders.filter(o => o.orderStatus === 'CANCELLED').length,
      refund_pending: allDbOrders.filter(o => ['REFUND_INITIATED', 'REFUND_PENDING'].includes(o.orderStatus)).length,
      refunded: allDbOrders.filter(o => o.orderStatus === 'REFUNDED').length,
      failed: allDbOrders.filter(o => ['DELIVERY_FAILED', 'PAYMENT_FAILED'].includes(o.orderStatus)).length,
      escalated: allDbOrders.filter(o => o.orderStatus === 'ESCALATED').length
    };
    return sendSuccess(res, counts);
  } catch (err) {
    next(err);
  }
}

export async function getVendorOrdersAdmin(req, res, next) {
  try {
    const { vendorId } = req.params;
    const { status, search } = req.query;

    const vendor = await Vendor.findById(vendorId)
      .select('kitchenName ownerName phone address serviceCities servicePincodes logoUrl fssaiLicense status');
    if (!vendor) return sendError(res, 'Vendor not found', 404);

    const query = { vendor: vendorId };
    if (status && status !== 'ALL') query.orderStatus = status;
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { 'deliveryAddress.recipientName': { $regex: search, $options: 'i' } },
        { 'deliveryAddress.phone': { $regex: search, $options: 'i' } },
        { 'deliveryAddress.city': { $regex: search, $options: 'i' } }
      ];
    }

    const orders = await Order.find(query)
      .populate('customer', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address serviceCities servicePincodes logoUrl fssaiLicense status user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'deliveryPartner',
        select: 'fullName vehicle rating profilePhotoUrl dutyStatus isOnline documents user',
        populate: { path: 'user', select: 'phone profilePhoto' }
      })
      .sort({ createdAt: -1 });

    const stats = {
      total: orders.length,
      activePrep: orders.filter(o => ['VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP'].includes(o.orderStatus)).length,
      outForDelivery: orders.filter(o => ['PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(o.orderStatus)).length,
      delivered: orders.filter(o => o.orderStatus === 'DELIVERED').length,
      cancelled: orders.filter(o => ['CANCELLED', 'REFUNDED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(o.orderStatus)).length,
      totalRevenuePaise: orders.filter(o => o.paymentStatus === 'PAID').reduce((sum, o) => sum + (o.pricing?.totalPayablePaise || 0), 0),
      vendorNetSharePaise: orders.filter(o => o.paymentStatus === 'PAID').reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0)
    };

    return sendSuccess(res, {
      vendor,
      stats,
      orders
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrderDetailAdmin(req, res, next) {
  try {
    const orderId = req.params.orderId || req.params.id;
    const order = await Order.findById(orderId)
      .populate('customer', 'name phone email profilePhoto')
      .populate({
        path: 'vendor',
        select: 'kitchenName ownerName phone address serviceCities servicePincodes logoUrl fssaiLicense status jainFoodDeclaration user',
        populate: { path: 'user', select: 'phone email' }
      })
      .populate({
        path: 'deliveryPartner',
        select: 'fullName vehicle rating profilePhotoUrl dutyStatus isOnline documents user',
        populate: { path: 'user', select: 'phone profilePhoto' }
      });

    if (!order) return sendError(res, 'Order not found', 404);

    let assignment = null;
    try {
      assignment = await DeliveryAssignment.findOne({ order: order._id })
        .populate('deliveryPartner', 'fullName vehicle rating profilePhotoUrl');
    } catch (e) {}

    let tracking = null;
    try {
      tracking = await DeliveryTracking.findOne({ order: order._id }).sort({ timestamp: -1 });
    } catch (e) {}

    return sendSuccess(res, {
      order,
      assignment,
      tracking
    });
  } catch (err) {
    next(err);
  }
}

export async function reassignDeliveryPartner(req, res, next) {
  try {
    const { orderId } = req.params;
    const { newPartnerId, reason = 'Admin manual reassignment', forceOperationalOverride = false } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found', 404);

    if (['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(order.orderStatus)) {
      return sendError(res, `Cannot reassign partner for an order that is already ${order.orderStatus}`, 400);
    }

    const postPickupStatuses = ['PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'];
    if (postPickupStatuses.includes(order.orderStatus) && !forceOperationalOverride) {
      return sendError(
        res,
        `Unsafe reassignment blocked: Order is already ${order.orderStatus} (post-pickup). Confirm operational review override with a documented reason to reassign.`,
        409
      );
    }

    if (postPickupStatuses.includes(order.orderStatus) && (!reason || reason.trim().length < 8)) {
      return sendError(
        res,
        'Operational review reason (minimum 8 characters) is required when overriding a post-pickup delivery assignment.',
        400
      );
    }

    const prevPartner = order.deliveryPartner || order.deliveryPartnerId;
    order.deliveryPartner = newPartnerId;
    order.deliveryPartnerId = newPartnerId;
    order.statusHistory.push({
      status: order.orderStatus,
      timestamp: new Date(),
      changedBy: `${req.user?.name || 'Super Admin'} (${req.user?.role || 'SUPER_ADMIN'})`,
      note: `Delivery partner reassigned: ${reason}${forceOperationalOverride ? ' [Operational Review Override]' : ''}`
    });
    await order.save();

    if (prevPartner) {
      await DeliveryAssignment.updateMany(
        { order: order._id, deliveryPartner: prevPartner, status: { $in: ['OFFERED', 'ACCEPTED'] } },
        { $set: { status: 'CANCELLED', rejectionReason: `Reassigned by admin: ${reason}` } }
      );
    }

    await DeliveryAssignment.create({
      order: order._id,
      deliveryPartner: newPartnerId,
      city: order.deliveryAddress?.city || '',
      pincode: order.deliveryAddress?.pincode || '',
      status: 'ACCEPTED',
      payoutPaise: order.pricing?.deliveryPartnerPayablePaise || order.pricing?.deliveryFeePaise || 2000,
      deliveryCharge: (order.pricing?.deliveryFeePaise || 0) / 100,
      partnerEarningPaise: order.pricing?.deliveryPartnerPayablePaise || order.pricing?.deliveryFeePaise || 2000,
      partnerEarning: ((order.pricing?.deliveryPartnerPayablePaise || order.pricing?.deliveryFeePaise || 2000) / 100),
      respondedAt: new Date()
    });

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'REASSIGN_DELIVERY_PARTNER',
      entity: 'Order',
      entityId: order._id,
      previousValue: { partner: prevPartner, orderStatus: order.orderStatus },
      newValue: { partner: newPartnerId, reason, forceOperationalOverride },
      ipAddress: req.ip || '',
      notes: reason
    });

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: newPartnerId,
      eventType: 'ADMIN_REASSIGNED_PARTNER',
      title: 'Admin Reassigned Delivery Partner',
      previousStatus: order.orderStatus,
      newStatus: order.orderStatus,
      actorType: 'ADMIN',
      actorId: req.user?._id,
      actorName: req.user?.name || 'Super Admin',
      notes: reason,
      isException: true,
      metadata: { previousPartnerId: prevPartner, newPartnerId, forceOperationalOverride }
    });

    broadcastEvent('DELIVERY_PARTNER_ASSIGNED', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      partnerId: newPartnerId,
      timestamp: new Date()
    });
    broadcastEvent('order_updated', { orderId: order._id, orderNumber: order.orderNumber });

    return sendSuccess(res, order, 'Delivery partner reassigned.');
  } catch (err) {
    next(err);
  }
}

export async function reassignVendorAdmin(req, res, next) {
  try {
    const { orderId } = req.params;
    const { newVendorId, reason = 'Admin operational reassignment' } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found', 404);

    if (['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'].includes(order.orderStatus)) {
      return sendError(res, `Cannot reassign vendor when order is already ${order.orderStatus}. Food is already prepared or dispatched.`, 400);
    }

    const newVendor = await Vendor.findById(newVendorId);
    if (!newVendor) return sendError(res, 'Target vendor kitchen not found', 404);

    if (newVendor.status !== 'APPROVED') {
      return sendError(res, 'Target vendor is not approved yet', 400);
    }

    if (newVendor.servicePincodes && newVendor.servicePincodes.length > 0 && order.deliveryAddress?.pincode) {
      const servesArea =
        newVendor.servicePincodes.includes(order.deliveryAddress.pincode) ||
        (newVendor.serviceCities || []).some(c => c.toLowerCase() === (order.deliveryAddress?.city || '').toLowerCase());
      if (!servesArea) {
        return sendError(res, `Restaurant does not service ${order.deliveryAddress.city} (${order.deliveryAddress.pincode})`, 400);
      }
    }

    const prevVendor = order.vendor;
    order.vendor = newVendorId;
    order.statusHistory.push({
      status: order.orderStatus,
      timestamp: new Date(),
      changedBy: `${req.user?.name || 'Super Admin'} (${req.user?.role || 'SUPER_ADMIN'})`,
      note: `Vendor reassigned to ${newVendor.kitchenName}: ${reason}`
    });
    await order.save();

    await auditService.logAction({
      adminId: req.user?._id,
      adminName: req.user?.name || 'Super Admin',
      role: req.user?.role || 'SUPER_ADMIN',
      action: 'REASSIGN_VENDOR',
      entity: 'Order',
      entityId: order._id,
      previousValue: { vendor: prevVendor },
      newValue: { vendor: newVendorId, kitchenName: newVendor.kitchenName, reason }
    });

    broadcastEvent('VENDOR_REASSIGNED', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      newVendorId,
      kitchenName: newVendor.kitchenName,
      timestamp: new Date()
    });
    broadcastEvent('order_updated', { orderId: order._id, orderNumber: order.orderNumber });

    return sendSuccess(res, order, `Vendor successfully reassigned to ${newVendor.kitchenName}`);
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatusAdmin(req, res, next) {
  try {
    const { orderId } = req.params;
    const { status, reason = 'Super Admin manual status update' } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found', 404);

    const prevStatus = order.orderStatus;
    order.orderStatus = status;
    order.statusHistory.push({
      status,
      timestamp: new Date(),
      changedBy: `${req.user?.name || 'Super Admin'} (${req.user?.role || 'SUPER_ADMIN'})`,
      note: reason
    });
    await order.save();

    await auditService.logAction({
      adminId: req.user?._id,
      adminName: req.user?.name || 'Super Admin',
      role: req.user?.role || 'SUPER_ADMIN',
      action: 'UPDATE_ORDER_STATUS',
      entity: 'Order',
      entityId: order._id,
      previousValue: { status: prevStatus },
      newValue: { status, reason },
      ipAddress: req.ip || '',
      notes: reason
    });

    const meta = mapStatusToEventMeta(status);
    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: order.deliveryPartner || order.deliveryPartnerId || null,
      eventType: meta.eventType,
      title: `Admin Update: ${meta.title}`,
      previousStatus: prevStatus,
      newStatus: status,
      actorType: 'ADMIN',
      actorId: req.user?._id,
      actorName: req.user?.name || 'Super Admin',
      notes: reason,
      isException: Boolean(meta.isException)
    });

    const socketEvent = status === 'PAYMENT_CONFIRMED' ? 'ORDER_CONFIRMED' : 'ORDER_STATUS_UPDATED';
    broadcastEvent(socketEvent, { orderId: order._id, orderNumber: order.orderNumber, status, timestamp: new Date() });
    broadcastEvent('order_updated', { orderId: order._id, orderNumber: order.orderNumber, status });

    return sendSuccess(res, order, `Order status updated to ${status}`);
  } catch (err) {
    next(err);
  }
}

export async function escalateOrderAdmin(req, res, next) {
  try {
    const { orderId } = req.params;
    const { reason = 'High priority grievance escalation' } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 'Order not found', 404);

    const prevStatus = order.orderStatus;
    order.orderStatus = 'ESCALATED';
    order.statusHistory.push({
      status: 'ESCALATED',
      timestamp: new Date(),
      changedBy: `${req.user?.name || 'Super Admin'} (${req.user?.role || 'SUPER_ADMIN'})`,
      note: `Escalated: ${reason}`
    });
    await order.save();

    await auditService.logAction({
      adminId: req.user?._id,
      adminName: req.user?.name || 'Super Admin',
      role: req.user?.role || 'SUPER_ADMIN',
      action: 'ESCALATE_ORDER',
      entity: 'Order',
      entityId: order._id,
      previousValue: { status: prevStatus },
      newValue: { status: 'ESCALATED', reason },
      ipAddress: req.ip || '',
      notes: reason
    });

    await recordDeliveryEvent({
      orderId: order._id,
      deliveryPartnerId: order.deliveryPartner || order.deliveryPartnerId || null,
      eventType: 'ADMIN_INTERVENTION',
      title: 'Admin Escalated Order for Priority Resolution',
      previousStatus: prevStatus,
      newStatus: 'ESCALATED',
      actorType: 'ADMIN',
      actorId: req.user?._id,
      actorName: req.user?.name || 'Super Admin',
      notes: reason,
      isException: true
    });

    broadcastEvent('ORDER_ESCALATED', { orderId: order._id, orderNumber: order.orderNumber, reason, timestamp: new Date() });
    broadcastEvent('order_updated', { orderId: order._id });

    return sendSuccess(res, order, 'Order escalated for priority operations.');
  } catch (err) {
    next(err);
  }
}

export async function getLiveDeliveriesMap(req, res, next) {
  try {
    const activeOrders = await Order.find({
      orderStatus: { $in: ['READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] }
    })
      .populate('vendor', 'kitchenName address')
      .populate('deliveryPartner', 'fullName currentLocation vehicle');

    return sendSuccess(res, activeOrders);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 7. FINANCIAL MANAGEMENT & SETTLEMENTS
// ==========================================
export async function getFinancialSummary(req, res, next) {
  try {
    const ledgers = await Ledger.find().sort({ createdAt: -1 }).limit(100);
    const settlements = await VendorSettlement.find().populate('vendor', 'kitchenName').sort({ createdAt: -1 });
    const refunds = await Refund.find().populate('customer', 'name phone').sort({ createdAt: -1 });
    const deliverySettlements = await DeliverySettlement.find().populate('deliveryPartner', 'fullName phone').sort({ createdAt: -1 });

    const deliveredOrders = await Order.find({ orderStatus: 'DELIVERED' })
      .populate('vendor', 'kitchenName')
      .populate('deliveryPartner', 'fullName phone')
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(50);

    const allPaidOrders = await Order.find({ paymentStatus: 'PAID' });
    let totalDeliveryChargesCollectedPaise = 0;
    let totalDeliveryPartnerEarningsPaise = 0;

    for (const ord of allPaidOrders) {
      totalDeliveryChargesCollectedPaise += ord.pricing?.deliveryFeePaise || ord.deliveryChargeTotalPaise || 0;
      if (ord.orderStatus === 'DELIVERED') {
        totalDeliveryPartnerEarningsPaise += ord.pricing?.deliveryPartnerPayablePaise || ord.deliveryEarningPaise || ord.pricing?.deliveryFeePaise || 0;
      }
    }

    const pendingDeliverySettlements = await DeliveryPartner.aggregate([
      { $group: { _id: null, totalPending: { $sum: '$earningsPaise.pendingSettlement' } } }
    ]);
    const pendingDeliverySettlementsPaise = pendingDeliverySettlements[0]?.totalPending || 0;

    return sendSuccess(res, {
      ledgers,
      settlements,
      refunds,
      deliverySettlements,
      deliverySummary: {
        totalDeliveryChargesCollectedPaise,
        totalDeliveryPartnerEarningsPaise,
        pendingDeliverySettlementsPaise,
        completedSettlementsCount: deliverySettlements.filter(s => s.status === 'SETTLED' || s.status === 'PROCESSED').length,
        recentOrders: deliveredOrders.map(o => ({
          orderNumber: o.orderNumber,
          restaurantName: o.vendor?.kitchenName || 'Kitchen Partner',
          deliveryPartnerName: o.deliveryPartner?.fullName || 'Assigned Partner',
          deliveryCity: o.deliveryAddress?.city || '',
          deliveryPincode: o.deliveryAddress?.pincode || '',
          deliveryCharge: (o.pricing?.deliveryFeePaise || 0) / 100,
          partnerEarnings: (o.pricing?.deliveryPartnerPayablePaise || o.deliveryEarningPaise || 0) / 100,
          settlementStatus: o.deliverySettlementStatus || 'PENDING',
          deliveredAt: o.updatedAt || o.createdAt
        }))
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function approveVendorSettlement(req, res, next) {
  try {
    const { settlementId } = req.params;
    const { utrNumber } = req.body;

    const settlement = await VendorSettlement.findById(settlementId);
    if (!settlement) return sendError(res, 'Settlement not found', 404);

    settlement.status = 'PROCESSED';
    settlement.utrNumber = utrNumber || `UTR${Date.now()}`;
    settlement.approvedBy = req.user._id;
    settlement.settledAt = new Date();
    await settlement.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'APPROVE_VENDOR_SETTLEMENT',
      entity: 'VendorSettlement',
      entityId: settlement._id,
      newValue: { utr: settlement.utrNumber, amount: settlement.netPayablePaise }
    });

    return sendSuccess(res, settlement, 'Vendor settlement approved & marked paid.');
  } catch (err) {
    next(err);
  }
}

export async function getVendorSettlementsDashboard(req, res, next) {
  try {
    const data = await vendorSettlementService.getDashboard(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getVendorSettlementDetail(req, res, next) {
  try {
    const { vendorId } = req.params;
    const data = await vendorSettlementService.getVendorDetails(vendorId);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function processVendorSettlementPayment(req, res, next) {
  try {
    const result = await vendorSettlementService.processPayment({
      ...req.body,
      adminUser: req.user
    });
    return sendSuccess(res, result, 'Vendor settlement payment successfully processed & recorded in ledger.', 201);
  } catch (err) {
    return sendError(res, err.message, 400);
  }
}

// ==========================================
// 8. SYSTEM SETTINGS & AUDIT LOGS
// ==========================================
export async function getSystemSettings(req, res, next) {
  try {
    let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    if (!settings) {
      settings = await SystemSetting.create({ key: 'GLOBAL_SETTINGS' });
    }
    return sendSuccess(res, settings);
  } catch (err) {
    next(err);
  }
}

export async function updateSystemSettings(req, res, next) {
  try {
    let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    if (!settings) settings = new SystemSetting({ key: 'GLOBAL_SETTINGS' });

    const prev = settings.toObject();
    if (req.body.general) settings.general = { ...settings.general, ...req.body.general };
    if (req.body.financial) settings.financial = { ...settings.financial, ...req.body.financial };
    if (req.body.bookingRules) settings.bookingRules = { ...settings.bookingRules, ...req.body.bookingRules };

    await settings.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'UPDATE_SYSTEM_SETTINGS',
      entity: 'SystemSetting',
      entityId: settings._id,
      previousValue: prev,
      newValue: settings.toObject()
    });

    return sendSuccess(res, settings, 'System settings updated.');
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    return sendSuccess(res, logs);
  } catch (err) {
    next(err);
  }
}

// Support Tickets
export async function getSupportTickets(req, res, next) {
  try {
    const tickets = await SupportTicket.find()
      .populate('raisedBy', 'name phone email role profilePhoto')
      .populate('order', 'orderNumber deliveryAddress orderStatus')
      .sort({ createdAt: -1 });
    return sendSuccess(res, tickets);
  } catch (err) {
    next(err);
  }
}

export async function resolveSupportTicket(req, res, next) {
  try {
    const { ticketId } = req.params;
    const { resolutionText, status = 'RESOLVED' } = req.body;

    const ticket = await SupportTicket.findById(ticketId);
    if (!ticket) return sendError(res, 'Ticket not found', 404);

    ticket.status = status;
    ticket.resolution = {
      resolutionText,
      resolvedAt: new Date(),
      resolvedBy: req.user._id
    };
    await ticket.save();

    return sendSuccess(res, ticket, 'Ticket updated.');
  } catch (err) {
    next(err);
  }
}

// CMS & Banners
export async function getCmsPages(req, res, next) {
  try {
    const pages = await CmsPage.find();
    return sendSuccess(res, pages);
  } catch (err) {
    next(err);
  }
}

export async function updateCmsPage(req, res, next) {
  try {
    const { slug } = req.params;
    const { title, content, seoTitle, metaDescription } = req.body;

    let page = await CmsPage.findOne({ slug });
    if (!page) {
      page = new CmsPage({ slug, title, content });
    } else {
      if (title) page.title = title;
      if (content) page.content = content;
    }
    if (seoTitle) page.seoTitle = seoTitle;
    if (metaDescription) page.metaDescription = metaDescription;
    page.lastUpdatedBy = req.user._id;
    await page.save();

    return sendSuccess(res, page, 'CMS page updated.');
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 9. REPORTS & ANALYTICS
// ==========================================
export async function getAdminReports(req, res, next) {
  try {
    const {
      range = '30days',
      tab = 'overview',
      startDate,
      endDate,
      city,
      pincode,
      vendorId,
      deliveryPartnerId,
      category,
      orderStatus,
      paymentStatus
    } = req.query;

    const masterReports = await getEnterpriseReportsMaster({
      range,
      customStart: startDate,
      customEnd: endDate,
      tab,
      city,
      pincode,
      vendorId,
      deliveryPartnerId,
      category,
      orderStatus,
      paymentStatus
    });

    let days = 30;
    if (range === '7days' || range === 'last7days') days = 7;
    if (range === '90days' || range === 'last90days') days = 90;
    if (range === '1year' || range === 'thisYear') days = 365;

    const filterStartDate = masterReports.dateRange?.startDate || new Date(Date.now() - days * 86400000);

    const [legacyOrders, settlements] = await Promise.all([
      Order.find({ createdAt: { $gte: filterStartDate } })
        .populate('vendor', 'kitchenName')
        .populate('customer', 'name phone')
        .sort({ createdAt: -1 })
        .lean(),
      VendorSettlement.find({ createdAt: { $gte: filterStartDate } })
        .populate('vendor', 'kitchenName')
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const areaAggregation = {};
    const dailySalesMap = {};
    const categoryCountMap = {};

    for (const o of legacyOrders) {
      const subtotal = o.pricing?.foodSubtotalPaise || 0;
      const comm = o.pricing?.platformCommissionPaise || 0;

      // City/Locality aggregation
      const areaKey = o.deliveryAddress?.city || 'UNKNOWN';
      if (!areaAggregation[areaKey]) {
        areaAggregation[areaKey] = { city: areaKey, orders: 0, salesPaise: 0 };
      }
      areaAggregation[areaKey].orders++;
      areaAggregation[areaKey].salesPaise += subtotal;

      // Daily trend
      const dayKey = o.createdAt.toISOString().slice(0, 10);
      if (!dailySalesMap[dayKey]) {
        dailySalesMap[dayKey] = { date: dayKey, orders: 0, grossSales: 0, commission: 0 };
      }
      dailySalesMap[dayKey].orders++;
      dailySalesMap[dayKey].grossSales += subtotal / 100;
      dailySalesMap[dayKey].commission += comm / 100;

      // Category / Item aggregation
      for (const item of o.items || []) {
        const name = item.name || 'Signature Dish';
        categoryCountMap[name] = (categoryCountMap[name] || 0) + (item.quantity || 1);
      }
    }

    const areaReports = Object.values(areaAggregation).sort((a, b) => b.orders - a.orders);
    const dailyReports = Object.values(dailySalesMap).sort((a, b) => a.date.localeCompare(b.date));
    const topDishes = Object.entries(categoryCountMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return sendSuccess(res, {
      ...masterReports,
      summary: masterReports.summary,
      kpis: masterReports.kpis,
      tabData: masterReports.tabData,
      dailyReports,
      areaReports,
      topDishes,
      settlements
    });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 10. MARKETING & PROMOTIONS (COUPONS & BANNERS)
// ==========================================
export async function getMarketingData(req, res, next) {
  try {
    const [banners, coupons] = await Promise.all([
      Banner.find().sort({ sortOrder: 1, createdAt: -1 }),
      Coupon.find().sort({ createdAt: -1 })
    ]);
    return sendSuccess(res, { banners, coupons });
  } catch (err) {
    next(err);
  }
}

export async function createMarketingBanner(req, res, next) {
  try {
    const { title, subtitle, imageUrl, targetUrl, targetAudience, sortOrder, isActive } = req.body;
    if (!title || !imageUrl) return sendError(res, 'Title and image are required.', 400);

    const banner = await Banner.create({
      title,
      subtitle: subtitle || '',
      imageUrl,
      targetUrl: targetUrl || '/explore',
      targetAudience: targetAudience || 'ALL',
      sortOrder: sortOrder || 0,
      isActive: isActive !== undefined ? isActive : true
    });

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'CREATE_MARKETING_BANNER',
      entity: 'Banner',
      entityId: banner._id,
      newValue: banner
    });

    broadcastEvent('offer_updated', { action: 'BANNER_CREATED', bannerId: banner._id });
    return sendSuccess(res, banner, 'Promotional banner created.', 201);
  } catch (err) {
    next(err);
  }
}

export async function deleteMarketingBanner(req, res, next) {
  try {
    await Banner.findByIdAndDelete(req.params.id);
    broadcastEvent('offer_updated', { action: 'BANNER_DELETED', bannerId: req.params.id });
    return sendSuccess(res, null, 'Banner removed.');
  } catch (err) {
    next(err);
  }
}

export async function createCoupon(req, res, next) {
  try {
    const { code, discountType = 'PERCENTAGE', discountValue, maxDiscountRupees, minOrderRupees, validUntil } = req.body;
    if (!code || !discountValue) return sendError(res, 'Coupon code and discount value required.', 400);

    const coupon = await Coupon.create({
      code: code.toUpperCase().trim(),
      discountType,
      discountValue: Number(discountValue),
      maxDiscountPaise: maxDiscountRupees ? Math.round(maxDiscountRupees * 100) : undefined,
      minOrderPaise: minOrderRupees ? Math.round(minOrderRupees * 100) : 0,
      validFrom: new Date(),
      validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    broadcastEvent('offer_updated', { action: 'COUPON_CREATED', couponId: coupon._id, code: coupon.code });
    return sendSuccess(res, coupon, 'Coupon created.', 201);
  } catch (err) {
    next(err);
  }
}

export async function toggleCoupon(req, res, next) {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return sendError(res, 'Coupon not found.', 404);
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    broadcastEvent('offer_updated', { action: 'COUPON_TOGGLED', couponId: coupon._id, isActive: coupon.isActive });
    return sendSuccess(res, coupon, `Coupon ${coupon.isActive ? 'activated' : 'paused'}.`);
  } catch (err) {
    next(err);
  }
}

export async function deleteCoupon(req, res, next) {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    broadcastEvent('offer_updated', { action: 'COUPON_DELETED', couponId: req.params.id });
    return sendSuccess(res, null, 'Coupon deleted.');
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 11. FOOD ITEM APPROVAL & AUDIT
// ==========================================
export async function updateFoodItemStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { approvalStatus, rejectionReason } = req.body;

    const item = await FoodItem.findById(id);
    if (!item) return sendError(res, 'Food item not found', 404);

    const prev = item.approvalStatus;
    item.approvalStatus = approvalStatus;
    if (rejectionReason) item.rejectionReason = rejectionReason;
    await item.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: `FOOD_APPROVAL_${approvalStatus}`,
      entity: 'FoodItem',
      entityId: item._id,
      previousValue: { status: prev },
      newValue: { status: approvalStatus, rejectionReason }
    });

    broadcastEvent('food_updated', { action: 'MODERATED', foodId: item._id, vendorId: item.vendor, approvalStatus });
    return sendSuccess(res, item, `Food item listing marked ${approvalStatus}.`);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 12. ORDER CANCEL & REFUND
// ==========================================
export async function adminCancelAndRefundOrder(req, res, next) {
  try {
    const { id } = req.params;
    const { reason = 'Super Admin manual intervention', refundPercent = 100 } = req.body;

    const order = await Order.findById(id);
    if (!order) return sendError(res, 'Order not found', 404);

    const refundAmountPaise = Math.round((order.pricing?.totalPayablePaise || 0) * (refundPercent / 100));

    // Transition status to CANCELLED
    await orderEngine.transitionStatus(order._id, 'CANCELLED', req.user.role, reason);

    // Create Refund record
    const refund = await Refund.create({
      refundId: `RFD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
      order: order._id,
      orderNumber: order.orderNumber,
      customer: order.customer,
      refundType: refundPercent >= 100 ? 'FULL' : 'PARTIAL',
      amountPaise: refundAmountPaise,
      reason,
      status: 'PROCESSED',
      eligibilityChecked: true,
      eligibilityNote: 'Admin initiated full/partial refund',
      refundReference: `ADM-RFD-${Date.now()}`,
      processedBy: req.user._id,
      processedAt: new Date(),
      auditLog: [{
        action: 'REFUND_PROCESSED',
        actorName: req.user.name || 'Super Admin',
        actorId: req.user._id,
        timestamp: new Date(),
        note: `Processed ₹${(refundAmountPaise / 100).toFixed(2)} (${refundPercent}%) refund: ${reason}`
      }]
    });

    order.refund = {
      amountPaise: refundAmountPaise,
      reason,
      processedAt: new Date()
    };
    order.orderStatus = 'REFUNDED';
    await order.save();

    // Post balanced double-entry Ledger entries
    await commissionEngine.recordRefundLedgers(order, refund, req.user);

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'ADMIN_CANCEL_AND_REFUND',
      entity: 'Order',
      entityId: order._id,
      newValue: { refundId: refund.refundId, amountPaise: refundAmountPaise, reason }
    });

    return sendSuccess(res, { order, refund }, 'Order cancelled and refund processed.');
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 13. COMMISSION CONFIGURATION
// ==========================================
// ==========================================
// 13. DYNAMIC COMMISSION CONFIGURATION & VENDOR OVERRIDES
// ==========================================
export async function getCommissionConfig(req, res, next) {
  try {
    let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    if (!settings) {
      settings = new SystemSetting({
        key: 'GLOBAL_SETTINGS',
        financial: {
          defaultCommissionPercent: 20,
          vendorSharePercent: 80,
          platformFeePaise: 0,
          deliveryFeePaise: 5000,
          defaultDeliveryFeePaise: 5000,
          status: 'ACTIVE',
          calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL',
          changeReason: 'Initial system default',
          history: []
        }
      });
      await settings.save();
    }

    const currentRate = typeof settings.financial?.defaultCommissionPercent === 'number'
      ? settings.financial.defaultCommissionPercent
      : 20;
    const currentVendorShare = typeof settings.financial?.vendorSharePercent === 'number'
      ? settings.financial.vendorSharePercent
      : (100 - currentRate);

    // Ensure history exists and aligns with the active configuration
    if (!settings.financial.history || settings.financial.history.length === 0) {
      settings.financial.history = [{
        platformCommissionPercent: currentRate,
        vendorSharePercent: currentVendorShare,
        previousCommissionPercent: 20,
        previousVendorSharePercent: 80,
        platformFeePaise: settings.financial?.platformFeePaise ?? 0,
        deliveryFeePaise: settings.financial?.defaultDeliveryFeePaise ?? 5000,
        effectiveDate: settings.financial?.effectiveDate || new Date(),
        calculationBasis: settings.financial?.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL',
        status: settings.financial?.status || 'ACTIVE',
        changeReason: settings.financial?.changeReason || 'Initial system default',
        scope: 'GLOBAL',
        adminName: 'Super Admin',
        createdAt: settings.financial?.effectiveDate || new Date()
      }];
      await settings.save();
    } else {
      // Data integrity verification:
      // Ensure the latest active record in history reflects the current active rate,
      // and all older records are marked SUPERSEDED.
      let needsSave = false;
      const topEntry = settings.financial.history[0];

      if (topEntry.platformCommissionPercent !== currentRate || topEntry.status !== 'ACTIVE') {
        // Mark all existing entries as SUPERSEDED
        settings.financial.history.forEach(h => {
          if (h.status === 'ACTIVE') {
            h.status = 'SUPERSEDED';
            needsSave = true;
          }
        });

        // Insert new active audit entry for the active rate
        settings.financial.history.unshift({
          platformCommissionPercent: currentRate,
          vendorSharePercent: currentVendorShare,
          previousCommissionPercent: topEntry.platformCommissionPercent ?? 20,
          previousVendorSharePercent: topEntry.vendorSharePercent ?? 80,
          platformFeePaise: settings.financial?.platformFeePaise ?? 0,
          deliveryFeePaise: settings.financial?.defaultDeliveryFeePaise ?? 5000,
          effectiveDate: settings.financial?.effectiveDate || new Date(),
          calculationBasis: settings.financial?.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL',
          status: settings.financial?.status || 'ACTIVE',
          changeReason: settings.financial?.changeReason || `Active platform commission rate: ${currentRate}%`,
          scope: 'GLOBAL',
          adminName: 'Super Admin',
          createdAt: settings.financial?.effectiveDate || new Date()
        });
        needsSave = true;
      } else {
        // Ensure no other duplicate entries are marked ACTIVE
        for (let i = 1; i < settings.financial.history.length; i++) {
          if (settings.financial.history[i].status === 'ACTIVE') {
            settings.financial.history[i].status = 'SUPERSEDED';
            needsSave = true;
          }
        }
      }

      if (needsSave) {
        await settings.save();
      }
    }

    // Fetch vendors with active custom commission overrides
    const vendorsWithCustom = await Vendor.find({
      $or: [
        { 'customCommission.enabled': true },
        { commissionRatePercent: { $exists: true, $ne: 20 } }
      ]
    }).select('kitchenName ownerName customCommission commissionRatePercent status address');

    // Fetch all approved vendors for dropdown selection
    const allApprovedVendors = await Vendor.find({ status: 'APPROVED' })
      .select('kitchenName ownerName status address commissionRatePercent customCommission')
      .sort({ kitchenName: 1 });

    const vendorOverrides = vendorsWithCustom.map(v => ({
      vendorId: v._id,
      kitchenName: v.kitchenName,
      ownerName: v.ownerName,
      city: v.address?.city || 'Delhi',
      ratePercent: v.customCommission?.enabled ? v.customCommission.ratePercent : (v.commissionRatePercent || 20),
      vendorSharePercent: 100 - (v.customCommission?.enabled ? v.customCommission.ratePercent : (v.commissionRatePercent || 20)),
      effectiveFrom: v.customCommission?.effectiveFrom,
      effectiveUntil: v.customCommission?.effectiveUntil,
      reason: v.customCommission?.reason || 'Negotiated kitchen contract',
      enabled: v.customCommission?.enabled !== false
    }));

    return sendSuccess(res, {
      global: {
        platformCommissionPercent: currentRate,
        vendorSharePercent: currentVendorShare,
        platformFeeRupees: (settings.financial?.platformFeePaise ?? 0) / 100,
        deliveryFeeRupees: (settings.financial?.defaultDeliveryFeePaise ?? settings.financial?.deliveryFeePaise ?? 5000) / 100,
        effectiveDate: settings.financial?.effectiveDate || settings.updatedAt,
        calculationBasis: settings.financial?.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL',
        status: settings.financial?.status || 'ACTIVE',
        changeReason: settings.financial?.changeReason || 'System revenue split',
        history: settings.financial?.history || []
      },
      vendorOverrides,
      allVendors: allApprovedVendors.map(v => ({
        _id: v._id,
        kitchenName: v.kitchenName,
        ownerName: v.ownerName,
        city: v.address?.city || ''
      }))
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCommissionConfig(req, res, next) {
  try {
    const {
      platformCommissionPercent,
      platformFeeRupees,
      deliveryFeeRupees,
      effectiveDate,
      calculationBasis = 'ELIGIBLE_FOOD_SUBTOTAL',
      status = 'ACTIVE',
      changeReason
    } = req.body;

    if (platformCommissionPercent === undefined || platformCommissionPercent === null || platformCommissionPercent === '') {
      return sendError(res, 'Commission rate is required.', 400);
    }

    const commPct = Number(platformCommissionPercent);
    if (isNaN(commPct) || commPct < 0 || commPct > 100) {
      return sendError(res, 'Commission rate must be a valid percentage between 0% and 100%.', 400);
    }

    let settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    if (!settings) settings = new SystemSetting({ key: 'GLOBAL_SETTINGS' });

    const previousComm = typeof settings.financial?.defaultCommissionPercent === 'number'
      ? settings.financial.defaultCommissionPercent
      : 20;
    const previousVendorShare = typeof settings.financial?.vendorSharePercent === 'number'
      ? settings.financial.vendorSharePercent
      : (100 - previousComm);

    const vendorSharePct = 100 - commPct;
    const effectiveDateObj = effectiveDate ? new Date(effectiveDate) : new Date();
    const finalChangeReason = (changeReason && changeReason.trim())
      ? changeReason.trim()
      : `Super Admin commission adjustment to ${commPct}% (Vendor share: ${vendorSharePct}%)`;

    const effectivePlatformFeePaise = platformFeeRupees !== undefined && platformFeeRupees !== null && platformFeeRupees !== ''
      ? Math.round(Number(platformFeeRupees) * 100)
      : (settings.financial?.platformFeePaise ?? 0);

    const effectiveDeliveryFeePaise = deliveryFeeRupees !== undefined && deliveryFeeRupees !== null && deliveryFeeRupees !== ''
      ? Math.round(Number(deliveryFeeRupees) * 100)
      : (settings.financial?.defaultDeliveryFeePaise ?? settings.financial?.deliveryFeePaise ?? 5000);

    // 1. Supersede all existing active records in history
    if (!settings.financial.history) settings.financial.history = [];
    settings.financial.history.forEach(h => {
      if (h.status === 'ACTIVE') {
        h.status = 'SUPERSEDED';
      }
    });

    // 2. Insert new ACTIVE audit history record containing the new configuration
    const newAuditRecord = {
      platformCommissionPercent: commPct,
      vendorSharePercent: vendorSharePct,
      previousCommissionPercent: previousComm,
      previousVendorSharePercent: previousVendorShare,
      platformFeePaise: effectivePlatformFeePaise,
      deliveryFeePaise: effectiveDeliveryFeePaise,
      effectiveDate: effectiveDateObj,
      calculationBasis,
      status: status || 'ACTIVE',
      changeReason: finalChangeReason,
      scope: 'GLOBAL',
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      createdAt: new Date()
    };

    settings.financial.history.unshift(newAuditRecord);

    // Keep max 50 historical entries
    if (settings.financial.history.length > 50) {
      settings.financial.history = settings.financial.history.slice(0, 50);
    }

    // 3. Apply new configuration to settings.financial
    settings.financial.defaultCommissionPercent = commPct;
    settings.financial.vendorSharePercent = vendorSharePct;
    settings.financial.platformFeePaise = effectivePlatformFeePaise;
    settings.financial.defaultDeliveryFeePaise = effectiveDeliveryFeePaise;
    settings.financial.deliveryFeePaise = effectiveDeliveryFeePaise;
    settings.financial.effectiveDate = effectiveDateObj;
    settings.financial.calculationBasis = calculationBasis;
    settings.financial.status = status || 'ACTIVE';
    settings.financial.changeReason = finalChangeReason;
    settings.financial.updatedBy = req.user._id;

    await settings.save();

    // 4. Audit log
    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name || 'Super Admin',
      role: req.user.role,
      action: 'UPDATE_COMMISSION_CONFIG',
      entity: 'SystemSetting',
      entityId: settings._id,
      previousValue: {
        platformCommissionPercent: previousComm,
        vendorSharePercent: previousVendorShare
      },
      newValue: {
        platformCommissionPercent: commPct,
        vendorSharePercent: vendorSharePct,
        platformFeeRupees,
        deliveryFeeRupees,
        effectiveDate: effectiveDateObj,
        changeReason: finalChangeReason
      }
    });

    // 5. Real-time Multi-Device Socket Broadcast
    broadcastEvent('commission_updated', {
      type: 'GLOBAL_UPDATE',
      platformCommissionPercent: commPct,
      vendorSharePercent: vendorSharePct,
      platformFeeRupees,
      deliveryFeeRupees,
      effectiveDate: effectiveDateObj,
      calculationBasis,
      status: status || 'ACTIVE',
      changeReason: finalChangeReason,
      updatedBy: req.user.name || 'Super Admin',
      timestamp: new Date()
    });
    broadcastEvent('dashboard_stats_updated', { trigger: 'commission_updated', timestamp: new Date() });

    // 6. In-App Notification to all approved vendors
    try {
      const activeVendors = await Vendor.find({ status: 'APPROVED' }).select('user kitchenName');
      const notifications = activeVendors.map(v => ({
        recipient: v.user,
        type: 'WARNING',
        title: 'Platform Commission Rule Update',
        message: `Global platform commission has been updated to ${commPct}% (Vendor share: ${vendorSharePct}%). Effective from ${effectiveDateObj.toLocaleDateString()}. Reason: ${finalChangeReason}`
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    } catch (notifErr) {
      console.warn('Vendor notification dispatch warning:', notifErr.message);
    }

    return sendSuccess(res, {
      global: {
        platformCommissionPercent: commPct,
        vendorSharePercent: vendorSharePct,
        platformFeeRupees,
        deliveryFeeRupees,
        effectiveDate: settings.financial.effectiveDate,
        calculationBasis,
        status: settings.financial.status,
        changeReason: finalChangeReason,
        history: settings.financial.history
      }
    }, 'Commission parameters updated & real-time broadcast dispatched.');
  } catch (err) {
    next(err);
  }
}

export async function setVendorCommissionOverride(req, res, next) {
  try {
    const { vendorId, ratePercent, effectiveFrom, effectiveUntil, reason } = req.body;
    if (!vendorId) return sendError(res, 'Target vendor is required.', 400);

    const pct = Number(ratePercent);
    if (isNaN(pct) || pct < 0 || pct > 100) {
      return sendError(res, 'Vendor commission rate must be between 0% and 100%.', 400);
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return sendError(res, 'Vendor not found.', 404);

    const prevRate = vendor.customCommission?.ratePercent ?? vendor.commissionRatePercent ?? 20;

    vendor.customCommission = {
      enabled: true,
      ratePercent: pct,
      effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
      effectiveUntil: effectiveUntil ? new Date(effectiveUntil) : null,
      reason: reason || 'Vendor-specific negotiated contract',
      updatedBy: req.user._id,
      updatedAt: new Date()
    };
    vendor.commissionRatePercent = pct;

    await vendor.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'SET_VENDOR_COMMISSION_OVERRIDE',
      entity: 'Vendor',
      entityId: vendor._id,
      newValue: vendor.customCommission
    });

    // Real-time broadcast for vendor
    broadcastEvent('commission_updated', {
      type: 'VENDOR_OVERRIDE',
      vendorId: vendor._id.toString(),
      kitchenName: vendor.kitchenName,
      ratePercent: pct,
      vendorSharePercent: 100 - pct,
      effectiveFrom: vendor.customCommission.effectiveFrom,
      effectiveUntil: vendor.customCommission.effectiveUntil,
      reason: vendor.customCommission.reason,
      timestamp: new Date()
    });

    // Direct vendor in-app notification
    try {
      await Notification.create({
        recipient: vendor.user,
        type: 'WARNING',
        title: 'Custom Kitchen Commission Configured',
        message: `Your kitchen commission rate has been customized to ${pct}% (Your net share: ${100 - pct}%). Previous rate: ${prevRate}%. Reason: ${reason || 'Negotiated contract'}`
      });
    } catch (nErr) {
      console.warn('Vendor override notif warning:', nErr.message);
    }

    return sendSuccess(res, vendor.customCommission, `Custom commission rate of ${pct}% configured for ${vendor.kitchenName}.`);
  } catch (err) {
    next(err);
  }
}

export async function removeVendorCommissionOverride(req, res, next) {
  try {
    const { vendorId } = req.params;
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return sendError(res, 'Vendor not found.', 404);

    const settings = await SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' });
    const globalRate = settings?.financial?.defaultCommissionPercent ?? 20;

    vendor.customCommission = {
      enabled: false,
      ratePercent: globalRate,
      reason: 'Override removed; restored to platform global baseline'
    };
    vendor.commissionRatePercent = globalRate;
    await vendor.save();

    broadcastEvent('commission_updated', {
      type: 'VENDOR_OVERRIDE_REMOVED',
      vendorId: vendor._id.toString(),
      ratePercent: globalRate,
      timestamp: new Date()
    });

    return sendSuccess(res, null, `Custom commission override removed for ${vendor.kitchenName}. Restored to global ${globalRate}%.`);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 14. ENTERPRISE TEAM & ROLE MANAGEMENT
// ==========================================
export async function getAdminTeam(req, res, next) {
  try {
    const adminRoles = [
      'SUPER_ADMIN',
      'OPERATIONS_MANAGER',
      'VENDOR_MANAGER',
      'DELIVERY_MANAGER',
      'CUSTOMER_SUPPORT',
      'FINANCE_MANAGER',
      'MARKETING_MANAGER'
    ];
    const team = await User.find({ role: { $in: adminRoles } }).select('name email phone role isActive lastLoginAt createdAt');
    return sendSuccess(res, team);
  } catch (err) {
    next(err);
  }
}

export async function updateAdminUserRole(req, res, next) {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const validRoles = [
      'SUPER_ADMIN',
      'OPERATIONS_MANAGER',
      'VENDOR_MANAGER',
      'DELIVERY_MANAGER',
      'CUSTOMER_SUPPORT',
      'FINANCE_MANAGER',
      'MARKETING_MANAGER'
    ];

    if (!validRoles.includes(role)) {
      return sendError(res, 'Invalid enterprise admin role specified.', 400);
    }

    const user = await User.findById(userId);
    if (!user) return sendError(res, 'Team member not found', 404);

    const prevRole = user.role;
    user.role = role;
    await user.save();

    await auditService.logAction({
      adminId: req.user._id,
      adminName: req.user.name,
      role: req.user.role,
      action: 'UPDATE_ADMIN_ROLE',
      entity: 'User',
      entityId: user._id,
      previousValue: { role: prevRole },
      newValue: { role }
    });

    return sendSuccess(res, user, `Team member assigned to role: ${role}`);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// DELIVERY HISTORY, INSPECTION & FINANCIAL WORKSTATION
// ==========================================
export async function getEnrichedDeliveryPartnersDirectoryAdmin(req, res, next) {
  try {
    const data = await getEnrichedDeliveryPartnersDirectory(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getDeliveryPartnerProfileAdmin(req, res, next) {
  try {
    const { partnerId } = req.params;
    const data = await getDeliveryPartnerFullProfile({
      partnerId,
      ...req.query,
      revealSensitive: req.query.revealSensitive === 'true',
      adminUser: req.user,
      ipAddress: req.ip || '',
      purpose: req.query.purpose || 'Admin partner profile inspection'
    });
    return sendSuccess(res, data);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function inspectDeliveryAdmin(req, res, next) {
  try {
    const { orderId } = req.params;
    const data = await getDeliveryFullInspection({
      orderId,
      revealSensitive: req.query.revealSensitive === 'true',
      adminUser: req.user,
      ipAddress: req.ip || '',
      purpose: req.query.purpose || 'Admin delivery inspection'
    });
    return sendSuccess(res, data);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function revealDeliverySensitiveAdmin(req, res, next) {
  try {
    const { orderId } = req.params;
    const { purpose = 'Authorized operational audit verification' } = req.body || {};
    const data = await getDeliveryFullInspection({
      orderId,
      revealSensitive: true,
      adminUser: req.user,
      ipAddress: req.ip || '',
      purpose
    });
    return sendSuccess(res, data, 'Sensitive customer & delivery details revealed and audit-logged.');
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function reportDeliveryIssueController(req, res, next) {
  try {
    const { orderId } = req.params;
    const { issueType, subject, notes, priority } = req.body || {};
    const result = await reportDeliveryIssueAdmin({
      orderId,
      issueType,
      subject,
      notes,
      priority,
      adminUser: req.user,
      ipAddress: req.ip || ''
    });
    return sendSuccess(res, result, 'Delivery operational issue logged and support ticket created.', 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function getDeliverySettlementDashboardController(req, res, next) {
  try {
    const data = await getDeliverySettlementDashboardAdmin(req.query);
    return sendSuccess(res, data);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function getPartnerFinancialProfileController(req, res, next) {
  try {
    const { partnerId } = req.params;
    const data = await computePartnerAuthoritativeLedger(partnerId, req.query);
    return sendSuccess(res, data);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function uploadDeliveryProofController(req, res, next) {
  try {
    const file = req.files?.proof?.[0] || req.files?.file?.[0] || req.files?.receipt?.[0] || req.file;
    const result = await uploadDeliveryPaymentProofFile(file);
    return sendSuccess(res, result, 'Payment evidence uploaded securely to cloud storage.', 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function createDeliverySettlementController(req, res, next) {
  try {
    const result = await createDeliverySettlement({
      ...req.body,
      adminUser: req.user,
      ipAddress: req.ip || ''
    });
    return sendSuccess(
      res,
      result,
      `Settlement ${result.settlement.settlementId} recorded and synced in real time.`,
      201
    );
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function reverseDeliverySettlementController(req, res, next) {
  try {
    const { settlementId } = req.params;
    const { action = 'REVERSE', reason = '' } = req.body || {};
    const result = await updateOrReverseDeliverySettlement({
      settlementId,
      action,
      reason,
      adminUser: req.user,
      ipAddress: req.ip || ''
    });
    return sendSuccess(res, result, `Settlement updated to ${result.settlement.status} with permanent audit log.`);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function getDeliverySettlementReceiptAdminController(req, res, next) {
  try {
    const receipt = await getSettlementReceiptData(req.params.settlementId, req.user);
    return sendSuccess(res, receipt);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}


