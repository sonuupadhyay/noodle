import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { FoodItem } from '../models/FoodItem.js';
import { FoodCategory } from '../models/FoodCategory.js';
import { Order } from '../models/Order.js';
import { VendorSettlement } from '../models/VendorSettlement.js';
import { Review } from '../models/Review.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { VendorDocument } from '../models/VendorDocument.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { DeliveryAssignment } from '../models/DeliveryAssignment.js';
import { orderEngine } from '../services/orderEngine.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent, notifyOrderChange } from '../utils/socket.js';
import { uploadBase64ToCloudinary } from '../services/uploadService.js';
import { calculateDateRange } from '../services/adminAnalyticsService.js';
import { commissionEngine } from '../services/commissionEngine.js';
import { platformFeeService } from '../services/platformFeeService.js';
import { PlatformFeeTransaction } from '../models/PlatformFeeTransaction.js';
import { SystemSetting } from '../models/SystemSetting.js';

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

export async function getVendorProfile(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id }).populate('user', 'name phone email');
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);
    return sendSuccess(res, vendor);
  } catch (err) {
    next(err);
  }
}

export async function updateVendorProfile(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);

    const {
      kitchenName,
      ownerName,
      description,
      logoUrl,
      bannerUrl,
      cuisines,
      address,
      serviceCities,
      serviceLocalities,
      servicePincodes,
      deliveryRadiusKm,
      estimatedDeliveryMinutes,
      deliveryFeePaise,
      freeDeliveryAbovePaise,
      minOrderPaise,
      offers,
      jainClassification,
      operatingHours,
      cookingCapacity,
      bankDetails
    } = req.body;
    if (kitchenName) vendor.kitchenName = kitchenName;
    if (ownerName) vendor.ownerName = ownerName;
    if (description !== undefined) vendor.description = description;
    if (logoUrl !== undefined) vendor.logoUrl = await resolveImageUri(logoUrl, 'noodle/vendors/logos');
    if (bannerUrl !== undefined) vendor.bannerUrl = await resolveImageUri(bannerUrl, 'noodle/vendors/banners');
    if (cuisines !== undefined) {
      vendor.cuisines = Array.isArray(cuisines)
        ? cuisines.map(c => String(c).trim()).filter(Boolean)
        : String(cuisines).split(',').map(c => c.trim()).filter(Boolean);
    }
    if (address) vendor.address = { ...(vendor.address || {}), ...address };
    if (serviceCities !== undefined) {
      vendor.serviceCities = (Array.isArray(serviceCities) ? serviceCities : String(serviceCities).split(','))
        .map(s => String(s).trim()).filter(Boolean);
    }
    if (serviceLocalities !== undefined) {
      vendor.serviceLocalities = (Array.isArray(serviceLocalities) ? serviceLocalities : String(serviceLocalities).split(','))
        .map(s => String(s).trim()).filter(Boolean);
    }
    if (servicePincodes !== undefined) {
      vendor.servicePincodes = (Array.isArray(servicePincodes) ? servicePincodes : String(servicePincodes).split(','))
        .map(s => String(s).trim()).filter(Boolean);
    }
    if (deliveryRadiusKm !== undefined) vendor.deliveryRadiusKm = Number(deliveryRadiusKm) || 10;
    if (estimatedDeliveryMinutes !== undefined) vendor.estimatedDeliveryMinutes = Number(estimatedDeliveryMinutes) || 35;
    if (deliveryFeePaise !== undefined) vendor.deliveryFeePaise = Math.max(0, Number(deliveryFeePaise) || 0);
    if (freeDeliveryAbovePaise !== undefined) vendor.freeDeliveryAbovePaise = Math.max(0, Number(freeDeliveryAbovePaise) || 0);
    if (minOrderPaise !== undefined) vendor.minOrderPaise = Math.max(0, Number(minOrderPaise) || 0);
    if (offers !== undefined && Array.isArray(offers)) vendor.offers = offers;
    if (jainClassification) vendor.jainClassification = jainClassification;
    if (operatingHours) vendor.operatingHours = { ...(vendor.operatingHours || {}), ...operatingHours };
    if (cookingCapacity) vendor.cookingCapacity = { ...(vendor.cookingCapacity || {}), ...cookingCapacity };
    if (bankDetails) {
      vendor.bankDetails = {
        ...(vendor.bankDetails || {}),
        accountHolder: bankDetails.accountHolder !== undefined ? bankDetails.accountHolder : vendor.bankDetails?.accountHolder,
        bankName: bankDetails.bankName !== undefined ? bankDetails.bankName : vendor.bankDetails?.bankName,
        accountNumber: bankDetails.accountNumber !== undefined ? bankDetails.accountNumber : vendor.bankDetails?.accountNumber,
        ifsc: bankDetails.ifsc !== undefined ? String(bankDetails.ifsc).toUpperCase().trim() : vendor.bankDetails?.ifsc
      };
    }

    await vendor.save();
    try {
      const populatedVendor = await Vendor.findById(vendor._id).populate('user', 'name phone email profilePhoto').lean();
      broadcastEvent('vendor_status_updated', {
        vendorId: vendor._id,
        vendor: populatedVendor,
        status: vendor.status,
        kitchenName: vendor.kitchenName
      });
      broadcastEvent('dashboard_stats_updated', { trigger: 'vendor_profile_updated' });
    } catch (e) {
      console.warn('[updateVendorProfile] Socket broadcast error:', e.message);
    }
    return sendSuccess(res, vendor, 'Kitchen profile updated successfully.');
  } catch (err) {
    next(err);
  }
}

