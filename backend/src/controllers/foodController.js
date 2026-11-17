import { FoodCategory } from '../models/FoodCategory.js';
import { FoodItem } from '../models/FoodItem.js';
import { Vendor } from '../models/Vendor.js';
import { Review } from '../models/Review.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

export async function getCategories(req, res, next) {
  try {
    const categories = await FoodCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    return sendSuccess(res, categories);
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

    // If stationCode specified, only get items from approved vendors serving this station
    if (stationCode) {
      const eligibleVendors = await Vendor.find({
        deliveryStations: stationCode.toUpperCase(),
        status: 'APPROVED',
        'operatingHours.isOpen': true
      }).select('_id');
      const vendorIds = eligibleVendors.map(v => v._id);
      query.vendor = { $in: vendorIds };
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

    const approvedVendors = await Vendor.find({
      deliveryStations: stationCode.toUpperCase(),
      status: 'APPROVED',
      'operatingHours.isOpen': true
    });

    const vendorIds = approvedVendors.map(v => v._id);

    const foodItems = await FoodItem.find({
      vendor: { $in: vendorIds },
      isAvailable: true,
      approvalStatus: 'APPROVED'
    })
      .populate('category', 'name slug')
      .populate('vendor', 'kitchenName address rating cookingCapacity')
      .sort({ 'rating.average': -1 });

    return sendSuccess(res, {
      stationCode: stationCode.toUpperCase(),
      vendorCount: approvedVendors.length,
      vendors: approvedVendors,
      items: foodItems
    });
  } catch (err) {
    next(err);
  }
}

