import { CustomerProfile } from '../models/CustomerProfile.js';
import { FamilyMember } from '../models/FamilyMember.js';
import { Journey } from '../models/Journey.js';
import { Cart } from '../models/Cart.js';
import { FoodItem } from '../models/FoodItem.js';
import { Coupon } from '../models/Coupon.js';
import { Notification } from '../models/Notification.js';
import { Review } from '../models/Review.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { User } from '../models/User.js';
import { TrainRoute } from '../models/TrainRoute.js';
import { Vendor } from '../models/Vendor.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent } from '../utils/socket.js';

export async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    let profile = await CustomerProfile.findOne({ user: req.user._id }).populate('favoriteFoods');
    if (!profile) {
      profile = await CustomerProfile.create({ user: req.user._id });
    }
    return sendSuccess(res, { user, profile });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, email, dietaryPreferences, notificationPreferences } = req.body;
    const user = await User.findById(req.user._id);
    if (name) user.name = name;
    if (email) user.email = email;
    await user.save();

    let profile = await CustomerProfile.findOne({ user: req.user._id });
    if (!profile) profile = new CustomerProfile({ user: req.user._id });
    if (dietaryPreferences) profile.dietaryPreferences = dietaryPreferences;
    if (notificationPreferences) profile.notificationPreferences = notificationPreferences;
    await profile.save();

    return sendSuccess(res, { user, profile }, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
}

// Family members
export async function getFamily(req, res, next) {
  try {
    const members = await FamilyMember.find({ customer: req.user._id });
    return sendSuccess(res, members);
  } catch (err) {
    next(err);
  }
}

export async function addFamilyMember(req, res, next) {
  try {
    const { name, age, gender, phone, foodPreference, preferredCoach, preferredSeat } = req.body;
    if (!name) return sendError(res, 'Member name is required.', 400);

    const member = await FamilyMember.create({
      customer: req.user._id,
      name,
      age,
      gender,
      phone,
      foodPreference,
      preferredCoach,
      preferredSeat
    });
    return sendSuccess(res, member, 'Family member added.', 201);
  } catch (err) {
    next(err);
  }
}

export async function deleteFamilyMember(req, res, next) {
  try {
    await FamilyMember.findOneAndDelete({ _id: req.params.id, customer: req.user._id });
    return sendSuccess(res, null, 'Family member removed.');
  } catch (err) {
    next(err);
  }
}

// Journeys
export async function createJourney(req, res, next) {
  try {
    const {
      trainNumber,
      trainName,
      pnr,
      journeyDate,
      boardingStation,
      destinationStation,
      coach,
      seat,
      passengerCount = 1,
      passengers = [],
      isManual = false
    } = req.body;

    const journey = await Journey.create({
      customer: req.user._id,
      trainNumber,
      trainName,
      pnr: pnr || undefined,
      journeyDate: new Date(journeyDate || Date.now()),
      boardingStation,
      destinationStation,
      coach: coach || 'B1',
      seat: seat || '21',
      passengerCount,
      passengers,
      isManual,
      verificationStatus: pnr ? 'API_VERIFIED' : 'MANUAL_UNVERIFIED'
    });

    return sendSuccess(res, journey, 'Journey created successfully.', 201);
  } catch (err) {
    next(err);
  }
}

export async function getJourneys(req, res, next) {
  try {
    const journeys = await Journey.find({ customer: req.user._id }).sort({ journeyDate: -1 });
    return sendSuccess(res, journeys);
  } catch (err) {
    next(err);
  }
}

export async function getJourneyStations(req, res, next) {
  try {
    const journey = await Journey.findOne({ _id: req.params.id, customer: req.user._id });
    if (!journey) return sendError(res, 'Journey not found', 404);

    // Find route stations
    const routes = await TrainRoute.find({ trainNumber: journey.trainNumber }).sort({ sequence: 1 });
    
    // Check which stations have active approved vendors
    const stationsWithVendors = [];
    for (const r of routes) {
      const vendorCount = await Vendor.countDocuments({
        deliveryStations: r.stationCode,
        status: 'APPROVED',
        'operatingHours.isOpen': true
      });
      stationsWithVendors.push({
        ...r.toObject(),
        hasVendors: vendorCount > 0,
        vendorCount
      });
    }

    return sendSuccess(res, {
      journey,
      route: stationsWithVendors
    });
  } catch (err) {
    next(err);
  }
}