export async function registerVendor(req, res, next) {
  try {
    const {
      phone,
      email,
      kitchenName,
      ownerName,
      kitchenType,
      kitchenDescription,
      dob,
      aadhaarNumber,
      profilePhoto,
      kitchenPhotos = [],
      kitchenVideo,
      address,
      fssaiNumber,
      fssaiExpiry,
      fssaiPhoto,
      panNumber,
      panPhoto,
      gstNumber,
      gstPhoto,
      bankDetails,
      serviceCities = [],
      serviceLocalities = [],
      servicePincodes = [],
      deliveryRadiusKm = 10,
      cuisines = ['North Indian', 'South Indian', 'Chinese'],
      jainDeclaration = {},
      cookingCapacity = {},
      operatingHours = {}
    } = req.body;

    const vendorPhone = phone || req.user?.phone;
    if (!vendorPhone || vendorPhone.length < 10) {
      return sendError(res, 'A valid 10-digit mobile number is required for kitchen registration.', 400);
    }

    let user = req.user;
    if (!user) {
      user = await User.findOne({ phone: vendorPhone });
      if (!user) {
        user = await User.create({
          phone: vendorPhone,
          name: ownerName || `Vendor ${vendorPhone.slice(-4)}`,
          email: email || undefined,
          role: 'VENDOR',
          isActive: true
        });
      }
    }

    let vendor = await Vendor.findOne({ user: user._id });
    if (vendor) {
      return sendError(res, 'A kitchen registration already exists for this mobile number. Please sign in or contact support.', 400);
    }

    const kPhotos = Array.isArray(kitchenPhotos) ? kitchenPhotos : kitchenPhotos ? [kitchenPhotos] : [];

    // Safely resolve any base64 data URLs to Cloudinary assets so MongoDB remains small and fast
    let resolvedProfilePhoto = profilePhoto || '';
    let resolvedFssaiPhoto = fssaiPhoto || '';
    let resolvedPanPhoto = panPhoto || '';
    let resolvedGstPhoto = gstPhoto || '';
    let resolvedKitchenPhotos = [...kPhotos];

    try {
      [resolvedProfilePhoto, resolvedFssaiPhoto, resolvedPanPhoto, resolvedGstPhoto] = await Promise.all([
        resolveImageUri(profilePhoto, 'pavitra-jain-meals/vendors/profiles'),
        resolveImageUri(fssaiPhoto, 'pavitra-jain-meals/vendors/fssai'),
        resolveImageUri(panPhoto, 'pavitra-jain-meals/vendors/pan'),
        resolveImageUri(gstPhoto, 'pavitra-jain-meals/vendors/gst')
      ]);
      if (resolvedKitchenPhotos.length > 0 && resolvedKitchenPhotos[0]) {
        resolvedKitchenPhotos[0] = await resolveImageUri(resolvedKitchenPhotos[0], 'pavitra-jain-meals/vendors/kitchens');
      }
    } catch (e) {
      console.warn('[registerVendor] Photo resolution warning:', e.message);
    }

    vendor = await Vendor.create({
      user: user._id,
      kitchenName: kitchenName || 'Partner Kitchen',
      ownerName: ownerName || user.name,
      description: kitchenDescription || undefined,
      logoUrl: resolvedProfilePhoto,
      bannerUrl: resolvedKitchenPhotos[0] || '',
      cuisines: Array.isArray(cuisines) ? cuisines : ['North Indian', 'Chinese'],
      address: address || { city: 'Indore', state: 'Madhya Pradesh', pincode: '452001' },
      fssaiLicense: fssaiNumber || '',
      panNumber,
      gstNumber,
      bankDetails,
      serviceCities: Array.isArray(serviceCities) && serviceCities.length > 0 ? serviceCities : (address?.city ? [address.city] : []),
      serviceLocalities: Array.isArray(serviceLocalities) ? serviceLocalities : (address?.locality ? [address.locality] : []),
      servicePincodes: Array.isArray(servicePincodes) && servicePincodes.length > 0 ? servicePincodes : (address?.pincode ? [address.pincode] : []),
      deliveryRadiusKm: Number(deliveryRadiusKm) || 10,
      documents: {
        ownerPhotoUrl: resolvedProfilePhoto,
        fssaiDocUrl: resolvedFssaiPhoto,
        panDocUrl: resolvedPanPhoto,
        gstDocUrl: resolvedGstPhoto,
        kitchenPhotos: resolvedKitchenPhotos,
        kitchenVideoUrl: kitchenVideo || ''
      },
      jainFoodDeclaration: {
        noOnionNoGarlic: jainDeclaration.noOnionGarlic ?? true,
        noRootVegetables: jainDeclaration.noRootVegetables ?? true,
        separateUtensils: jainDeclaration.separateUtensils ?? true,
        certifiedPureJain: Boolean(jainDeclaration.certifiedPureJain),
        satvikVerified: jainDeclaration.pureSatvik ?? true,
        declarationAcceptedAt: new Date()
      },
      cookingCapacity: {
        maxOrdersPerHour: Number(cookingCapacity.maxOrdersPerHour) || 25,
        defaultPrepTimeMinutes: Number(cookingCapacity.defaultPrepTimeMinutes) || 20,
        defaultPackingTimeMinutes: Number(cookingCapacity.defaultPackingTimeMinutes) || 5,
        deliveryBufferMinutes: 15
      },
      operatingHours: {
        isOpen: true,
        openTime: '07:00',
        closeTime: '22:30',
        ...operatingHours
      },
      status: 'PENDING'
    });

    user.role = 'VENDOR';
    if (resolvedProfilePhoto && !user.profilePhoto) {
      user.profilePhoto = resolvedProfilePhoto;
    }
    await user.save();

    // Auto-create VendorDocument records for admin review workstation
    try {
      const docsToCreate = [];
      if (resolvedProfilePhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'OWNER_PHOTO',
          documentUrl: resolvedProfilePhoto,
          verificationStatus: 'PENDING'
        });
      }
      if (resolvedKitchenPhotos.length > 0 && resolvedKitchenPhotos[0]) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'KITCHEN_PHOTOS',
          documentUrl: resolvedKitchenPhotos[0],
          verificationStatus: 'PENDING'
        });
      }
      if (resolvedPanPhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'PAN_CARD',
          documentUrl: resolvedPanPhoto,
          verificationStatus: 'PENDING'
        });
      }
      if (resolvedFssaiPhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'FSSAI_CERTIFICATE',
          documentUrl: resolvedFssaiPhoto,
          verificationStatus: 'PENDING'
        });
      }
      if (resolvedGstPhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'GST_CERTIFICATE',
          documentUrl: resolvedGstPhoto,
          verificationStatus: 'PENDING'
        });
      }

      if (docsToCreate.length > 0) {
        await VendorDocument.insertMany(docsToCreate);
      }
    } catch (docErr) {
      console.warn('[VendorRegister] Failed to create initial VendorDocument records:', docErr.message);
    }

    try {
      const populatedVendor = await Vendor.findById(vendor._id)
        .populate('user', 'name phone email profilePhoto')
        .lean();
      const docs = await VendorDocument.find({ vendor: vendor._id }).lean();
      const payload = {
        ...populatedVendor,
        documents: docs || []
      };
      broadcastEvent('vendor_registered', payload);
      broadcastEvent('dashboard_stats_updated', { trigger: 'vendor_registered' });
    } catch (bErr) {
      console.warn('[VendorRegister] Socket broadcast error:', bErr.message);
    }

    return sendSuccess(res, vendor, 'Kitchen registration submitted. Verification is pending with Super Admin.', 201);
  } catch (err) {
    next(err);
  }
}

