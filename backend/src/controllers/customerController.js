import { CustomerProfile } from '../models/CustomerProfile.js';
import { DeliveryAddress } from '../models/DeliveryAddress.js';
import { FamilyMember } from '../models/FamilyMember.js';
import { Cart } from '../models/Cart.js';
import { FoodItem } from '../models/FoodItem.js';
import { Coupon } from '../models/Coupon.js';
import { Notification } from '../models/Notification.js';
import { SupportTicket } from '../models/SupportTicket.js';
import { User } from '../models/User.js';
import { Vendor } from '../models/Vendor.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { broadcastEvent } from '../utils/socket.js';

export async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    let profile = await CustomerProfile.findOne({ user: req.user._id })
      .populate('favoriteFoods')
      .populate('favoriteRestaurants', 'kitchenName logoUrl bannerUrl address rating estimatedDeliveryMinutes deliveryFeePaise');
    if (!profile) {
      profile = await CustomerProfile.create({ user: req.user._id });
    }
    const addresses = await DeliveryAddress.find({ customer: req.user._id }).sort({ isDefault: -1, updatedAt: -1 });
    return sendSuccess(res, { user, profile, addresses });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, email, dietaryPreferences, notificationPreferences, defaultLocation } = req.body;
    const user = await User.findById(req.user._id);
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    await user.save();

    let profile = await CustomerProfile.findOne({ user: req.user._id });
    if (!profile) profile = new CustomerProfile({ user: req.user._id });
    if (dietaryPreferences) profile.dietaryPreferences = dietaryPreferences;
    if (notificationPreferences) profile.notificationPreferences = notificationPreferences;
    if (defaultLocation) profile.defaultLocation = defaultLocation;
    await profile.save();

    return sendSuccess(res, { user, profile }, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
}

// Saved Delivery Addresses CRUD
export async function getAddresses(req, res, next) {
  try {
    const addresses = await DeliveryAddress.find({ customer: req.user._id }).sort({ isDefault: -1, updatedAt: -1 });
    return sendSuccess(res, addresses);
  } catch (err) {
    next(err);
  }
}

export async function createAddress(req, res, next) {
  try {
    const {
      label = 'Home',
      customLabel = '',
      recipientName,
      phone,
      street,
      apartment = '',
      landmark = '',
      locality,
      city,
      state = '',
      pincode,
      deliveryInstructions = '',
      coordinates,
      isDefault = false
    } = req.body;

    if (!street || !locality || !city || !pincode) {
      return sendError(res, 'Street address, locality, city, and PIN code are required.', 400);
    }

    const existingCount = await DeliveryAddress.countDocuments({ customer: req.user._id });
    const makeDefault = Boolean(isDefault) || existingCount === 0;

    if (makeDefault) {
      await DeliveryAddress.updateMany({ customer: req.user._id }, { isDefault: false });
    }

    const doc = {
      customer: req.user._id,
      label,
      customLabel,
      recipientName: recipientName || req.user.name || 'Customer',
      phone: phone || req.user.phone || '',
      street,
      apartment,
      landmark,
      locality,
      city,
      state,
      pincode,
      deliveryInstructions,
      isDefault: makeDefault
    };

    if (Array.isArray(coordinates) && coordinates.length === 2) {
      doc.location = { type: 'Point', coordinates: [Number(coordinates[0]), Number(coordinates[1])] };
    }

    const address = await DeliveryAddress.create(doc);

    await CustomerProfile.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { savedAddresses: address._id } },
      { upsert: true }
    );

    return sendSuccess(res, address, 'Delivery address saved successfully.', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateAddress(req, res, next) {
  try {
    const address = await DeliveryAddress.findOne({ _id: req.params.id, customer: req.user._id });
    if (!address) return sendError(res, 'Delivery address not found.', 404);

    const fields = [
      'label', 'customLabel', 'recipientName', 'phone', 'street', 'apartment',
      'landmark', 'locality', 'city', 'state', 'pincode', 'deliveryInstructions'
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) address[f] = req.body[f];
    }
    if (Array.isArray(req.body.coordinates) && req.body.coordinates.length === 2) {
      address.location = {
        type: 'Point',
        coordinates: [Number(req.body.coordinates[0]), Number(req.body.coordinates[1])]
      };
    }
    if (req.body.isDefault) {
      await DeliveryAddress.updateMany({ customer: req.user._id, _id: { $ne: address._id } }, { isDefault: false });
      address.isDefault = true;
    }

    await address.save();
    return sendSuccess(res, address, 'Delivery address updated successfully.');
  } catch (err) {
    next(err);
  }
}