// Cart Management
export async function getCart(req, res, next) {
  try {
    let cart = await Cart.findOne({ customer: req.user._id })
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName address rating deliveryStations');

    if (!cart) {
      cart = await Cart.create({ customer: req.user._id, items: [] });
    }
    return sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
}

export async function addToCart(req, res, next) {
  try {
    const {
      foodItemId,
      quantity = 1,
      deliveryStation,
      deliveryStationName,
      boardingStation,
      destinationStation,
      coach,
      seat,
      passengerName,
      passengerPhone,
      trainNumber,
      trainName,
      journeyDate,
      specialInstructions,
      replaceVendor = false
    } = req.body;

    const food = await FoodItem.findById(foodItemId);
    if (!food || !food.isAvailable) {
      return sendError(res, 'Food item is unavailable.', 400);
    }

    let cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) {
      cart = new Cart({ customer: req.user._id, items: [] });
    }

    // Single vendor check per MVP rule
    if (cart.vendor && cart.vendor.toString() !== food.vendor.toString() && cart.items.length > 0) {
      if (replaceVendor) {
        cart.items = [];
        cart.appliedCoupon = undefined;
      } else {
        return sendError(res, 'Your cart currently has items from another kitchen. Please complete or clear the current cart first.', 400, {
          isVendorConflict: true,
          currentVendor: cart.vendor,
          newVendor: food.vendor
        });
      }
    }

    cart.vendor = food.vendor;
    if (deliveryStation) cart.deliveryStation = deliveryStation;
    if (deliveryStationName) cart.deliveryStationName = deliveryStationName;
    if (boardingStation) cart.boardingStation = boardingStation;
    if (destinationStation) cart.destinationStation = destinationStation;
    if (coach) cart.coach = coach;
    if (seat) cart.seat = seat;
    if (passengerName) cart.passengerName = passengerName;
    if (passengerPhone) cart.passengerPhone = passengerPhone;
    if (trainNumber) cart.trainNumber = trainNumber;
    if (trainName) cart.trainName = trainName;
    if (journeyDate) cart.journeyDate = new Date(journeyDate);

    const dChargePaise = food.deliveryChargePaise !== undefined
      ? food.deliveryChargePaise
      : (food.deliveryCharge ? Math.round(food.deliveryCharge * 100) : 0);

    const unitMrp = food.pricePaise || (food.price ? Math.round(food.price * 100) : 0);
    const unitSelling = food.discountPricePaise || food.pricePaise || unitMrp;
    const effectiveMrp = Math.max(unitMrp, unitSelling);

    const existingIndex = cart.items.findIndex(i => i.foodItem.toString() === foodItemId);
    if (existingIndex > -1) {
      cart.items[existingIndex].quantity += quantity;
      cart.items[existingIndex].pricePaise = unitSelling;
      cart.items[existingIndex].mrpPaise = effectiveMrp;
      cart.items[existingIndex].deliveryCharge = dChargePaise / 100;
      cart.items[existingIndex].deliveryChargePaise = dChargePaise;
      if (specialInstructions) cart.items[existingIndex].specialInstructions = specialInstructions;
    } else {
      cart.items.push({
        foodItem: food._id,
        quantity,
        pricePaise: unitSelling,
        mrpPaise: effectiveMrp,
        deliveryCharge: dChargePaise / 100,
        deliveryChargePaise: dChargePaise,
        specialInstructions: specialInstructions || ''
      });
    }

    await cart.save();
    const populated = await Cart.findById(cart._id).populate('items.foodItem').populate('vendor');
    return sendSuccess(res, populated, 'Item added to cart.');
  } catch (err) {
    next(err);
  }
}

