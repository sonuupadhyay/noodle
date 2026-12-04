import mongoose from 'mongoose';
import { FoodCategory } from '../models/FoodCategory.js';
import { FoodItem } from '../models/FoodItem.js';
import { Vendor } from '../models/Vendor.js';
import { Review } from '../models/Review.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

export async function getCategories(req, res, next) {
  try {
    let categories = await FoodCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    if (!categories || categories.length === 0) {
      const defaults = [
        { name: 'Thalis & Combos', slug: 'jain-thali', description: 'Complete wholesome meal boxes and value combos', sortOrder: 1 },
        { name: 'Breakfast', slug: 'breakfast', description: 'Fresh morning poha, upma, parathas, dosa and chai', sortOrder: 2 },
        { name: 'Lunch', slug: 'lunch', description: 'Hearty midday curries, breads, rice bowls and meals', sortOrder: 3 },
        { name: 'Dinner', slug: 'dinner', description: 'Chef-special evening meals and family platters', sortOrder: 4 },
        { name: 'Biryani & Bowls', slug: 'mini-meal', description: 'Aromatic biryanis, pulao and single-person bowls', sortOrder: 5 },
        { name: 'Snacks & Chaat', slug: 'snacks-farsan', description: 'Crispy samosas, chaat, sandwiches and street bites', sortOrder: 6 },
        { name: 'Sweets & Desserts', slug: 'sweets', description: 'Traditional mithai, brownies, pastries and ice cream', sortOrder: 7 },
        { name: 'Pizza & Fast Food', slug: 'fasting-food', description: 'Stone-baked pizzas, burgers, pastas and wraps', sortOrder: 8 },
        { name: 'Beverages & Shakes', slug: 'beverages-milk', description: 'Cold coffee, thick shakes, masala chaas and fresh juices', sortOrder: 9 }
      ];
      await FoodCategory.insertMany(defaults);
      categories = await FoodCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    }
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, description = '', imageUrl = '', sortOrder = 0 } = req.body;
    if (!name || !name.trim()) {
      return sendError(res, 'Category name is required', 400);
    }
    const cleanName = name.trim();
    let baseSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!baseSlug) baseSlug = `cat-${Date.now()}`;

    let slug = baseSlug;
    let counter = 1;
    while (await FoodCategory.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const category = await FoodCategory.create({
      name: cleanName,
      slug,
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      sortOrder: Number(sortOrder) || 0,
      isActive: true
    });

    return sendSuccess(res, category, 'Food category created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, imageUrl, sortOrder, isActive } = req.body;
    const category = await FoodCategory.findById(id);
    if (!category) {
      return sendError(res, 'Category not found', 404);
    }

    if (name && name.trim()) {
      category.name = name.trim();
      let baseSlug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (baseSlug && baseSlug !== category.slug) {
        let slug = baseSlug;
        let counter = 1;
        while (await FoodCategory.findOne({ slug, _id: { $ne: id } })) {
          slug = `${baseSlug}-${counter}`;
          counter++;
        }
        category.slug = slug;
      }
    }
    if (description !== undefined) category.description = description;
    if (imageUrl !== undefined) category.imageUrl = imageUrl;
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder) || 0;
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();
    return sendSuccess(res, category, 'Food category updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const category = await FoodCategory.findById(id);
    if (!category) {
      return sendError(res, 'Category not found', 404);
    }

    const dishesCount = await FoodItem.countDocuments({ category: id });
    if (dishesCount > 0) {
      category.isActive = false;
      await category.save();
      return sendSuccess(res, { deactivated: true, dishesCount }, 'Category deactivated because it has active dishes');
    }

    await FoodCategory.findByIdAndDelete(id);
    return sendSuccess(res, { id }, 'Category deleted successfully');
  } catch (err) {
    next(err);
  }
}

export async function getFoodItems(req, res, next) {
  try {
    const { category, vendorId, mealType, jainTag, maxPrice, search, featured, city, pincode } = req.query;
    const query = { isAvailable: true, approvalStatus: 'APPROVED' };

    if (category) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        query.category = category;
      } else {
        const cat = await FoodCategory.findOne({ slug: category.toLowerCase() });
        if (cat) query.category = cat._id;
      }
    }

    if (vendorId && mongoose.Types.ObjectId.isValid(vendorId)) {
      query.vendor = vendorId;
    } else if (city || pincode) {
      const vFilter = { status: 'APPROVED' };
      const ors = [];
      if (city) {
        const rx = new RegExp(`^${String(city).trim()}$`, 'i');
        ors.push({ 'address.city': rx }, { serviceCities: rx });
      }
      if (pincode) {
        const pin = String(pincode).trim();
        ors.push({ 'address.pincode': pin }, { servicePincodes: pin });
      }
      if (ors.length > 0) vFilter.$or = ors;
      const eligibleVendors = await Vendor.find(vFilter).select('_id');
      query.vendor = { $in: eligibleVendors.map((v) => v._id) };
    }

    if (mealType && mealType !== 'ALL') {
      query.mealTypes = mealType.toUpperCase();
    }

    if (jainTag === 'pureJain') query['jainTags.pureJain'] = true;
    if (jainTag === 'noOnion') query['jainTags.noOnion'] = true;
    if (jainTag === 'noGarlic') query['jainTags.noGarlic'] = true;
    if (jainTag === 'noRootVeg') query['jainTags.noRootVeg'] = true;
    if (jainTag === 'satvik') query['jainTags.satvikPrepared'] = true;

    if (maxPrice) {
      query.pricePaise = { $lte: parseInt(maxPrice, 10) * 100 };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    const items = await FoodItem.find(query)
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating estimatedDeliveryMinutes deliveryFeePaise minOrderPaise operatingHours jainClassification jainFoodDeclaration')
      .sort({ isBestseller: -1, isFeatured: -1, 'rating.average': -1 });

    return sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
}