export async function deleteAddress(req, res, next) {
  try {
    const deleted = await DeliveryAddress.findOneAndDelete({ _id: req.params.id, customer: req.user._id });
    if (!deleted) return sendError(res, 'Delivery address not found.', 404);

    if (deleted.isDefault) {
      const nextDefault = await DeliveryAddress.findOne({ customer: req.user._id }).sort({ updatedAt: -1 });
      if (nextDefault) {
        nextDefault.isDefault = true;
        await nextDefault.save();
      }
    }

    await CustomerProfile.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { savedAddresses: deleted._id } }
    );

    return sendSuccess(res, null, 'Delivery address deleted.');
  } catch (err) {
    next(err);
  }
}

export async function setDefaultAddress(req, res, next) {
  try {
    const address = await DeliveryAddress.findOne({ _id: req.params.id, customer: req.user._id });
    if (!address) return sendError(res, 'Delivery address not found.', 404);

    await DeliveryAddress.updateMany({ customer: req.user._id }, { isDefault: false });
    address.isDefault = true;
    await address.save();

    return sendSuccess(res, address, 'Default delivery address updated.');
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
    const { name, age, gender, phone, foodPreference } = req.body;
    if (!name) return sendError(res, 'Member name is required.', 400);

    const member = await FamilyMember.create({
      customer: req.user._id,
      name,
      age,
      gender,
      phone,
      foodPreference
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

// Cart Management
export async function getCart(req, res, next) {
  try {
    let cart = await Cart.findOne({ customer: req.user._id })
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes deliveryRadiusKm serviceCities servicePincodes')
      .populate('deliveryAddressId');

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
      deliveryAddressId,
      deliveryAddress,
      customizations = [],
      specialInstructions = '',
      replaceVendor = false
    } = req.body;

    const food = await FoodItem.findById(foodItemId);
    if (!food || !food.isAvailable) {
      return sendError(res, 'Food item is currently unavailable.', 400);
    }

    let cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) {
      cart = new Cart({ customer: req.user._id, items: [] });
    }

    if (cart.vendor && cart.vendor.toString() !== food.vendor.toString() && cart.items.length > 0) {
      if (replaceVendor) {
        cart.items = [];
        cart.appliedCoupon = undefined;
      } else {
        return sendError(
          res,
          'Your cart has items from another restaurant. Clear cart or confirm replacing items from the new restaurant.',
          400,
          {
            isVendorConflict: true,
            currentVendor: cart.vendor,
            newVendor: food.vendor
          }
        );
      }
    }

    cart.vendor = food.vendor;

    if (deliveryAddressId) {
      const addr = await DeliveryAddress.findOne({ _id: deliveryAddressId, customer: req.user._id });
      if (addr) {
        cart.deliveryAddressId = addr._id;
        cart.deliveryAddress = {
          label: addr.label,
          recipientName: addr.recipientName,
          phone: addr.phone,
          street: addr.street,
          apartment: addr.apartment,
          landmark: addr.landmark,
          locality: addr.locality,
          city: addr.city,
          state: addr.state,
          pincode: addr.pincode,
          deliveryInstructions: addr.deliveryInstructions,
          coordinates: addr.location?.coordinates
        };
      }
    } else if (deliveryAddress && typeof deliveryAddress === 'object') {
      cart.deliveryAddress = deliveryAddress;
    }

    const baseSelling = food.discountPricePaise || food.pricePaise;
    const custExtra = Array.isArray(customizations)
      ? customizations.reduce((s, c) => s + Math.max(0, Number(c.extraPricePaise || 0)), 0)
      : 0;
    const effectiveUnitPrice = baseSelling + custExtra;

    const customKey = JSON.stringify(customizations || []);
    const existingIndex = cart.items.findIndex(
      (i) => i.foodItem.toString() === foodItemId && JSON.stringify(i.customizations || []) === customKey
    );

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity += Number(quantity) || 1;
      cart.items[existingIndex].pricePaise = effectiveUnitPrice;
      if (specialInstructions) cart.items[existingIndex].specialInstructions = specialInstructions;
    } else {
      cart.items.push({
        foodItem: food._id,
        name: food.name,
        image: food.images?.[0] || '',
        quantity: Number(quantity) || 1,
        pricePaise: effectiveUnitPrice,
        customizations: Array.isArray(customizations) ? customizations : [],
        specialInstructions
      });
    }

    await cart.save();
    const populated = await Cart.findById(cart._id)
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes deliveryRadiusKm serviceCities servicePincodes')
      .populate('deliveryAddressId');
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

    if (Number(quantity) <= 0) {
      cart.items = cart.items.filter((i) => i._id.toString() !== itemId && i.foodItem?.toString() !== itemId);
    } else {
      const item = cart.items.find((i) => i._id.toString() === itemId || i.foodItem?.toString() === itemId);
      if (item) item.quantity = Number(quantity);
    }

    if (cart.items.length === 0) {
      cart.vendor = undefined;
      cart.appliedCoupon = undefined;
    }

    await cart.save();
    const populated = await Cart.findById(cart._id)
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes deliveryRadiusKm serviceCities servicePincodes');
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

    cart.items = cart.items.filter((i) => i._id.toString() !== itemId && i.foodItem?.toString() !== itemId);
    if (cart.items.length === 0) {
      cart.vendor = undefined;
      cart.appliedCoupon = undefined;
    }

    await cart.save();
    const populated = await Cart.findById(cart._id)
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes deliveryRadiusKm serviceCities servicePincodes');
    return sendSuccess(res, populated, 'Item removed from cart.');
  } catch (err) {
    next(err);
  }
}

export async function setCartAddress(req, res, next) {
  try {
    const { deliveryAddressId, deliveryAddress } = req.body;
    let cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) cart = new Cart({ customer: req.user._id, items: [] });

    if (deliveryAddressId) {
      const addr = await DeliveryAddress.findOne({ _id: deliveryAddressId, customer: req.user._id });
      if (!addr) return sendError(res, 'Selected address not found.', 404);
      cart.deliveryAddressId = addr._id;
      cart.deliveryAddress = {
        label: addr.label,
        recipientName: addr.recipientName,
        phone: addr.phone,
        street: addr.street,
        apartment: addr.apartment,
        landmark: addr.landmark,
        locality: addr.locality,
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
        deliveryInstructions: addr.deliveryInstructions,
        coordinates: addr.location?.coordinates
      };
    } else if (deliveryAddress) {
      cart.deliveryAddress = deliveryAddress;
    }

    await cart.save();
    return sendSuccess(res, cart, 'Delivery address updated on cart.');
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
      .populate('order', 'orderNumber deliveryAddress orderStatus')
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
      .populate('order', 'orderNumber deliveryAddress orderStatus');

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
          code: 'NOODLEFIRST',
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

    const subtotalPaise = cart.items.reduce((sum, i) => sum + i.pricePaise * i.quantity, 0);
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

    const populated = await Cart.findById(cart._id)
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes');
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
    const populated = await Cart.findById(cart._id)
      .populate('items.foodItem')
      .populate('vendor', 'kitchenName logoUrl address rating operatingHours deliveryFeePaise minOrderPaise freeDeliveryAbovePaise estimatedDeliveryMinutes');
    return sendSuccess(res, populated, 'Coupon removed.');
  } catch (err) {
    next(err);
  }
}