export async function updateCartItem(req, res, next) {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    const cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) return sendError(res, 'Cart not found', 404);

    if (quantity <= 0) {
      cart.items = cart.items.filter(i => i._id.toString() !== itemId);
    } else {
      const item = cart.items.find(i => i._id.toString() === itemId);
      if (item) item.quantity = quantity;
    }

    if (cart.items.length === 0) {
      cart.vendor = undefined;
    }

    await cart.save();
    const populated = await Cart.findById(cart._id).populate('items.foodItem').populate('vendor');
    return sendSuccess(res, populated);
  } catch (err) {
    next(err);
  }
}

export async function removeCartItem(req, res, next) {
  try {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) return sendError(res, 'Cart not found', 404);

    cart.items = cart.items.filter(
      (i) => i._id.toString() !== itemId && i.foodItem?.toString() !== itemId
    );
    if (cart.items.length === 0) {
      cart.vendor = undefined;
      cart.appliedCoupon = undefined;
    }

    await cart.save();
    const populated = await Cart.findById(cart._id).populate('items.foodItem').populate('vendor');
    return sendSuccess(res, populated, 'Item removed from cart.');
  } catch (err) {
    next(err);
  }
}

export async function clearCart(req, res, next) {
  try {
    await Cart.findOneAndUpdate(
      { customer: req.user._id },
      { items: [], vendor: undefined, appliedCoupon: undefined }
    );
    return sendSuccess(res, null, 'Cart cleared.');
  } catch (err) {
    next(err);
  }
}

// Support Tickets
export async function getTickets(req, res, next) {
  try {
    const tickets = await SupportTicket.find({ raisedBy: req.user._id })
      .populate('order', 'orderNumber trainNumber trainName deliveryStation')
      .sort({ createdAt: -1 });
    return sendSuccess(res, tickets);
  } catch (err) {
    next(err);
  }
}