export async function getFoodItemDetail(req, res, next) {
  try {
    const item = await FoodItem.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating ownerName fssaiLicense jainFoodDeclaration operatingHours estimatedDeliveryMinutes deliveryFeePaise');

    if (!item) return sendError(res, 'Food item not found', 404);

    const reviews = await Review.find({ foodItem: item._id, moderationStatus: { $ne: 'HIDDEN' } })
      .populate('customer', 'name')
      .limit(10);

    return sendSuccess(res, { item, reviews });
  } catch (err) {
    next(err);
  }
}

export async function getFoodRecommendations(req, res, next) {
  try {
    const { cartFoodIds, city, pincode, vendorId, limit = 8 } = req.query;

    let excludedIds = [];
    if (cartFoodIds) {
      excludedIds = String(cartFoodIds)
        .split(',')
        .map((id) => id.trim())
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));
    }

    let cartCategories = [];
    let cartCategorySlugs = [];
    let cartVendorIds = [];

    if (excludedIds.length > 0) {
      const cartItems = await FoodItem.find({ _id: { $in: excludedIds } }).populate('category');
      cartItems.forEach((item) => {
        if (item.category) {
          cartCategories.push(item.category._id ? item.category._id.toString() : item.category.toString());
          if (item.category.slug) cartCategorySlugs.push(item.category.slug.toLowerCase());
          if (item.category.name) cartCategorySlugs.push(item.category.name.toLowerCase());
        }
        if (item.vendor) {
          cartVendorIds.push(item.vendor._id ? item.vendor._id.toString() : item.vendor.toString());
        }
      });
    }

    if (vendorId && mongoose.Types.ObjectId.isValid(vendorId) && !cartVendorIds.includes(vendorId)) {
      cartVendorIds.push(vendorId);
    }

    const categoryClusters = {
      sweets: ['sweets', 'desserts', 'mithai', 'beverages-milk'],
      thali: ['jain-thali', 'mini-meal', 'lunch', 'dinner'],
      breakfast: ['breakfast', 'snacks-farsan', 'beverages-milk'],
      snacks: ['snacks-farsan', 'breakfast', 'sweets', 'beverages-milk'],
      beverages: ['beverages-milk', 'sweets', 'snacks-farsan', 'breakfast']
    };

    const relatedSlugs = new Set();
    cartCategorySlugs.forEach((slug) => {
      relatedSlugs.add(slug);
      for (const [key, cluster] of Object.entries(categoryClusters)) {
        if (slug.includes(key) || cluster.includes(slug)) {
          cluster.forEach((s) => relatedSlugs.add(s));
        }
      }
    });

    const vendorQuery = { status: 'APPROVED', 'operatingHours.isOpen': true };
    if (city || pincode) {
      const ors = [];
      if (city) {
        const rx = new RegExp(`^${String(city).trim()}$`, 'i');
        ors.push({ 'address.city': rx }, { serviceCities: rx });
      }
      if (pincode) {
        const pin = String(pincode).trim();
        ors.push({ 'address.pincode': pin }, { servicePincodes: pin });
      }
      if (ors.length > 0) vendorQuery.$or = ors;
    }

    const approvedVendors = await Vendor.find(vendorQuery).select('_id');
    const approvedVendorIds = approvedVendors.map((v) => v._id);

    const baseQuery = {
      isAvailable: true,
      approvalStatus: 'APPROVED',
      ...(approvedVendorIds.length > 0 ? { vendor: { $in: approvedVendorIds } } : {})
    };
    if (excludedIds.length > 0) {
      baseQuery._id = { $nin: excludedIds };
    }

    const candidates = await FoodItem.find(baseQuery)
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating estimatedDeliveryMinutes deliveryFeePaise operatingHours')
      .lean();

    const scored = candidates.map((item) => {
      let score = 0;
      let matchReason = 'Pairs Well With Your Order';

      const itemCatId = item.category?._id ? item.category._id.toString() : String(item.category || '');
      const itemCatSlug = (item.category?.slug || '').toLowerCase();
      const itemVendorId = item.vendor?._id ? item.vendor._id.toString() : String(item.vendor || '');

      if (cartVendorIds.includes(itemVendorId)) {
        score += 500;
        matchReason = `From ${item.vendor?.kitchenName || 'same kitchen'}`;
      }
      if (cartCategories.includes(itemCatId)) {
        score += 300;
      } else if (Array.from(relatedSlugs).some((s) => itemCatSlug.includes(s))) {
        score += 200;
      }
      if (item.isBestseller) score += 100;
      if (item.isFeatured) score += 50;
      if (item.rating?.average) score += item.rating.average * 10;

      return { ...item, recommendationScore: score, matchReason };
    });

    scored.sort((a, b) => b.recommendationScore - a.recommendationScore || (b.rating?.average || 0) - (a.rating?.average || 0));

    return sendSuccess(res, scored.slice(0, parseInt(limit, 10) || 8), 'Recommendations retrieved successfully.');
  } catch (err) {
    next(err);
  }
}