export async function getVendorDashboard(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const { range = 'today', startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = calculateDateRange(range, customStart, customEnd);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Fetch all orders and records for this vendor
    const [
      allOrders,
      rangeOrders,
      todayOrders,
      reviews,
      tickets,
      settlements,
      activePartnersCount,
      unreadNotificationsCount
    ] = await Promise.all([
      Order.find({ vendor: vendor._id }).sort({ createdAt: -1 }),
      Order.find({
        vendor: vendor._id,
        createdAt: { $gte: startDate, $lte: endDate }
      }).sort({ createdAt: -1 }),
      Order.find({
        vendor: vendor._id,
        createdAt: { $gte: todayStart, $lte: todayEnd }
      }),
      Review.find({ vendor: vendor._id }).catch(() => []),
      SupportTicket.find({
        $or: [
          { raisedBy: req.user._id },
          { role: 'VENDOR' }
        ]
      }).catch(() => []),
      VendorSettlement.find({ vendor: vendor._id }).sort({ createdAt: -1 }).catch(() => []),
      DeliveryPartner.countDocuments({
        $or: [
          { vendor: vendor._id },
          ...(vendor.address?.city ? [{ operatingCity: new RegExp(`^${vendor.address.city}$`, 'i') }] : [])
        ],
        isOnline: true
      }).catch(() => 0),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }).catch(() => 0)
    ]);

    // Status breakdown across all vendor orders
    let newOrders = 0;
    let upcomingOrders = 0;
    let activeOrders = 0;
    let preparingOrders = 0;
    let packedOrders = 0;
    let readyOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;

    allOrders.forEach(o => {
      const st = o.orderStatus;
      if (st === 'PAYMENT_CONFIRMED' || st === 'ORDER_PLACED') newOrders++;
      if (['PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING'].includes(st)) upcomingOrders++;
      if (['PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'].includes(st)) activeOrders++;
      if (st === 'PREPARING') preparingOrders++;
      if (st === 'PACKED') packedOrders++;
      if (st === 'READY_FOR_PICKUP') readyOrders++;
      if (st === 'DELIVERED') completedOrders++;
      if (['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(st)) cancelledOrders++;
    });

    // Today's financials
    let todaySalesPaise = 0;
    let todayCommissionPaise = 0;
    let todayEarningsPaise = 0;
    todayOrders.forEach(o => {
      if (o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'VENDOR_REJECTED') {
        const foodSub = o.pricing?.foodSubtotalPaise || 0;
        const commPct = typeof o.pricing?.platformCommissionPercent === 'number' ? o.pricing.platformCommissionPercent : 20;
        const comm = o.pricing?.platformCommissionPaise ?? Math.round((foodSub * commPct) / 100);
        const earn = o.pricing?.vendorPayablePaise ?? (foodSub - comm);
        todaySalesPaise += foodSub;
        todayCommissionPaise += comm;
        todayEarningsPaise += earn;
      }
    });

    // Range financials
    let rangeSalesPaise = 0;
    let rangeCommissionPaise = 0;
    let rangeEarningsPaise = 0;
    rangeOrders.forEach(o => {
      if (o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'VENDOR_REJECTED') {
        const foodSub = o.pricing?.foodSubtotalPaise || 0;
        const commPct = typeof o.pricing?.platformCommissionPercent === 'number' ? o.pricing.platformCommissionPercent : 20;
        const comm = o.pricing?.platformCommissionPaise ?? Math.round((foodSub * commPct) / 100);
        const earn = o.pricing?.vendorPayablePaise ?? (foodSub - comm);
        rangeSalesPaise += foodSub;
        rangeCommissionPaise += comm;
        rangeEarningsPaise += earn;
      }
    });

    // Lifetime totals
    let totalSalesPaise = 0;
    let totalCommissionPaise = 0;
    let totalEarningsPaise = 0;
    allOrders.forEach(o => {
      if (o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'VENDOR_REJECTED') {
        const foodSub = o.pricing?.foodSubtotalPaise || 0;
        const commPct = typeof o.pricing?.platformCommissionPercent === 'number' ? o.pricing.platformCommissionPercent : 20;
        const comm = o.pricing?.platformCommissionPaise ?? Math.round((foodSub * commPct) / 100);
        const earn = o.pricing?.vendorPayablePaise ?? (foodSub - comm);
        totalSalesPaise += foodSub;
        totalCommissionPaise += comm;
        totalEarningsPaise += earn;
      }
    });

    // Settlements totals
    let pendingSettlementsPaise = 0;
    let completedSettlementsPaise = 0;
    settlements.forEach(s => {
      if (s.status === 'PROCESSED' || s.status === 'APPROVED') {
        completedSettlementsPaise += s.netPayablePaise || 0;
      } else {
        pendingSettlementsPaise += s.netPayablePaise || 0;
      }
    });
    if (pendingSettlementsPaise === 0 && totalEarningsPaise > completedSettlementsPaise) {
      pendingSettlementsPaise = totalEarningsPaise - completedSettlementsPaise;
    }

    // Best-selling items (aggregated from all orders)
    const itemMap = {};
    allOrders.forEach(o => {
      if (o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'VENDOR_REJECTED') {
        (o.items || []).forEach(it => {
          const name = it.name || 'Chef Special Dish';
          if (!itemMap[name]) {
            itemMap[name] = { name, quantity: 0, revenuePaise: 0 };
          }
          itemMap[name].quantity += it.quantity || 1;
          itemMap[name].revenuePaise += it.subtotalPaise || ((it.pricePaise || 0) * (it.quantity || 1));
        });
      }
    });
    const bestSellingItems = Object.values(itemMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6)
      .map(it => ({
        ...it,
        revenueRupees: (it.revenuePaise / 100).toFixed(2)
      }));

    // Locality-wise sales breakdown
    const areaMap = {};
    allOrders.forEach(o => {
      const code = o.deliveryAddress?.locality || o.deliveryAddress?.city || 'Local';
      const city = o.deliveryAddress?.city || '';
      if (!areaMap[code]) {
        areaMap[code] = { area: code, city, orders: 0, salesPaise: 0 };
      }
      areaMap[code].orders += 1;
      areaMap[code].salesPaise += o.pricing?.foodSubtotalPaise || 0;
    });
    const areaWiseSales = Object.values(areaMap)
      .sort((a, b) => b.orders - a.orders)
      .map(s => ({
        ...s,
        salesRupees: (s.salesPaise / 100).toFixed(2)
      }));

    // Daily breakdown for charts (past 7 days)
    const dailyMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayKey = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
      dailyMap[dayKey] = { label: dayLabel, date: dayKey, sales: 0, orders: 0, earnings: 0 };
    }
    allOrders.forEach(o => {
      const dayKey = o.createdAt.toISOString().slice(0, 10);
      if (dailyMap[dayKey] && o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'VENDOR_REJECTED') {
        const foodSub = (o.pricing?.foodSubtotalPaise || 0) / 100;
        const earn = (o.pricing?.vendorPayablePaise || 0) / 100;
        dailyMap[dayKey].sales += foodSub;
        dailyMap[dayKey].orders += 1;
        dailyMap[dayKey].earnings += earn;
      }
    });
    const dailyChart = Object.values(dailyMap);

    // Order status distribution
    const statusDistribution = [
      { name: 'New Requests', count: newOrders, color: '#f59e0b' },
      { name: 'Cooking', count: preparingOrders, color: '#ea580c' },
      { name: 'Packed', count: packedOrders, color: '#C94C5A' },
      { name: 'Ready for Pickup', count: readyOrders, color: '#8b5cf6' },
      { name: 'Completed', count: completedOrders, color: '#16a34a' },
      { name: 'Cancelled', count: cancelledOrders, color: '#dc2626' }
    ];

    // Reviews average
    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0
      ? (reviews.reduce((sum, r) => sum + (r.foodRating || r.rating || 5), 0) / totalReviews).toFixed(1)
      : (vendor.rating?.average || 4.8).toFixed(1);

    // Recent orders (last 6)
    const recentOrders = allOrders.slice(0, 6).map(o => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      deliveryAddress: o.deliveryAddress || {},
      items: o.items || [],
      foodSubtotalRupees: ((o.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2),
      vendorEarningsRupees: ((o.pricing?.vendorEarningPaise || o.pricing?.vendorPayablePaise || 0) / 100).toFixed(2),
      orderStatus: o.orderStatus,
      createdAt: o.createdAt
    }));

    return sendSuccess(res, {
      vendor,
      stats: {
        newOrders,
        upcomingOrders,
        activeOrders,
        preparingOrders,
        packedOrders,
        readyOrders,
        completedOrders,
        cancelledOrders,
        todayOrderCount: todayOrders.length,
        todaySalesPaise,
        todayCommissionPaise,
        todayEarningsPaise,
        rangeOrderCount: rangeOrders.length,
        rangeSalesPaise,
        rangeCommissionPaise,
        rangeEarningsPaise,
        totalOrderCount: allOrders.length,
        totalSalesPaise,
        totalCommissionPaise,
        totalEarningsPaise,
        pendingSettlementsPaise,
        completedSettlementsPaise,
        averageRating: Number(avgRating),
        reviewCount: totalReviews || vendor.rating?.count || 48,
        complaintsCount: tickets.length,
        activePartnersCount,
        unreadNotificationsCount
      },
      charts: {
        daily: dailyChart,
        statusDistribution,
        bestSellingItems,
        areaWiseSales
      },
      recentOrders,
      recentSettlements: settlements.slice(0, 5)
    });
  } catch (err) {
    next(err);
  }
}

export async function getVendorOrders(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const { status } = req.query;
    const query = { vendor: vendor._id };

    if (status === 'new') {
      query.orderStatus = { $in: ['PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED'] };
    } else if (status === 'upcoming') {
      query.orderStatus = { $in: ['PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING'] };
    } else if (status === 'active') {
      query.orderStatus = { $in: ['PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'] };
    } else if (status === 'cooking') {
      query.orderStatus = { $in: ['VENDOR_ACCEPTED', 'PREPARING'] };
    } else if (status === 'packed') {
      query.orderStatus = 'PACKED';
    } else if (status === 'ready') {
      query.orderStatus = { $in: ['PACKED', 'READY_FOR_PICKUP'] };
    } else if (status === 'completed' || status === 'history') {
      query.orderStatus = 'DELIVERED';
    } else if (status === 'cancelled') {
      query.orderStatus = { $in: ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'] };
    }

    const orders = await Order.find(query)
      .populate({
        path: 'deliveryPartner',
        select: 'fullName vehicle rating dutyStatus isOnline documents operatingCity servicePincodes',
        populate: { path: 'user', select: 'name phone email profilePhoto' }
      })
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 });

    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
}

