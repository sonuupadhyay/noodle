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
import { orderEngine } from '../services/orderEngine.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent } from '../utils/socket.js';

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

    const { kitchenName, ownerName, address, deliveryStations, operatingHours, cookingCapacity, bankDetails } = req.body;
    if (kitchenName) vendor.kitchenName = kitchenName;
    if (ownerName) vendor.ownerName = ownerName;
    if (address) vendor.address = { ...(vendor.address || {}), ...address };
    if (deliveryStations) {
      vendor.deliveryStations = (Array.isArray(deliveryStations) ? deliveryStations : [])
        .map(s => (typeof s === 'string' ? s.trim().toUpperCase() : s?.code || s?.stationCode ? (s.code || s.stationCode).toString().toUpperCase() : ''))
        .filter(Boolean);
    }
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
      deliveryStations = [],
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

    vendor = await Vendor.create({
      user: user._id,
      kitchenName: kitchenName || 'Jain Bhojanalaya',
      ownerName: ownerName || user.name,
      kitchenType: kitchenType || 'Home Kitchen',
      kitchenDescription: kitchenDescription || '',
      dob: dob || '',
      aadhaarNumber: aadhaarNumber || '',
      profilePhoto: profilePhoto || '',
      kitchenPhotos: kPhotos,
      kitchenVideo: kitchenVideo || '',
      address,
      fssaiNumber,
      fssaiExpiry,
      fssaiPhoto: fssaiPhoto || '',
      panNumber,
      panPhoto: panPhoto || '',
      gstNumber,
      gstPhoto: gstPhoto || '',
      bankDetails,
      deliveryStations: (Array.isArray(deliveryStations) ? deliveryStations : [])
        .map(s => (typeof s === 'string' ? s.trim().toUpperCase() : s?.code || s?.stationCode ? (s.code || s.stationCode).toString().toUpperCase() : ''))
        .filter(Boolean),
      jainDeclaration: {
        noOnionGarlic: true,
        noRootVegetables: true,
        pureSatvik: true,
        separateUtensils: true,
        templeStyle: true,
        swamivatsalya: false,
        homemade: true,
        signedByOwner: true,
        ...jainDeclaration
      },
      cookingCapacity: {
        dailyCapacity: 100,
        maxOrdersPerHour: 20,
        defaultPrepTimeMinutes: 25,
        minOrderValueRupees: 150,
        ...cookingCapacity
      },
      operatingHours: {
        isOpen: true,
        openTime: '06:00',
        closeTime: '23:00',
        breakfastAvailable: true,
        lunchAvailable: true,
        dinnerAvailable: true,
        weeklyOff: 'None (Open 7 Days)',
        ...operatingHours
      },
      status: 'PENDING_VERIFICATION'
    });

    user.role = 'VENDOR';
    if (profilePhoto && !user.profilePhoto) {
      user.profilePhoto = profilePhoto;
    }
    await user.save();

    // Auto-create VendorDocument records for admin review workstation
    try {
      const docsToCreate = [];
      if (profilePhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'OWNER_PHOTO',
          documentUrl: profilePhoto,
          verificationStatus: 'PENDING'
        });
      }
      if (kPhotos.length > 0 && kPhotos[0]) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'KITCHEN_PHOTOS',
          documentUrl: kPhotos[0],
          verificationStatus: 'PENDING'
        });
      }
      if (panPhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'PAN_CARD',
          documentUrl: panPhoto,
          verificationStatus: 'PENDING'
        });
      }
      if (fssaiPhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'FSSAI_CERTIFICATE',
          documentUrl: fssaiPhoto,
          verificationStatus: 'PENDING'
        });
      }
      if (gstPhoto) {
        docsToCreate.push({
          vendor: vendor._id,
          documentType: 'GST_CERTIFICATE',
          documentUrl: gstPhoto,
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

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      newOrders,
      preparingOrders,
      packedOrders,
      readyOrders,
      completedOrders,
      todayOrders
    ] = await Promise.all([
      Order.countDocuments({ vendor: vendor._id, orderStatus: 'PAYMENT_CONFIRMED' }),
      Order.countDocuments({ vendor: vendor._id, orderStatus: 'PREPARING' }),
      Order.countDocuments({ vendor: vendor._id, orderStatus: 'PACKED' }),
      Order.countDocuments({ vendor: vendor._id, orderStatus: 'READY_FOR_PICKUP' }),
      Order.countDocuments({ vendor: vendor._id, orderStatus: 'DELIVERED' }),
      Order.find({ vendor: vendor._id, createdAt: { $gte: todayStart }, orderStatus: { $ne: 'CANCELLED' } })
    ]);

    const todaySalesPaise = todayOrders.reduce((sum, o) => sum + (o.pricing.foodSubtotalPaise || 0), 0);
    const todayEarningsPaise = todayOrders.reduce((sum, o) => sum + (o.pricing.vendorPayablePaise || 0), 0);

    return sendSuccess(res, {
      vendor,
      stats: {
        newOrders,
        preparingOrders,
        packedOrders,
        readyOrders,
        completedOrders,
        todayOrderCount: todayOrders.length,
        todaySalesPaise,
        todayEarningsPaise
      }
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
      .populate('deliveryPartner', 'fullName vehicle rating')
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
      prepTimeMinutes = 20,
      jainTags = ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables'],
      ingredients = [],
      portionSize,
      imageUrl,
      deliveryStations = []
    } = req.body;

    if (!name || !name.trim()) {
      return sendError(res, 'Dish name is required.', 400);
    }

    const parsedPrice = parseFloat(priceRupees);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return sendError(res, 'A valid regular price (₹) is required.', 400);
    }
    const regularPaise = Math.round(parsedPrice * 100);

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

    const formattedIngredients = Array.isArray(ingredients)
      ? ingredients.map(i => String(i).trim()).filter(Boolean)
      : (typeof ingredients === 'string' ? ingredients.split(',').map(i => i.trim()).filter(Boolean) : []);

    const formattedStations = Array.isArray(deliveryStations)
      ? deliveryStations.map(s => String(s).trim().toUpperCase()).filter(Boolean)
      : (typeof deliveryStations === 'string' ? deliveryStations.split(',').map(s => s.trim().toUpperCase()).filter(Boolean) : []);

    // Sync newly added dish stations to vendor's registered delivery stations if not already present
    if (formattedStations.length > 0) {
      let vendorUpdated = false;
      formattedStations.forEach(stn => {
        if (!vendor.deliveryStations.includes(stn)) {
          vendor.deliveryStations.push(stn);
          vendorUpdated = true;
        }
      });
      if (vendorUpdated) {
        await vendor.save();
      }
    }

    const item = await FoodItem.create({
      vendor: vendor._id,
      category: targetCategoryId,
      name: name.trim(),
      description: description ? description.trim() : '',
      pricePaise: regularPaise,
      discountPricePaise: discountPaise,
      prepTimeMinutes: parseInt(prepTimeMinutes, 10) || 20,
      deliveryStations: formattedStations,
      jainTags: Array.isArray(jainTags) && jainTags.length > 0 ? jainTags : ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables'],
      ingredients: formattedIngredients,
      portionSize: portionSize || '1 Serving Box',
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80',
      isAvailable: true,
      approvalStatus: 'APPROVED' // Auto approved for verified partner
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
      isAvailable,
      prepTimeMinutes,
      jainTags,
      ingredients,
      portionSize,
      imageUrl,
      deliveryStations
    } = req.body;

    if (name !== undefined) item.name = name;
    if (description !== undefined) item.description = description;
    if (categoryId !== undefined) item.category = categoryId;
    if (priceRupees !== undefined && !isNaN(priceRupees)) {
      item.pricePaise = Math.round(parseFloat(priceRupees) * 100);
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
    if (prepTimeMinutes !== undefined) item.prepTimeMinutes = prepTimeMinutes;
    if (jainTags !== undefined) item.jainTags = jainTags;
    if (ingredients !== undefined) item.ingredients = ingredients;
    if (portionSize !== undefined) item.portionSize = portionSize;
    if (imageUrl !== undefined) item.imageUrl = imageUrl;

    if (deliveryStations !== undefined) {
      const formattedStations = Array.isArray(deliveryStations)
        ? deliveryStations.map(s => String(s).trim().toUpperCase()).filter(Boolean)
        : (typeof deliveryStations === 'string' ? deliveryStations.split(',').map(s => s.trim().toUpperCase()).filter(Boolean) : []);
      item.deliveryStations = formattedStations;
      item.markModified('deliveryStations');

      // Sync to vendor if new stations added
      if (formattedStations.length > 0) {
        let vendorUpdated = false;
        formattedStations.forEach(stn => {
          if (!vendor.deliveryStations.includes(stn)) {
            vendor.deliveryStations.push(stn);
            vendorUpdated = true;
          }
        });
        if (vendorUpdated) {
          await vendor.save();
        }
      }
    }

    await item.save();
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

// Vendor Earnings
export async function getVendorEarnings(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor) return sendError(res, 'Vendor account not found.', 404);

    const orders = await Order.find({ vendor: vendor._id, orderStatus: 'DELIVERED' });
    const totalSalesPaise = orders.reduce((sum, o) => sum + (o.pricing?.foodSubtotalPaise || 0), 0);
    const platformCommissionPaise = orders.reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0), 0);
    const vendorEarningsPaise = orders.reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0);

    const settlements = await VendorSettlement.find({ vendor: vendor._id });
    const paidSettlementsPaise = settlements.filter(s => s.status === 'PAID').reduce((sum, s) => sum + s.netPayablePaise, 0);
    const pendingSettlementsPaise = settlements.filter(s => s.status !== 'PAID').reduce((sum, s) => sum + s.netPayablePaise, 0);

    return sendSuccess(res, {
      totalSalesPaise,
      platformCommissionPaise,
      vendorEarningsPaise,
      paidSettlementsPaise,
      pendingSettlementsPaise,
      orderCount: orders.length,
      settlements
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

    const { isOpen, breakfastAvailable, lunchAvailable, dinnerAvailable, deliveryStations, maxOrdersPerHour, dailyCapacity } = req.body;
    if (isOpen !== undefined) vendor.operatingHours.isOpen = isOpen;
    if (breakfastAvailable !== undefined) vendor.operatingHours.breakfastAvailable = breakfastAvailable;
    if (lunchAvailable !== undefined) vendor.operatingHours.lunchAvailable = lunchAvailable;
    if (dinnerAvailable !== undefined) vendor.operatingHours.dinnerAvailable = dinnerAvailable;
    if (deliveryStations) {
      vendor.deliveryStations = (Array.isArray(deliveryStations) ? deliveryStations : [])
        .map(s => (typeof s === 'string' ? s.trim().toUpperCase() : s?.code || s?.stationCode ? (s.code || s.stationCode).toString().toUpperCase() : ''))
        .filter(Boolean);
    }
    if (maxOrdersPerHour !== undefined) vendor.cookingCapacity.maxOrdersPerHour = maxOrdersPerHour;
    if (dailyCapacity !== undefined) vendor.cookingCapacity.dailyCapacity = dailyCapacity;

    await vendor.save();
    return sendSuccess(res, vendor, 'Kitchen availability and delivery stations updated.');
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
      .populate('order', 'orderNumber trainNumber deliveryStationCode')
      .populate('foodItem', 'name')
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
}

// Support Tickets
export async function getVendorTickets(req, res, next) {
  try {
    const tickets = await SupportTicket.find({ raisedBy: req.user._id, role: 'VENDOR' })
      .populate('order', 'orderNumber')
      .sort({ createdAt: -1 });
    return sendSuccess(res, tickets);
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