// Favorites (Dishes & Restaurants)
export async function getFavorites(req, res, next) {
  try {
    const profile = await CustomerProfile.findOne({ user: req.user._id })
      .populate({
        path: 'favoriteFoods',
        populate: { path: 'vendor', select: 'kitchenName logoUrl address rating estimatedDeliveryMinutes deliveryFeePaise' }
      })
      .populate('favoriteRestaurants', 'kitchenName logoUrl bannerUrl address rating cuisines estimatedDeliveryMinutes deliveryFeePaise operatingHours');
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

    const exists = profile.favoriteFoods.some((id) => id.toString() === foodId);
    if (exists) {
      profile.favoriteFoods = profile.favoriteFoods.filter((id) => id.toString() !== foodId);
    } else {
      profile.favoriteFoods.push(foodId);
    }
    await profile.save();
    return sendSuccess(res, { isFavorite: !exists }, exists ? 'Removed from favorites' : 'Added to favorites');
  } catch (err) {
    next(err);
  }
}

export async function getFavoriteRestaurants(req, res, next) {
  try {
    const profile = await CustomerProfile.findOne({ user: req.user._id })
      .populate('favoriteRestaurants', 'kitchenName logoUrl bannerUrl address rating cuisines estimatedDeliveryMinutes deliveryFeePaise operatingHours jainClassification jainFoodDeclaration');
    return sendSuccess(res, profile?.favoriteRestaurants || []);
  } catch (err) {
    next(err);
  }
}