export async function acceptOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 'Order not found', 404);

    await orderEngine.transitionStatus(order._id, 'VENDOR_ACCEPTED', 'VENDOR', 'Vendor accepted cooking order');
    return sendSuccess(res, order, 'Order accepted. You can now start food preparation.');
  } catch (err) {
    next(err);
  }
}

export async function rejectOrder(req, res, next) {
  try {
    const { reason = 'Kitchen capacity reached' } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 'Order not found', 404);

    order.rejectionReason = reason;
    await orderEngine.transitionStatus(order._id, 'VENDOR_REJECTED', 'VENDOR', reason);
    return sendSuccess(res, order, 'Order rejected. Customer & admin will be notified.');
  } catch (err) {
    next(err);
  }
}

export async function startPreparation(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 'Order not found', 404);

    await orderEngine.transitionStatus(order._id, 'PREPARING', 'VENDOR', 'Cooking commenced in kitchen');
    return sendSuccess(res, order, 'Cooking started. Timer is running.');
  } catch (err) {
    next(err);
  }
}

export async function markPacked(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 'Order not found', 404);

    await orderEngine.transitionStatus(order._id, 'PACKED', 'VENDOR', 'Food packed in hygienic containers');
    return sendSuccess(res, order, 'Food packed.');
  } catch (err) {
    next(err);
  }
}

export async function readyForPickup(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 'Order not found', 404);

    await orderEngine.transitionStatus(order._id, 'READY_FOR_PICKUP', 'VENDOR', 'Order ready for delivery partner pickup');
    return sendSuccess(res, order, 'Ready for pickup. Delivery partner alerted.');
  } catch (err) {
    next(err);
  }
}

export async function verifyPickupOtp(req, res, next) {
  try {
    const { otp } = req.body;
    if (!otp) return sendError(res, 'Pickup OTP required', 400);

    const result = await orderEngine.verifyPickupOTP(req.params.id, otp);
    if (!result.success) {
      return sendError(res, result.message, 400);
    }
    return sendSuccess(res, null, result.message);
  } catch (err) {
    next(err);
  }
}

// Vendor Menu Items CRUD
export async function getVendorMenu(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const menu = await FoodItem.find({ vendor: vendor._id }).populate('category');
    return sendSuccess(res, menu);
  } catch (err) {
    next(err);
  }
}

export async function addMenuItem(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const {
      name,
      description,
      categoryId,
      priceRupees,
      discountPriceRupees,
      deliveryChargeRupees,
      deliveryCharge,
      prepTimeMinutes = 20,
      jainTags = { noOnion: true, noGarlic: true, noRootVeg: true, satvikPrepared: true, pureJain: true },
      mealTypes = ['LUNCH', 'DINNER'],
      customizations = [],
      isBestseller = false,
      servesCount = 1,
      imageUrl
    } = req.body;

    if (!name || !name.trim()) {
      return sendError(res, 'Dish name is required.', 400);
    }

    const parsedPrice = parseFloat(priceRupees);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return sendError(res, 'A valid regular price (₹) is required.', 400);
    }
    const regularPaise = Math.round(parsedPrice * 100);

    // Validate and parse delivery charge (defaults to 0, non-negative)
    let parsedDeliveryCharge = 0;
    const rawDeliveryCharge = deliveryChargeRupees !== undefined ? deliveryChargeRupees : deliveryCharge;
    if (rawDeliveryCharge !== undefined && rawDeliveryCharge !== null && rawDeliveryCharge !== '') {
      parsedDeliveryCharge = parseFloat(rawDeliveryCharge);
      if (isNaN(parsedDeliveryCharge) || parsedDeliveryCharge < 0) {
        return sendError(res, 'A valid non-negative delivery charge (₹) is required.', 400);
      }
    }
    const deliveryChargePaise = Math.round(parsedDeliveryCharge * 100);

    let targetCategoryId = categoryId;
    if (!targetCategoryId || !mongoose.Types.ObjectId.isValid(targetCategoryId)) {
      const defaultCat = await FoodCategory.findOne({ isActive: true }).sort({ sortOrder: 1 });
      if (defaultCat) {
        targetCategoryId = defaultCat._id;
      } else {
        return sendError(res, 'A valid category is required. Please create a category first.', 400);
      }
    }

    let discountPaise = null;
    if (discountPriceRupees !== undefined && discountPriceRupees !== null && discountPriceRupees !== '' && !isNaN(discountPriceRupees)) {
      const parsedDiscount = parseFloat(discountPriceRupees);
      if (parsedDiscount > 0 && parsedDiscount < parsedPrice) {
        discountPaise = Math.round(parsedDiscount * 100);
      }
    }

    const item = await FoodItem.create({
      vendor: vendor._id,
      category: targetCategoryId,
      name: name.trim(),
      description: description ? description.trim() : '',
      pricePaise: regularPaise,
      discountPricePaise: discountPaise,
      packagingFeePaise: deliveryChargePaise,
      prepTimeMinutes: parseInt(prepTimeMinutes, 10) || 20,
      mealTypes: Array.isArray(mealTypes) && mealTypes.length > 0 ? mealTypes : ['LUNCH', 'DINNER'],
      servesCount: Number(servesCount) || 1,
      customizations: Array.isArray(customizations) ? customizations : [],
      jainTags: typeof jainTags === 'object' && !Array.isArray(jainTags)
        ? jainTags
        : { noOnion: true, noGarlic: true, noRootVeg: true, satvikPrepared: true, pureJain: true },
      images: imageUrl ? [imageUrl] : ['https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80'],
      isBestseller: Boolean(isBestseller),
      isAvailable: true,
      approvalStatus: 'APPROVED'
    });

    broadcastEvent('food_updated', {
      action: 'CREATED',
      vendorId: vendor._id,
      foodId: item._id,
      name: item.name
    });
    return sendSuccess(res, item, 'Food item added to menu.', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateMenuItem(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const item = await FoodItem.findOne({ _id: req.params.id, vendor: vendor._id });
    if (!item) return sendError(res, 'Item not found in your menu.', 404);

    const {
      name,
      description,
      categoryId,
      priceRupees,
      discountPriceRupees,
      deliveryChargeRupees,
      deliveryCharge,
      isAvailable,
      prepTimeMinutes,
      jainTags,
      mealTypes,
      customizations,
      isBestseller,
      servesCount,
      imageUrl
    } = req.body;

    if (name !== undefined) item.name = name;
    if (description !== undefined) item.description = description;
    if (categoryId !== undefined) item.category = categoryId;
    if (priceRupees !== undefined && !isNaN(priceRupees)) {
      item.pricePaise = Math.round(parseFloat(priceRupees) * 100);
    }
    const rawDeliveryUpdate = deliveryChargeRupees !== undefined ? deliveryChargeRupees : deliveryCharge;
    if (rawDeliveryUpdate !== undefined && rawDeliveryUpdate !== null && rawDeliveryUpdate !== '') {
      const parsedDelivery = parseFloat(rawDeliveryUpdate);
      if (isNaN(parsedDelivery) || parsedDelivery < 0) {
        return sendError(res, 'A valid non-negative packaging/delivery fee (₹) is required.', 400);
      }
      item.packagingFeePaise = Math.round(parsedDelivery * 100);
    }
    if (discountPriceRupees !== undefined) {
      if (discountPriceRupees === null || discountPriceRupees === '' || isNaN(discountPriceRupees)) {
        item.discountPricePaise = null;
        item.markModified('discountPricePaise');
      } else {
        const parsedDiscount = parseFloat(discountPriceRupees);
        const effectiveRegPrice = priceRupees !== undefined && !isNaN(priceRupees)
          ? parseFloat(priceRupees)
          : (item.pricePaise / 100);

        if (parsedDiscount > 0 && parsedDiscount < effectiveRegPrice) {
          item.discountPricePaise = Math.round(parsedDiscount * 100);
          item.markModified('discountPricePaise');
        } else {
          item.discountPricePaise = null;
          item.markModified('discountPricePaise');
        }
      }
    }
    if (typeof isAvailable === 'boolean') item.isAvailable = isAvailable;
    if (typeof isBestseller === 'boolean') item.isBestseller = isBestseller;
    if (prepTimeMinutes !== undefined) item.prepTimeMinutes = prepTimeMinutes;
    if (servesCount !== undefined) item.servesCount = Number(servesCount) || 1;
    if (mealTypes !== undefined && Array.isArray(mealTypes)) item.mealTypes = mealTypes;
    if (customizations !== undefined && Array.isArray(customizations)) item.customizations = customizations;
    if (jainTags !== undefined && typeof jainTags === 'object' && !Array.isArray(jainTags)) item.jainTags = jainTags;
    if (imageUrl !== undefined) item.images = Array.isArray(imageUrl) ? imageUrl : [imageUrl];

    await item.save();
    broadcastEvent('food_updated', {
      action: 'UPDATED',
      vendorId: vendor._id,
      foodId: item._id,
      isAvailable: item.isAvailable
    });
    return sendSuccess(res, item, 'Menu item updated.');
  } catch (err) {
    next(err);
  }
}

