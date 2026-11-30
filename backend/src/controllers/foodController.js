import mongoose from 'mongoose';
import { FoodCategory } from '../models/FoodCategory.js';
import { FoodItem } from '../models/FoodItem.js';
import { Vendor } from '../models/Vendor.js';
import { Review } from '../models/Review.js';
import { Station } from '../models/Station.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

export async function getCategories(req, res, next) {
  try {
    let categories = await FoodCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    if (!categories || categories.length === 0) {
      // Auto-seed certified Jain Satvik default categories
      const defaults = [
        { name: 'Jain Thali', slug: 'jain-thali', description: 'Complete traditional pure Satvik meal boxes', sortOrder: 1 },
        { name: 'Breakfast', slug: 'breakfast', description: 'Fresh morning snacks, poha, upma and milk items', sortOrder: 2 },
        { name: 'Lunch', slug: 'lunch', description: 'Wholesome दोपहर ka भोजन', sortOrder: 3 },
        { name: 'Dinner', slug: 'dinner', description: 'Light satvik evening meals', sortOrder: 4 },
        { name: 'Mini Meal', slug: 'mini-meal', description: 'Single person portion meals', sortOrder: 5 },
        { name: 'Travel Snacks', slug: 'travel-snacks', description: 'Crispy mathri, khakhra, bhujia and travel bites', sortOrder: 6 },
        { name: 'Sweets', slug: 'sweets', description: 'Pure mawa and dry fruit sweets', sortOrder: 7 },
        { name: 'Fasting Food', slug: 'fasting-food', description: 'Tithi and vrat special food', sortOrder: 8 },
        { name: 'Beverages & Milk', slug: 'beverages-milk', description: 'Pure milk, lassi, badam milk and satvik drinks', sortOrder: 9 }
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

    // Check if dishes are attached to this category
    const dishesCount = await FoodItem.countDocuments({ category: id });
    if (dishesCount > 0) {
      // Soft-delete if dishes exist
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
    const { category, jainTag, maxPrice, search, featured, stationCode } = req.query;
    const query = { isAvailable: true, approvalStatus: 'APPROVED' };

    if (category) {
      const cat = await FoodCategory.findOne({ slug: category.toLowerCase() });
      if (cat) query.category = cat._id;
    }

    if (jainTag) {
      query.jainTags = jainTag;
    }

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

    // If stationCode specified, match items tagged with this station OR items from approved vendors serving this station
    if (stationCode) {
      const cleanStation = String(stationCode).trim();
      const upperStation = cleanStation.toUpperCase();

      let matchedStations = [];
      try {
        matchedStations = await Station.find({
          $or: [
            { stationCode: upperStation },
            { stationName: { $regex: cleanStation, $options: 'i' } },
            { city: { $regex: cleanStation, $options: 'i' } }
          ]
        }).select('stationCode stationName city');
      } catch (stnErr) {
        console.warn('Station lookup warning:', stnErr.message);
      }

      const allCodes = new Set([cleanStation, upperStation]);
      matchedStations.forEach(s => {
        if (s.stationCode) allCodes.add(s.stationCode.toUpperCase());
        if (s.stationName) allCodes.add(s.stationName.toUpperCase());
        if (s.city) allCodes.add(s.city.toUpperCase());
      });
      const codesList = Array.from(allCodes).filter(Boolean);
      const regexList = codesList.map(c => new RegExp(`^${c.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')}$`, 'i'));

      const eligibleVendors = await Vendor.find({
        deliveryStations: { $in: [...codesList, ...regexList] },
        status: 'APPROVED'
      }).select('_id');
      const vendorIds = eligibleVendors.map(v => v._id);

      const stationMatchConditions = [
        { deliveryStations: { $in: [...codesList, ...regexList] } },
        { vendor: { $in: vendorIds } }
      ];

      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: stationMatchConditions }];
        delete query.$or;
      } else {
        query.$or = stationMatchConditions;
      }
    }

    const items = await FoodItem.find(query)
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating deliveryStations')
      .sort({ isFeatured: -1, 'rating.average': -1 });

    return sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
}

export async function getFoodItemDetail(req, res, next) {
  try {
    const item = await FoodItem.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating ownerName fssaiNumber jainDeclaration');

    if (!item) return sendError(res, 'Food item not found', 404);

    const reviews = await Review.find({ foodItem: item._id, isVerified: true })
      .populate('customer', 'name')
      .limit(10);

    return sendSuccess(res, { item, reviews });
  } catch (err) {
    next(err);
  }
}

export async function getFoodAvailableAtStation(req, res, next) {
  try {
    const { stationCode } = req.query;
    if (!stationCode) return sendError(res, 'Station code required.', 400);

    const cleanStation = String(stationCode).trim();
    const upperStation = cleanStation.toUpperCase();

    const matchedStations = await Station.find({
      $or: [
        { stationCode: upperStation },
        { stationName: { $regex: cleanStation, $options: 'i' } },
        { city: { $regex: cleanStation, $options: 'i' } }
      ]
    }).select('stationCode');

    const allCodes = new Set([upperStation]);
    matchedStations.forEach(s => allCodes.add(s.stationCode.toUpperCase()));
    const codesList = Array.from(allCodes);

    const vendorIdsWithStationDishes = await FoodItem.find({
      deliveryStations: { $in: codesList },
      isAvailable: true,
      approvalStatus: 'APPROVED'
    }).distinct('vendor');

    const approvedVendors = await Vendor.find({
      $or: [
        { deliveryStations: { $in: codesList } },
        { _id: { $in: vendorIdsWithStationDishes } }
      ],
      status: 'APPROVED'
    });

    const vendorIds = approvedVendors.map(v => v._id);

    const foodItems = await FoodItem.find({
      isAvailable: true,
      approvalStatus: 'APPROVED',
      $or: [
        { deliveryStations: { $in: codesList } },
        { vendor: { $in: vendorIds }, $or: [{ deliveryStations: { $exists: false } }, { deliveryStations: { $size: 0 } }] }
      ]
    })
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating cookingCapacity deliveryStations')
      .sort({ 'rating.average': -1 });

    return sendSuccess(res, {
      stationCode: upperStation,
      matchedStations: codesList,
      vendorCount: approvedVendors.length,
      vendors: approvedVendors,
      items: foodItems
    });
  } catch (err) {
    next(err);
  }
}

export async function getFoodRecommendations(req, res, next) {
  try {
    const { cartFoodIds, stationCode, vendorId, limit = 8 } = req.query;

    // 1. Parse excluded cart IDs
    let excludedIds = [];
    if (cartFoodIds) {
      excludedIds = String(cartFoodIds)
        .split(',')
        .map(id => id.trim())
        .filter(id => mongoose.Types.ObjectId.isValid(id))
        .map(id => new mongoose.Types.ObjectId(id));
    }

    // 2. Fetch cart items to extract categories and vendor IDs
    let cartCategories = [];
    let cartCategorySlugs = [];
    let cartVendorIds = [];

    if (excludedIds.length > 0) {
      const cartItems = await FoodItem.find({ _id: { $in: excludedIds } }).populate('category');
      cartItems.forEach(item => {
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

    // 3. Related categories cluster mapping
    const categoryClusters = {
      sweets: ['sweets', 'desserts', 'shrikhand', 'mithai', 'beverages-milk', 'beverages', 'dairy'],
      desserts: ['sweets', 'desserts', 'shrikhand', 'mithai', 'beverages-milk', 'beverages', 'dairy'],
      thalis: ['jain-thali', 'chandresh-jain-special-thali', 'manoj-kitchen', 'mini-meal', 'lunch', 'dinner'],
      'jain-thali': ['jain-thali', 'mini-meal', 'lunch', 'dinner', 'chandresh-jain-special-thali', 'manoj-kitchen'],
      'mini-meal': ['mini-meal', 'jain-thali', 'lunch', 'dinner'],
      breakfast: ['breakfast', 'travel-snacks', 'beverages-milk', 'mini-meal'],
      'travel-snacks': ['travel-snacks', 'breakfast', 'sweets', 'beverages-milk'],
      'beverages-milk': ['beverages-milk', 'sweets', 'travel-snacks', 'breakfast']
    };

    const relatedSlugs = new Set();
    cartCategorySlugs.forEach(slug => {
      relatedSlugs.add(slug);
      for (const [key, cluster] of Object.entries(categoryClusters)) {
        if (slug.includes(key) || cluster.includes(slug)) {
          cluster.forEach(s => relatedSlugs.add(s));
        }
      }
    });

    // 4. Approved & Active Vendors lookup
    const approvedActiveVendors = await Vendor.find({
      status: 'APPROVED',
      isAvailable: { $ne: false }
    }).select('_id deliveryStations');
    const approvedVendorIds = approvedActiveVendors.map(v => v._id);

    // 5. Station filtering
    let stationMatchConditions = null;
    if (stationCode) {
      const cleanStation = String(stationCode).trim();
      const upperStation = cleanStation.toUpperCase();

      let matchedStations = [];
      try {
        matchedStations = await Station.find({
          $or: [
            { stationCode: upperStation },
            { stationName: { $regex: cleanStation, $options: 'i' } },
            { city: { $regex: cleanStation, $options: 'i' } }
          ]
        }).select('stationCode stationName city');
      } catch (stnErr) {
        console.warn('Station lookup warning:', stnErr.message);
      }

      const allCodes = new Set([cleanStation, upperStation]);
      matchedStations.forEach(s => {
        if (s.stationCode) allCodes.add(s.stationCode.toUpperCase());
        if (s.stationName) allCodes.add(s.stationName.toUpperCase());
        if (s.city) allCodes.add(s.city.toUpperCase());
      });
      const codesList = Array.from(allCodes).filter(Boolean);
      const regexList = codesList.map(c => new RegExp(`^${c.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')}$`, 'i'));

      const eligibleVendorIds = approvedActiveVendors
        .filter(v => (v.deliveryStations || []).some(stn => codesList.includes(stn.toUpperCase())))
        .map(v => v._id);

      stationMatchConditions = [
        { deliveryStations: { $in: [...codesList, ...regexList] } },
        { vendor: { $in: eligibleVendorIds } }
      ];
    }

    // 6. Build base query
    const baseQuery = {
      isAvailable: true,
      approvalStatus: 'APPROVED',
      vendor: { $in: approvedVendorIds }
    };
    if (excludedIds.length > 0) {
      baseQuery._id = { $nin: excludedIds };
    }
    if (stationMatchConditions) {
      baseQuery.$or = stationMatchConditions;
    }

    let candidates = await FoodItem.find(baseQuery)
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating deliveryStations isAvailable')
      .lean();

    // Fallback if station-specific yields 0 (e.g. general station browse)
    if (candidates.length === 0 && stationMatchConditions) {
      const fallbackQuery = {
        isAvailable: true,
        approvalStatus: 'APPROVED',
        vendor: { $in: approvedVendorIds }
      };
      if (excludedIds.length > 0) {
        fallbackQuery._id = { $nin: excludedIds };
      }
      candidates = await FoodItem.find(fallbackQuery)
        .populate('category', 'name slug')
        .populate('vendor', 'kitchenName address rating deliveryStations isAvailable')
        .lean();
    }

    // Ultimate fallback: if candidates is still 0, include all available approved items
    if (candidates.length === 0) {
      const ultimateQuery = {
        isAvailable: true,
        approvalStatus: 'APPROVED'
      };
      if (excludedIds.length > 0) {
        const remainingCount = await FoodItem.countDocuments({
          isAvailable: true,
          approvalStatus: 'APPROVED',
          _id: { $nin: excludedIds }
        });
        if (remainingCount > 0) {
          ultimateQuery._id = { $nin: excludedIds };
        }
      }
      candidates = await FoodItem.find(ultimateQuery)
        .populate('category', 'name slug')
        .populate('vendor', 'kitchenName address rating deliveryStations isAvailable')
        .lean();
    }

    // 7. Multi-Tier Ranking Algorithm:
    // Priority 1: Same food category (+1000)
    // Priority 2: Related food categories (+500)
    // Priority 3: Same vendor's other foods (+250)
    // Priority 4: Featured / Rating (+50)
    const scored = candidates.map(item => {
      let score = 0;
      let matchReason = 'You May Also Like';

      const itemCatId = item.category?._id ? item.category._id.toString() : (item.category ? item.category.toString() : '');
      const itemCatSlug = (item.category?.slug || '').toLowerCase();
      const itemCatName = (item.category?.name || '').toLowerCase();
      const itemVendorId = item.vendor?._id ? item.vendor._id.toString() : (item.vendor ? item.vendor.toString() : '');

      const isSameCategory = cartCategories.includes(itemCatId);
      const isRelatedCategory = Array.from(relatedSlugs).some(s => itemCatSlug.includes(s) || itemCatName.includes(s));
      const isSameVendor = cartVendorIds.includes(itemVendorId);

      if (isSameCategory) {
        score += 1000;
        matchReason = `More in ${item.category?.name || 'this category'}`;
      } else if (isRelatedCategory) {
        score += 500;
        matchReason = 'Pairs well with your meal';
      }

      if (isSameVendor) {
        score += 250;
        if (!isSameCategory && !isRelatedCategory) {
          matchReason = `Also from ${item.vendor?.kitchenName || 'same kitchen'}`;
        }
      }

      if (item.isFeatured) score += 50;
      if (item.rating?.average) score += item.rating.average * 10;

      return {
        ...item,
        recommendationScore: score,
        matchReason
      };
    });

    // Sort descending by score, then highest rating
    scored.sort((a, b) => b.recommendationScore - a.recommendationScore || (b.rating?.average || 0) - (a.rating?.average || 0));

    const maxLimit = parseInt(limit, 10) || 8;
    const finalItems = scored.slice(0, maxLimit);

    return sendSuccess(res, finalItems, 'Recommendations retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