export async function toggleFavoriteRestaurant(req, res, next) {
  try {
    const { vendorId } = req.params;
    let profile = await CustomerProfile.findOne({ user: req.user._id });
    if (!profile) profile = new CustomerProfile({ user: req.user._id, favoriteRestaurants: [] });

    const exists = profile.favoriteRestaurants.some((id) => id.toString() === vendorId);
    if (exists) {
      profile.favoriteRestaurants = profile.favoriteRestaurants.filter((id) => id.toString() !== vendorId);
    } else {
      profile.favoriteRestaurants.push(vendorId);
    }
    await profile.save();
    return sendSuccess(res, { isFavorite: !exists }, exists ? 'Restaurant removed from favorites' : 'Restaurant added to favorites');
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

// Public: Food Partners (Verified Jain Kitchens / Restaurants)
export async function getFoodPartners(req, res, next) {
  try {
    const vendors = await Vendor.find({ status: 'APPROVED' })
      .select('kitchenName logoUrl bannerUrl cuisines description fssaiLicense serviceCities servicePincodes address rating jainFoodDeclaration jainClassification operatingHours estimatedDeliveryMinutes deliveryFeePaise minOrderPaise');
    return sendSuccess(res, vendors);
  } catch (err) {
    next(err);
  }
}

// Public: Partner Inquiry Submission
export async function submitPartnerInquiry(req, res, next) {
  try {
    const { partnerType, name, phone, city, locality, pincode, kitchenOrVehicleDetails } = req.body;
    if (!name || !phone || !partnerType) {
      return sendError(res, 'Name, mobile number, and partner type are required.', 400);
    }

    return sendSuccess(
      res,
      {
        received: true,
        inquiryId: `INQ-${Date.now().toString().slice(-6)}`,
        partnerType,
        name,
        phone,
        city,
        locality,
        pincode,
        kitchenOrVehicleDetails
      },
      'Thank you! Your partnership registration inquiry has been submitted. Our team will verify and contact you within 24 hours.',
      201
    );
  } catch (err) {
    next(err);
  }
}