export async function deleteMenuItem(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    await FoodItem.findOneAndDelete({ _id: req.params.id, vendor: vendor._id });
    broadcastEvent('food_updated', {
      action: 'DELETED',
      vendorId: vendor._id,
      foodId: req.params.id
    });
    return sendSuccess(res, null, 'Menu item removed.');
  } catch (err) {
    next(err);
  }
}

export async function getVendorSettlements(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const settlements = await VendorSettlement.find({ vendor: vendor._id }).sort({ createdAt: -1 });
    return sendSuccess(res, settlements);
  } catch (err) {
    next(err);
  }
}

// Vendor Earnings with dynamic commission transparency & deduction breakdown
export async function getVendorEarnings(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const allOrders = await Order.find({ vendor: vendor._id }).sort({ createdAt: -1 });
    const completedOrders = allOrders.filter(o => o.orderStatus === 'DELIVERED');
    const cancelledOrders = allOrders.filter(o => o.orderStatus === 'CANCELLED');

    const totalSalesPaise = completedOrders.reduce((sum, o) => sum + (o.pricing?.foodSubtotalPaise || 0), 0);
    const platformCommissionPaise = completedOrders.reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0), 0);
    const vendorEarningsPaise = completedOrders.reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0);

    const settlements = await VendorSettlement.find({ vendor: vendor._id })
      .populate('processedBy', 'name email role')
      .sort({ createdAt: -1 });

    const paidSettlementsPaise = settlements
      .filter(s => ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status))
      .reduce((sum, s) => sum + (s.paidAmountPaise || s.netPayablePaise || 0), 0);

    const processingPaymentsPaise = settlements
      .filter(s => s.status === 'PROCESSING')
      .reduce((sum, s) => sum + (s.netPayablePaise || 0), 0);

    const failedPaymentsPaise = settlements
      .filter(s => s.status === 'FAILED')
      .reduce((sum, s) => sum + (s.netPayablePaise || 0), 0);

    const pendingSettlementsPaise = Math.max(0, vendorEarningsPaise - paidSettlementsPaise);

    // Calculate upcoming Monday 11:00 AM payout window
    const now = new Date();
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + (((1 + 7 - now.getDay()) % 7) || 7));
    nextMonday.setHours(11, 0, 0, 0);

    // Resolve currently active commission & platform fee parameters for this vendor
    const [activeRateInfo, activeFeeResolved, vendorFeeTxns, settings] = await Promise.all([
      commissionEngine.resolveCommissionRate({ vendorId: vendor._id }),
      platformFeeService.resolveActiveRuleForVendor(vendor._id),
      PlatformFeeTransaction.find({ vendor: vendor._id }).sort({ calculatedAt: -1 }).lean(),
      SystemSetting.findOne({ key: 'GLOBAL_SETTINGS' })
    ]);

    const feeTxByOrder = new Map(vendorFeeTxns.map((ft) => [String(ft.order), ft]));

    // Detailed per-order deductions preserving historical snapshot of each order
    const orderDeductions = completedOrders.map(o => {
      const foodPaise = o.pricing?.foodSubtotalPaise || 0;
      const commPct = o.pricing?.platformCommissionPercent ?? 20;
      const commPaise = o.pricing?.platformCommissionPaise ?? Math.round((foodPaise * commPct) / 100);
      const netPaise = o.pricing?.vendorPayablePaise ?? (foodPaise - commPaise);
      const ft = feeTxByOrder.get(String(o._id));
      const snap = o.pricing?.platformFeeSnapshot || {};
      const orderPlatformFeePaise = ft?.platformFeePaise ?? o.pricing?.platformFeePaise ?? 0;
      const orderFeeGstPaise = ft?.gstAmountPaise ?? o.pricing?.feeGstPaise ?? 0;

      // Settle check against settlements
      let isSettled = o.settlementStatus === 'SETTLED' || o.settlementStatus === 'PARTIALLY_SETTLED';
      if (!isSettled && paidSettlementsPaise >= vendorEarningsPaise && vendorEarningsPaise > 0) {
        isSettled = true;
      }
      if (!isSettled) {
        isSettled = settlements.some(s =>
          ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status) &&
          (s.orderIds || []).some(id => id.toString() === o._id.toString())
        );
      }

      return {
        _id: o._id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        deliveryAddress: o.deliveryAddress || {},
        foodSubtotalPaise: foodPaise,
        commissionPercent: commPct,
        commissionAmountPaise: commPaise,
        vendorSharePercent: 100 - commPct,
        vendorPayablePaise: netPaise,
        platformFeePaise: orderPlatformFeePaise,
        platformFeeGstPaise: orderFeeGstPaise,
        totalPlatformFeeWithGstPaise: orderPlatformFeePaise + orderFeeGstPaise,
        platformFeeSnapshot: {
          configVersion: ft?.configVersion ?? snap.configVersion ?? 1,
          appliedMode: ft?.appliedMode ?? snap.appliedMode ?? 'FIXED',
          appliedSource: ft?.appliedSource ?? snap.appliedSource ?? 'GLOBAL_CONFIG',
          feePercent: ft?.feePercent ?? snap.feePercent ?? 0,
          fixedPaise: ft?.fixedPaise ?? snap.fixedPaise ?? orderPlatformFeePaise,
          gstPercent: ft?.gstPercent ?? snap.gstPercent ?? 0,
          waivedReason: ft?.waivedReason ?? snap.waivedReason ?? ''
        },
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus || 'PAID',
        settlementStatus: isSettled ? 'SETTLED' : (o.settlementStatus || 'PENDING'),
        expectedSettlementDate: nextMonday.toISOString(),
        items: (o.items || []).map(i => ({
          name: i.name,
          quantity: i.quantity,
          priceRupees: ((i.pricePaise || 0) / 100).toFixed(2),
          totalRupees: (((i.pricePaise || 0) * (i.quantity || 1)) / 100).toFixed(2)
        })),
        itemsSummary: (o.items || []).map(i => `${i.name} (x${i.quantity})`).join(', ')
      };
    });

    const summary = {
      grossFoodSalesPaise: totalSalesPaise,
      grossFoodSalesRupees: (totalSalesPaise / 100).toFixed(2),
      platformCommissionPaise,
      platformCommissionRupees: (platformCommissionPaise / 100).toFixed(2),
      netKitchenEarningsPaise: vendorEarningsPaise,
      netKitchenEarningsRupees: (vendorEarningsPaise / 100).toFixed(2),
      totalAmountSettledPaise: paidSettlementsPaise,
      totalAmountSettledRupees: (paidSettlementsPaise / 100).toFixed(2),
      pendingSettlementPaise: pendingSettlementsPaise,
      pendingSettlementRupees: (pendingSettlementsPaise / 100).toFixed(2),
      processingPaymentsPaise,
      processingPaymentsRupees: (processingPaymentsPaise / 100).toFixed(2),
      failedPaymentsPaise,
      failedPaymentsRupees: (failedPaymentsPaise / 100).toFixed(2),
      totalOrders: allOrders.length,
      completedOrders: completedOrders.length,
      cancelledOrders: cancelledOrders.length,
      refundAdjustmentsPaise: 0,
      refundAdjustmentsRupees: '0.00',
      otherAdjustmentsPaise: 0,
      otherAdjustmentsRupees: '0.00'
    };

    const effectiveFeeRule = activeFeeResolved?.effectiveRule || {};
    const totalFeeAppliedPaise = orderDeductions.reduce((s, o) => s + (o.platformFeePaise || 0), 0);
    const totalFeeGstPaise = orderDeductions.reduce((s, o) => s + (o.platformFeeGstPaise || 0), 0);

    return sendSuccess(res, {
      totalSalesPaise,
      platformCommissionPaise,
      vendorEarningsPaise,
      paidSettlementsPaise,
      pendingSettlementsPaise,
      orderCount: completedOrders.length,
      settlements,
      summary,
      nextPayoutWindow: nextMonday.toISOString(),
      currentCommissionPercent: activeRateInfo.ratePercent,
      currentVendorSharePercent: activeRateInfo.vendorSharePercent,
      isCustomCommission: activeRateInfo.isCustom,
      commissionSource: activeRateInfo.source,
      commissionReason: activeRateInfo.reason || '',
      calculationBasis: activeRateInfo.calculationBasis,
      platformFeeRupees: (effectiveFeeRule.fixedPaise ?? settings?.financial?.platformFeePaise ?? 0) / 100,
      activePlatformFeeConfig: effectiveFeeRule,
      platformFeeSummary: {
        totalFeeAppliedPaise,
        totalFeeGstPaise,
        totalWithGstPaise: totalFeeAppliedPaise + totalFeeGstPaise,
        ordersCount: orderDeductions.length,
        waivedCount: orderDeductions.filter((o) => (o.platformFeePaise || 0) === 0).length
      },
      deliveryFeeRupees: (settings?.financial?.deliveryFeePaise ?? settings?.financial?.defaultDeliveryFeePaise ?? 5000) / 100,
      orderDeductions
    });
  } catch (err) {
    next(err);
  }
}