export async function createTicket(req, res, next) {
  try {
    const { category, subject, description, orderId } = req.body;
    if (!category || !subject || !description) {
      return sendError(res, 'Category, subject, and description are required.', 400);
    }

    const ticketNumber = `TKT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const ticket = await SupportTicket.create({
      ticketNumber,
      raisedBy: req.user._id,
      role: 'CUSTOMER',
      order: orderId || undefined,
      category,
      subject,
      description,
      status: 'OPEN',
      priority: 'HIGH'
    });

    const populatedTicket = await SupportTicket.findById(ticket._id)
      .populate('raisedBy', 'name phone email role profilePhoto')
      .populate('order', 'orderNumber trainNumber trainName deliveryStation coach seat');

    broadcastEvent('ticket_created', populatedTicket || ticket);
    broadcastEvent('customer_complaint_created', populatedTicket || ticket);

    return sendSuccess(res, populatedTicket || ticket, 'Support ticket submitted successfully.', 201);
  } catch (err) {
    next(err);
  }
}

// Coupons
export async function getCoupons(req, res, next) {
  try {
    let coupons = await Coupon.find({ isActive: true });
    if (coupons.length === 0) {
      const defaultCoupons = [
        {
          code: 'JAIN10',
          discountType: 'PERCENTAGE',
          discountValue: 10,
          maxDiscountPaise: 10000,
          minOrderPaise: 15000,
          validFrom: new Date(),
          validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          isActive: true
        },
        {
          code: 'SATVIK50',
          discountType: 'FLAT',
          discountValue: 50,
          minOrderPaise: 25000,
          validFrom: new Date(),
          validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          isActive: true
        },
        {
          code: 'FIRSTTRAIN',
          discountType: 'PERCENTAGE',
          discountValue: 15,
          maxDiscountPaise: 15000,
          minOrderPaise: 20000,
          validFrom: new Date(),
          validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          isActive: true
        },
        {
          code: 'PUREJAIN',
          discountType: 'FLAT',
          discountValue: 75,
          minOrderPaise: 35000,
          validFrom: new Date(),
          validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          isActive: true
        }
      ];
      try {
        await Coupon.insertMany(defaultCoupons);
        coupons = await Coupon.find({ isActive: true });
      } catch (seedErr) {
        // ignore duplicate
      }
    }
    return sendSuccess(res, coupons);
  } catch (err) {
    next(err);
  }
}

export async function applyCartCoupon(req, res, next) {
  try {
    const { code } = req.body;
    if (!code) return sendError(res, 'Coupon code is required.', 400);

    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true });
    if (!coupon) return sendError(res, 'Invalid or expired coupon code.', 400);

    const cart = await Cart.findOne({ customer: req.user._id }).populate('items.foodItem');
    if (!cart || cart.items.length === 0) return sendError(res, 'Cart is empty.', 400);

    const subtotalPaise = cart.items.reduce((sum, i) => sum + (i.pricePaise * i.quantity), 0);
    if (coupon.minOrderPaise && subtotalPaise < coupon.minOrderPaise) {
      return sendError(res, `Minimum order amount for this coupon is ₹${(coupon.minOrderPaise / 100).toFixed(0)}.`, 400);
    }

    let discountPaise = 0;
    if (coupon.discountType === 'PERCENTAGE') {
      discountPaise = Math.round((subtotalPaise * coupon.discountValue) / 100);
      if (coupon.maxDiscountPaise && discountPaise > coupon.maxDiscountPaise) {
        discountPaise = coupon.maxDiscountPaise;
      }
    } else {
      discountPaise = coupon.discountValue * 100;
    }

    cart.appliedCoupon = {
      code: coupon.code,
      discountPaise: Math.min(discountPaise, subtotalPaise)
    };
    await cart.save();

    const populated = await Cart.findById(cart._id).populate('items.foodItem').populate('vendor');
    return sendSuccess(res, { cart: populated, coupon }, `Coupon ${coupon.code} applied successfully!`);
  } catch (err) {
    next(err);
  }
}

export async function removeCartCoupon(req, res, next) {
  try {
    const cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) return sendError(res, 'Cart not found', 404);
    cart.appliedCoupon = undefined;
    await cart.save();
    const populated = await Cart.findById(cart._id).populate('items.foodItem').populate('vendor');
    return sendSuccess(res, populated, 'Coupon removed.');
  } catch (err) {
    next(err);
  }
}

// Favorites
export async function getFavorites(req, res, next) {
  try {
    const profile = await CustomerProfile.findOne({ user: req.user._id }).populate({
      path: 'favoriteFoods',
      populate: { path: 'vendor', select: 'kitchenName deliveryStations' }
    });
    return sendSuccess(res, profile?.favoriteFoods || []);
  } catch (err) {
    next(err);
  }
}

export async function toggleFavorite(req, res, next) {
  try {
    const { foodId } = req.params;
    let profile = await CustomerProfile.findOne({ user: req.user._id });
    if (!profile) profile = new CustomerProfile({ user: req.user._id, favoriteFoods: [] });

    const exists = profile.favoriteFoods.some(id => id.toString() === foodId);
    if (exists) {
      profile.favoriteFoods = profile.favoriteFoods.filter(id => id.toString() !== foodId);
    } else {
      profile.favoriteFoods.push(foodId);
    }
    await profile.save();
    return sendSuccess(res, { isFavorite: !exists }, exists ? 'Removed from favorites' : 'Added to favorites');
  } catch (err) {
    next(err);
  }
}

// Notifications
export async function getNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 });
    return sendSuccess(res, notifications);
  } catch (err) {
    next(err);
  }
}

// Public: Food Partners (Verified Jain Kitchens)
export async function getFoodPartners(req, res, next) {
  try {
    const vendors = await Vendor.find({ status: 'APPROVED' })
      .select('kitchenName fssaiLicense deliveryStations address rating jainFoodDeclaration operatingHours');
    return sendSuccess(res, vendors);
  } catch (err) {
    next(err);
  }
}

// Public: Partner Inquiry Submission
export async function submitPartnerInquiry(req, res, next) {
  try {
    const { partnerType, name, phone, city, stationCode, kitchenOrVehicleDetails } = req.body;
    if (!name || !phone || !partnerType) {
      return sendError(res, 'Name, mobile number, and partner type are required.', 400);
    }

    return sendSuccess(res, {
      received: true,
      inquiryId: `INQ-${Date.now().toString().slice(-6)}`,
      partnerType,
      name,
      phone
    }, 'Thank you! Your partnership registration inquiry has been submitted. Our team will verify and contact you within 24 hours.', 201);
  } catch (err) {
    next(err);
  }
}