// Vendor Inventory
export async function getVendorInventory(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const inventory = await InventoryItem.find({ vendor: vendor._id }).sort({ name: 1 });
    return sendSuccess(res, inventory);
  } catch (err) {
    next(err);
  }
}

export async function addOrUpdateInventory(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const { id, name, quantity, unit, minStock, inStock, costPerUnitRupees } = req.body;
    if (id) {
      const item = await InventoryItem.findOne({ _id: id, vendor: vendor._id });
      if (!item) return sendError(res, 'Inventory item not found', 404);
      if (name) item.name = name;
      if (quantity !== undefined) item.quantity = quantity;
      if (unit) item.unit = unit;
      if (minStock !== undefined) item.minStock = minStock;
      if (inStock !== undefined) item.inStock = inStock;
      if (costPerUnitRupees !== undefined) item.costPerUnitRupees = costPerUnitRupees;
      item.lastRestocked = new Date();
      await item.save();
      return sendSuccess(res, item, 'Inventory item updated.');
    } else {
      if (!name) return sendError(res, 'Ingredient name is required', 400);
      const item = await InventoryItem.create({
        vendor: vendor._id,
        name,
        quantity: quantity || 0,
        unit: unit || 'kg',
        minStock: minStock || 5,
        inStock: inStock !== undefined ? inStock : true,
        costPerUnitRupees: costPerUnitRupees || 0
      });
      return sendSuccess(res, item, 'Ingredient added to inventory.', 201);
    }
  } catch (err) {
    next(err);
  }
}

export async function deleteInventoryItem(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    await InventoryItem.findOneAndDelete({ _id: req.params.id, vendor: vendor._id });
    return sendSuccess(res, null, 'Ingredient removed from inventory.');
  } catch (err) {
    next(err);
  }
}

// Vendor Availability & Meal Slots
export async function updateVendorAvailability(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const { isOpen, openTime, closeTime, serviceCities, serviceLocalities, servicePincodes, deliveryRadiusKm, maxOrdersPerHour } = req.body;
    if (isOpen !== undefined) vendor.operatingHours.isOpen = isOpen;
    if (openTime !== undefined) vendor.operatingHours.openTime = openTime;
    if (closeTime !== undefined) vendor.operatingHours.closeTime = closeTime;
    if (serviceCities !== undefined) {
      vendor.serviceCities = (Array.isArray(serviceCities) ? serviceCities : String(serviceCities).split(','))
        .map(s => String(s).trim()).filter(Boolean);
    }
    if (serviceLocalities !== undefined) {
      vendor.serviceLocalities = (Array.isArray(serviceLocalities) ? serviceLocalities : String(serviceLocalities).split(','))
        .map(s => String(s).trim()).filter(Boolean);
    }
    if (servicePincodes !== undefined) {
      vendor.servicePincodes = (Array.isArray(servicePincodes) ? servicePincodes : String(servicePincodes).split(','))
        .map(s => String(s).trim()).filter(Boolean);
    }
    if (deliveryRadiusKm !== undefined) vendor.deliveryRadiusKm = Number(deliveryRadiusKm) || 10;
    if (maxOrdersPerHour !== undefined) vendor.cookingCapacity.maxOrdersPerHour = maxOrdersPerHour;

    await vendor.save();
    broadcastEvent('vendor_status_updated', {
      vendorId: vendor._id,
      kitchenName: vendor.kitchenName,
      isOpen: Boolean(vendor.operatingHours?.isOpen)
    });
    return sendSuccess(res, vendor, 'Restaurant availability and delivery coverage updated.');
  } catch (err) {
    next(err);
  }
}

// Reviews
export async function getVendorReviews(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const reviews = await Review.find({ vendor: vendor._id })
      .populate('order', 'orderNumber deliveryAddress')
      .populate('foodItem', 'name')
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
}

// Support Tickets & Complaints
export async function getVendorTickets(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    const vendorOrders = vendor ? await Order.find({ vendor: vendor._id }).select('_id') : [];
    const vendorOrderIds = vendorOrders.map(o => o._id);

    const { type } = req.query; // 'complaints' or 'support'
    let query = {};
    if (type === 'complaints') {
      query = {
        $or: [
          { order: { $in: vendorOrderIds } },
          { category: { $in: ['Order Complaint', 'Food Quality', 'Missing Item', 'Delivery Delay', 'Vendor Complaint', 'Packaging Issue'] } }
        ]
      };
    } else {
      query = {
        $or: [
          { raisedBy: req.user._id },
          { role: 'VENDOR' },
          { order: { $in: vendorOrderIds } }
        ]
      };
    }

    const tickets = await SupportTicket.find(query)
      .populate('order', 'orderNumber deliveryAddress items')
      .populate('raisedBy', 'name phone email')
      .sort({ createdAt: -1 });

    return sendSuccess(res, tickets);
  } catch (err) {
    next(err);
  }
}

export async function replyVendorTicket(req, res, next) {
  try {
    const { text, attachmentUrl } = req.body;
    if (!text) return sendError(res, 'Response message is required.', 400);

    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return sendError(res, 'Ticket not found.', 404);

    ticket.messages.push({
      sender: req.user._id,
      senderRole: 'VENDOR',
      text,
      attachmentUrl: attachmentUrl || '',
      createdAt: new Date()
    });

    if (ticket.status === 'OPEN') {
      ticket.status = 'IN_PROGRESS';
    }
    await ticket.save();

    return sendSuccess(res, ticket, 'Response submitted successfully.');
  } catch (err) {
    next(err);
  }
}

export async function createVendorTicket(req, res, next) {
  try {
    const { category, subject, description, orderId } = req.body;
    if (!category || !subject || !description) {
      return sendError(res, 'Category, subject, and description are required.', 400);
    }

    const ticketNumber = `V-TKT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const ticket = await SupportTicket.create({
      ticketNumber,
      raisedBy: req.user._id,
      role: 'VENDOR',
      order: orderId || undefined,
      category,
      subject,
      description,
      status: 'OPEN',
      priority: 'HIGH'
    });

    return sendSuccess(res, ticket, 'Support ticket created.', 201);
  } catch (err) {
    next(err);
  }
}

// Notifications
export async function getVendorNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 });
    return sendSuccess(res, notifications);
  } catch (err) {
    next(err);
  }
}

// Documents
export async function getVendorDocuments(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const documents = await VendorDocument.find({ vendor: vendor._id }).sort({ createdAt: -1 });
    return sendSuccess(res, documents);
  } catch (err) {
    next(err);
  }
}

export async function uploadVendorDocument(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const { documentType, documentUrl } = req.body;
    if (!documentType || !documentUrl) {
      return sendError(res, 'Document type and file URL are required.', 400);
    }

    const doc = await VendorDocument.create({
      vendor: vendor._id,
      documentType,
      documentUrl,
      verificationStatus: 'PENDING'
    });

    return sendSuccess(res, doc, 'Document uploaded for admin verification.', 201);
  } catch (err) {
    next(err);
  }
}

export async function getVendorDeliveryPartners(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);

    const vendorCity = (vendor.address?.city || '').trim().toLowerCase();
    const vendorPincodes = (vendor.servicePincodes || []).map(p => String(p).trim());

    // 1. Restaurant-Specific partners registered with this restaurant
    const registeredPartners = await DeliveryPartner.find({
      $or: [
        { vendor: vendor._id },
        { registeredVendors: vendor._id },
        { selectedRestaurantIds: vendor._id }
      ]
    }).populate('user', 'name phone email profilePhoto').sort({ createdAt: -1 });

    const registeredIds = registeredPartners.map(p => p._id);

    // 2. City-Wide independent partners in this city or serving vendor pincodes
    const ors = [];
    if (vendorCity) {
      ors.push({ operatingCity: new RegExp(`^${vendorCity}$`, 'i') }, { 'address.city': new RegExp(`^${vendorCity}$`, 'i') });
    }
    if (vendorPincodes.length > 0) {
      ors.push({ servicePincodes: { $in: vendorPincodes } });
    }
    const cityWidePartners = await DeliveryPartner.find({
      workMode: 'CITY_WIDE',
      _id: { $nin: registeredIds },
      ...(ors.length > 0 ? { $or: ors } : {})
    }).populate('user', 'name phone email profilePhoto').sort({ createdAt: -1 });

    const enrichPartner = async (partner) => {
      const activeOrders = await Order.find({
        deliveryPartner: partner._id,
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] }
      }).select('orderNumber deliveryAddress orderStatus estimatedDeliveryAt items pricing');

      const activeCount = activeOrders.length;
      const completedCount = partner.totalDeliveries || (await Order.countDocuments({ deliveryPartner: partner._id, orderStatus: 'DELIVERED' }));

      let availabilityStatus = 'Available';
      if (partner.status !== 'APPROVED') {
        availabilityStatus = 'Inactive';
      } else if (!partner.isOnline) {
        availabilityStatus = 'Offline';
      } else if (activeCount > 0) {
        availabilityStatus = 'Busy';
      } else {
        availabilityStatus = 'Available';
      }

      return {
        _id: partner._id,
        id: partner._id,
        partnerId: `PJM-DP-${partner._id.toString().slice(-4).toUpperCase()}`,
        fullName: partner.fullName || partner.user?.name || 'Delivery Partner',
        phone: partner.user?.phone || '',
        email: partner.user?.email || '',
        profilePhotoUrl: partner.documents?.profilePhotoUrl || partner.user?.profilePhoto || '',
        status: partner.status,
        workMode: partner.workMode || (partner.vendor ? 'RESTAURANT_SPECIFIC' : 'CITY_WIDE'),
        isOnline: Boolean(partner.isOnline),
        availabilityStatus,
        dutyStatus: partner.dutyStatus || (partner.isOnline ? (activeCount > 0 ? 'BUSY' : 'AVAILABLE') : 'OFFLINE'),
        activeOrdersCount: activeCount,
        activeOrders,
        completedDeliveries: completedCount,
        rating: partner.rating?.average || 4.9,
        ratingCount: partner.rating?.count || 12,
        vehicle: partner.vehicle || { vehicleType: 'Motorcycle' },
        servicePincodes: partner.servicePincodes || [],
        serviceLocalities: partner.serviceLocalities || [],
        operatingCity: partner.operatingCity || partner.address?.city || '',
        address: partner.address || {},
        createdAt: partner.createdAt
      };
    };

    const enrichedRegistered = await Promise.all(registeredPartners.map(enrichPartner));
    const enrichedCityWide = await Promise.all(cityWidePartners.map(enrichPartner));
    const allEnriched = [...enrichedRegistered, ...enrichedCityWide];

    const summary = {
      total: allEnriched.length,
      registeredCount: enrichedRegistered.length,
      cityWideCount: enrichedCityWide.length,
      available: allEnriched.filter(p => p.availabilityStatus === 'Available').length,
      busy: allEnriched.filter(p => p.availabilityStatus === 'Busy').length,
      offline: allEnriched.filter(p => p.availabilityStatus === 'Offline').length,
      inactive: allEnriched.filter(p => p.availabilityStatus === 'Inactive').length
    };

    return sendSuccess(res, {
      partners: allEnriched,
      registeredPartners: enrichedRegistered,
      cityWidePartners: enrichedCityWide,
      summary
    });
  } catch (err) {
    next(err);
  }
}

export async function registerVendorDeliveryPartner(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);

    const {
      fullName,
      phone,
      email,
      vehicleType = 'Motorcycle',
      vehicleNumber = '',
      drivingLicenseNumber = '',
      aadhaarNumber = '',
      servicePincodes = [],
      bankDetails = {}
    } = req.body;

    const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) {
      return sendError(res, 'A valid 10-digit mobile number is required.', 400);
    }

    if (!fullName || !fullName.trim()) {
      return sendError(res, 'Delivery partner full name is required.', 400);
    }

    let user = await User.findOne({ phone: cleanPhone });
    if (!user) {
      user = await User.create({
        phone: cleanPhone,
        name: fullName.trim(),
        email: email || `rider_${cleanPhone.slice(-4)}@noodlefood.com`,
        role: 'DELIVERY_PARTNER',
        isActive: true
      });
    } else {
      user.role = 'DELIVERY_PARTNER';
      if (fullName) user.name = fullName.trim();
      await user.save();
    }

    let partner = await DeliveryPartner.findOne({ user: user._id });
    const pincodes = (Array.isArray(servicePincodes) && servicePincodes.length > 0)
      ? servicePincodes
      : (vendor.servicePincodes?.length ? vendor.servicePincodes : (vendor.address?.pincode ? [vendor.address.pincode] : []));

    if (partner) {
      partner.vendor = vendor._id;
      if (!partner.registeredVendors) partner.registeredVendors = [];
      if (!partner.registeredVendors.some(v => v.toString() === vendor._id.toString())) {
        partner.registeredVendors.push(vendor._id);
      }
      partner.status = 'APPROVED';
      partner.isOnline = true;
      partner.dutyStatus = 'AVAILABLE';
      partner.fullName = fullName.trim();
      if (vehicleType) partner.vehicle.vehicleType = vehicleType;
      if (vehicleNumber) partner.vehicle.vehicleNumber = vehicleNumber.toUpperCase().trim();
      if (drivingLicenseNumber) partner.vehicle.drivingLicenseNumber = drivingLicenseNumber.toUpperCase().trim();
      await partner.save();
    } else {
      partner = await DeliveryPartner.create({
        user: user._id,
        vendor: vendor._id,
        registeredVendors: [vendor._id],
        fullName: fullName.trim(),
        status: 'APPROVED',
        isOnline: true,
        dutyStatus: 'AVAILABLE',
        operatingCity: vendor.address?.city || '',
        servicePincodes: pincodes,
        vehicle: {
          vehicleType,
          vehicleNumber: vehicleNumber.toUpperCase().trim(),
          drivingLicenseNumber: drivingLicenseNumber.toUpperCase().trim()
        },
        documents: {
          aadhaarNumber: aadhaarNumber.trim(),
          drivingLicenseNumber: drivingLicenseNumber.toUpperCase().trim(),
          policeVerificationStatus: 'VERIFIED_BY_RESTAURANT'
        },
        bankDetails
      });
    }

    if (!vendor.deliveryPartners) vendor.deliveryPartners = [];
    if (!vendor.deliveryPartners.some(p => p.toString() === partner._id.toString())) {
      vendor.deliveryPartners.push(partner._id);
      await vendor.save();
    }

    broadcastEvent('delivery_partner_registered', {
      partnerId: partner._id,
      fullName: partner.fullName,
      phone: cleanPhone,
      vendorId: vendor._id,
      kitchenName: vendor.kitchenName
    });

    broadcastEvent('delivery_partner_updated', {
      partnerId: partner._id,
      dutyStatus: 'AVAILABLE',
      isOnline: true
    });

    return sendSuccess(res, partner, 'Delivery partner registered and approved successfully!');
  } catch (err) {
    next(err);
  }
}

export async function assignDeliveryPartner(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);

    const { id: orderId } = req.params;
    const { deliveryPartnerId } = req.body;

    if (!deliveryPartnerId) {
      return sendError(res, 'Delivery partner ID is required for assignment.', 400);
    }

    const order = await Order.findOne({ _id: orderId, vendor: vendor._id });
    if (!order) {
      return sendError(res, 'Order not found for this kitchen.', 404);
    }

    const partner = await DeliveryPartner.findById(deliveryPartnerId).populate('user', 'name phone profilePhoto');

    if (!partner) {
      return sendError(res, 'Delivery partner not found.', 404);
    }

    const isRegisteredWithRestaurant =
      (partner.vendor && partner.vendor.toString() === vendor._id.toString()) ||
      (Array.isArray(partner.registeredVendors) && partner.registeredVendors.some(v => v.toString() === vendor._id.toString())) ||
      (Array.isArray(partner.selectedRestaurantIds) && partner.selectedRestaurantIds.some(v => v.toString() === vendor._id.toString()));

    const isEligibleCityWide = partner.workMode === 'CITY_WIDE' && (
      !partner.operatingCity ||
      !vendor.address?.city ||
      partner.operatingCity.toLowerCase() === (vendor.address?.city || '').toLowerCase() ||
      (Array.isArray(partner.servicePincodes) && partner.servicePincodes.includes(order.deliveryAddress?.pincode))
    );

    if (!isRegisteredWithRestaurant && !isEligibleCityWide) {
      return sendError(res, 'This delivery partner is not registered with your restaurant and does not service this city.', 403);
    }

    if (partner.status !== 'APPROVED') {
      return sendError(res, 'This delivery partner account is not active or approved.', 400);
    }

    if (!partner.isOnline) {
      return sendError(res, 'Delivery partner is currently offline.', 400);
    }

    const activeDeliveryCount = await Order.countDocuments({
      deliveryPartner: partner._id,
      _id: { $ne: order._id },
      orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] }
    });

    if (activeDeliveryCount > 0) {
      return sendError(res, `Delivery partner ${partner.fullName} is currently Busy with another delivery.`, 400);
    }

    order.deliveryPartner = partner._id;
    if (order.orderStatus === 'PACKED') {
      order.orderStatus = 'READY_FOR_PICKUP';
      order.statusHistory.push({
        status: 'READY_FOR_PICKUP',
        timestamp: new Date(),
        changedBy: 'VENDOR',
        note: `Assigned delivery partner ${partner.fullName}`
      });
    }
    await order.save();

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    const assignment = await DeliveryAssignment.findOneAndUpdate(
      { order: order._id },
      {
        order: order._id,
        deliveryPartner: partner._id,
        city: order.deliveryAddress?.city || '',
        pincode: order.deliveryAddress?.pincode || '',
        status: 'OFFERED',
        payoutPaise: order.pricing?.deliveryPartnerPayablePaise || 3500,
        expiresAt,
        offeredAt: new Date(),
        respondedAt: null
      },
      { upsert: true, new: true }
    );

    partner.dutyStatus = 'BUSY';
    await partner.save();

    const populatedOrder = await Order.findById(order._id)
      .populate({
        path: 'deliveryPartner',
        select: 'fullName vehicle rating dutyStatus isOnline documents operatingCity servicePincodes',
        populate: { path: 'user', select: 'name phone email profilePhoto' }
      })
      .populate('customer', 'name phone');

    notifyOrderChange(populatedOrder, 'order_updated');

    broadcastEvent('assignment_offered', {
      assignmentId: assignment._id,
      partnerId: partner._id,
      order: populatedOrder,
      orderId: order._id,
      orderNumber: order.orderNumber,
      deliveryAddress: order.deliveryAddress,
      vendor: {
        id: vendor._id,
        kitchenName: vendor.kitchenName,
        ownerName: vendor.ownerName,
        address: vendor.address
      },
      items: order.items,
      instructions: order.items?.map(i => i.specialInstructions).filter(Boolean).join('; ') || '',
      payoutPaise: assignment.payoutPaise
    });

    broadcastEvent('delivery_partner_updated', {
      partnerId: partner._id,
      dutyStatus: 'BUSY',
      isOnline: true
    });

    broadcastEvent('delivery_assignment_created', {
      assignmentId: assignment._id,
      partnerId: partner._id,
      orderId: order._id,
      orderNumber: order.orderNumber,
      vendorId: vendor._id,
      workMode: partner.workMode
    });

    broadcastEvent('delivery_partner_busy', {
      partnerId: partner._id,
      dutyStatus: 'BUSY',
      orderId: order._id
    });

    return sendSuccess(res, { order: populatedOrder, assignment }, `Delivery partner ${partner.fullName} assigned successfully!`);
  } catch (err) {
    next(err);
  }
}

export async function unassignDeliveryPartner(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);

    const { id: orderId } = req.params;
    const order = await Order.findOne({ _id: orderId, vendor: vendor._id });
    if (!order) return sendError(res, 'Order not found.', 404);

    const prevPartnerId = order.deliveryPartner;
    order.deliveryPartner = null;
    await order.save();

    if (prevPartnerId) {
      await DeliveryAssignment.updateMany(
        { order: order._id, deliveryPartner: prevPartnerId, status: { $in: ['OFFERED', 'ACCEPTED'] } },
        { status: 'CANCELLED' }
      );

      const remainingActive = await Order.countDocuments({
        deliveryPartner: prevPartnerId,
        _id: { $ne: order._id },
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] }
      });

      if (remainingActive === 0) {
        const partner = await DeliveryPartner.findById(prevPartnerId);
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
    }

    notifyOrderChange(order, 'order_updated');
    return sendSuccess(res, order, 'Delivery partner unassigned.');
  } catch (err) {
    next(err);
  }
}

export async function togglePartnerOnline(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor profile not found.', 404);

    const partner = await DeliveryPartner.findOne({
      _id: req.params.id,
      $or: [
        { vendor: vendor._id },
        { registeredVendors: vendor._id }
      ]
    });
    if (!partner) return sendError(res, 'Delivery partner not found.', 404);

    partner.isOnline = !partner.isOnline;
    if (!partner.isOnline) {
      partner.dutyStatus = 'OFFLINE';
    } else {
      const activeCount = await Order.countDocuments({
        deliveryPartner: partner._id,
        orderStatus: { $in: ['PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'] }
      });
      partner.dutyStatus = activeCount > 0 ? 'BUSY' : 'AVAILABLE';
    }

    await partner.save();

    broadcastEvent('delivery_partner_updated', {
      partnerId: partner._id,
      dutyStatus: partner.dutyStatus,
      isOnline: partner.isOnline
    });

    return sendSuccess(res, partner, `Partner is now ${partner.isOnline ? 'Online' : 'Offline'}`);
  } catch (err) {
    next(err);
  }
}

