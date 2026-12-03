import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { FoodItem } from '../models/FoodItem.js';
import { FoodCategory } from '../models/FoodCategory.js';
import { Review } from '../models/Review.js';
import { Coupon } from '../models/Coupon.js';
import { JainCertification } from '../models/JainCertification.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { calculateDistanceKm } from '../utils/helpers.js';

function parseCoord(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function formatRestaurantSummary(vendor, { lat = null, lng = null, city = '', pincode = '', locality = '', itemCount = null, minPricePaise = null, maxPricePaise = null } = {}) {
  const vendorCoords = vendor.address?.location?.coordinates;
  let distanceKm = null;
  if (lat !== null && lng !== null && Array.isArray(vendorCoords) && vendorCoords.length === 2) {
    distanceKm = calculateDistanceKm(lat, lng, vendorCoords[1], vendorCoords[0]);
  }

  const radiusKm = vendor.deliveryRadiusKm || 10;
  const reqPin = String(pincode || '').trim();
  const reqCity = String(city || '').trim().toLowerCase();
  const reqLocality = String(locality || '').trim().toLowerCase();

  let isDeliverable = true;
  if (distanceKm !== null) {
    const pinMatch = reqPin && ((vendor.servicePincodes || []).includes(reqPin) || vendor.address?.pincode === reqPin);
    isDeliverable = distanceKm <= radiusKm || Boolean(pinMatch);
  } else if (reqPin) {
    const servicePins = (vendor.servicePincodes || []).map((p) => String(p).trim());
    if (servicePins.length > 0 || vendor.address?.pincode) {
      isDeliverable = servicePins.includes(reqPin) || vendor.address?.pincode === reqPin;
    }
  } else if (reqCity) {
    const vCity = String(vendor.address?.city || '').trim().toLowerCase();
    const sCities = (vendor.serviceCities || []).map((c) => String(c).trim().toLowerCase());
    const sLocs = (vendor.serviceLocalities || []).map((l) => String(l).trim().toLowerCase());
    isDeliverable =
      vCity === reqCity ||
      sCities.includes(reqCity) ||
      (reqLocality && sLocs.includes(reqLocality));
  }

  const prepTime = vendor.cookingCapacity?.defaultPrepTimeMinutes || 20;
  const estimatedDeliveryMinutes =
    distanceKm !== null
      ? Math.max(20, prepTime + Math.round(distanceKm * 3.5))
      : (vendor.estimatedDeliveryMinutes || 35);

  const activeOffers = (vendor.offers || []).filter(
    (o) => o.isActive && (!o.validUntil || new Date(o.validUntil) > new Date())
  );

  return {
    _id: vendor._id,
    kitchenName: vendor.kitchenName,
    description: vendor.description,
    logoUrl: vendor.logoUrl || vendor.documents?.ownerPhotoUrl || vendor.documents?.kitchenPhotos?.[0] || '',
    bannerUrl: vendor.bannerUrl || vendor.documents?.kitchenPhotos?.[0] || '',
    cuisines: vendor.cuisines?.length ? vendor.cuisines : ['Pure Jain', 'Satvik Meals'],
    address: {
      street: vendor.address?.street || '',
      locality: vendor.address?.locality || '',
      city: vendor.address?.city || '',
      state: vendor.address?.state || '',
      pincode: vendor.address?.pincode || '',
      coordinates: vendor.address?.location?.coordinates || null
    },
    serviceCities: vendor.serviceCities || [],
    serviceLocalities: vendor.serviceLocalities || [],
    servicePincodes: vendor.servicePincodes || [],
    deliveryRadiusKm: radiusKm,
    estimatedDeliveryMinutes,
    distanceKm,
    isDeliverable,
    deliveryFeePaise: vendor.deliveryFeePaise ?? 3500,
    freeDeliveryAbovePaise: vendor.freeDeliveryAbovePaise ?? 49900,
    minOrderPaise: vendor.minOrderPaise ?? 14900,
    rating: vendor.rating || { average: 4.5, count: 0 },
    jainFoodDeclaration: vendor.jainFoodDeclaration || {},
    jainClassification: vendor.jainClassification || 'PURE_JAIN',
    isPureJainCertified: Boolean(vendor.jainFoodDeclaration?.certifiedPureJain || vendor.jainClassification === 'PURE_JAIN'),
    isOpen: Boolean(vendor.operatingHours?.isOpen),
    operatingHours: vendor.operatingHours || { openTime: '07:00', closeTime: '22:30', isOpen: true },
    isFeatured: Boolean(vendor.isFeatured),
    isRecommended: Boolean(vendor.isRecommended),
    offers: activeOffers,
    totalOrdersCompleted: vendor.totalOrdersCompleted || 0,
    menuItemCount: itemCount,
    minPricePaise,
    maxPricePaise,
    createdAt: vendor.createdAt
  };
}

export async function getMarketplaceHome(req, res, next) {
  try {
    const lat = parseCoord(req.query.lat);
    const lng = parseCoord(req.query.lng);
    const city = String(req.query.city || '').trim();
    const pincode = String(req.query.pincode || '').trim();
    const locality = String(req.query.locality || '').trim();

    const [categories, vendors, bestItems, coupons] = await Promise.all([
      FoodCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      Vendor.find({ status: 'APPROVED' }).sort({ isFeatured: -1, 'rating.average': -1, createdAt: -1 }).lean(),
      FoodItem.find({ approvalStatus: 'APPROVED', isAvailable: true })
        .populate('category', 'name slug')
        .populate('vendor', 'kitchenName address rating operatingHours deliveryFeePaise estimatedDeliveryMinutes deliveryRadiusKm servicePincodes serviceCities jainClassification jainFoodDeclaration')
        .sort({ isBestseller: -1, isFeatured: -1, totalOrders: -1, 'rating.average': -1 })
        .limit(24)
        .lean(),
      Coupon.find({ isActive: true, validUntil: { $gte: new Date() } }).sort({ discountValue: -1 }).limit(8).lean()
    ]);

    const itemAgg = await FoodItem.aggregate([
      { $match: { approvalStatus: 'APPROVED', isAvailable: true } },
      {
        $group: {
          _id: '$vendor',
          count: { $sum: 1 },
          minPrice: { $min: { $ifNull: ['$discountPricePaise', '$pricePaise'] } },
          maxPrice: { $max: '$pricePaise' }
        }
      }
    ]);
    const statsByVendor = new Map(itemAgg.map((a) => [String(a._id), a]));

    const formattedVendors = vendors
      .map((v) => {
        const st = statsByVendor.get(String(v._id));
        return formatRestaurantSummary(v, {
          lat,
          lng,
          city,
          pincode,
          locality,
          itemCount: st?.count || 0,
          minPricePaise: st?.minPrice || null,
          maxPricePaise: st?.maxPrice || null
        });
      })
      .filter((v) => {
        if (!lat && !lng && !city && !pincode && !locality) return true;
        return v.isDeliverable;
      });

    // If strict location filter returns zero, also return all approved restaurants separately for transparency
    const activeVendors = formattedVendors.length > 0 ? formattedVendors : vendors.map((v) => {
      const st = statsByVendor.get(String(v._id));
      return formatRestaurantSummary(v, { lat, lng, city, pincode, locality, itemCount: st?.count || 0, minPricePaise: st?.minPrice || null, maxPricePaise: st?.maxPrice || null });
    });

    const featuredRestaurants = activeVendors.filter((v) => v.isFeatured).slice(0, 6);
    const recommendedRestaurants = [...activeVendors]
      .sort((a, b) => (b.rating?.average || 0) - (a.rating?.average || 0))
      .slice(0, 8);
    const newlyRegisteredRestaurants = [...activeVendors]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);

    const allowedVendorIds = new Set(activeVendors.map((v) => String(v._id)));
    const popularDishes = bestItems
      .filter((item) => item.vendor && allowedVendorIds.has(String(item.vendor._id)))
      .slice(0, 12);

    const collections = [
      {
        id: 'pure-jain',
        title: '100% Pure Jain Certified',
        subtitle: 'Strict Ahimsa kitchens verified zero onion, garlic & root veg',
        filter: { pureJain: 'true' },
        count: activeVendors.filter((v) => v.isPureJainCertified).length
      },
      {
        id: 'satvik-thalis',
        title: 'Traditional Satvik Thalis',
        subtitle: 'Complete wholesome Jain meals freshly prepared per order',
        filter: { mealType: 'THALI' },
        count: popularDishes.filter((d) => d.mealTypes?.includes('THALI') || d.category?.slug?.includes('thali')).length
      },
      {
        id: 'zero-onion-garlic',
        title: 'Zero Onion & Garlic',
        subtitle: 'Pure vegetarian delights cooked in clean Jain cookware',
        filter: { noOnionGarlic: 'true' },
        count: activeVendors.filter((v) => v.jainFoodDeclaration?.noOnionNoGarlic).length
      },
      {
        id: 'sweets-snacks',
        title: 'Pure Mithai & Farsan',
        subtitle: 'Festive sweets, farsan, and evening Satvik snacks',
        filter: { mealType: 'SNACKS' },
        count: popularDishes.filter((d) => d.mealTypes?.includes('SNACKS') || d.mealTypes?.includes('SWEETS')).length
      }
    ];

    const vendorOffers = activeVendors.flatMap((v) =>
      (v.offers || []).map((o) => ({
        ...o,
        vendorId: v._id,
        kitchenName: v.kitchenName
      }))
    );

    return sendSuccess(res, {
      locationMatchedCount: formattedVendors.length,
      showingFallbackAllCities: formattedVendors.length === 0 && Boolean(city || pincode || (lat !== null && lng !== null)),
      categories,
      featuredRestaurants: featuredRestaurants.length > 0 ? featuredRestaurants : activeVendors.slice(0, 4),
      recommendedRestaurants,
      newlyRegisteredRestaurants,
      popularDishes,
      collections,
      offers: [...coupons.map((c) => ({ ...c, source: 'PLATFORM' })), ...vendorOffers.map((o) => ({ ...o, source: 'RESTAURANT' }))]
    });
  } catch (err) {
    next(err);
  }
}

export async function getRestaurants(req, res, next) {
  try {
    const {
      search = '',
      city = '',
      locality = '',
      pincode = '',
      pureJain,
      noOnionGarlic,
      satvik,
      noRootVeg,
      mealType,
      category,
      cuisine,
      minRating,
      maxDeliveryTime,
      maxPrice,
      minPrice,
      freeDelivery,
      openOnly,
      hasOffers,
      sort = 'recommended'
    } = req.query;

    const lat = parseCoord(req.query.lat);
    const lng = parseCoord(req.query.lng);

    const vendorQuery = { status: 'APPROVED' };
    if (openOnly === 'true') {
      vendorQuery['operatingHours.isOpen'] = true;
    }
    if (pureJain === 'true') {
      vendorQuery.$or = [
        { jainClassification: 'PURE_JAIN' },
        { 'jainFoodDeclaration.certifiedPureJain': true }
      ];
    }
    if (noOnionGarlic === 'true') {
      vendorQuery['jainFoodDeclaration.noOnionNoGarlic'] = true;
    }
    if (noRootVeg === 'true') {
      vendorQuery['jainFoodDeclaration.noRootVegetables'] = true;
    }
    if (satvik === 'true') {
      vendorQuery['jainFoodDeclaration.satvikVerified'] = true;
    }
    if (minRating) {
      vendorQuery['rating.average'] = { $gte: Number(minRating) };
    }
    if (cuisine) {
      vendorQuery.cuisines = new RegExp(cuisine, 'i');
    }

    const vendors = await Vendor.find(vendorQuery).lean();
    const vendorIds = vendors.map((v) => v._id);

    // Query FoodItem statistics & search matches
    const itemMatch = { vendor: { $in: vendorIds }, approvalStatus: 'APPROVED', isAvailable: true };
    if (mealType) itemMatch.mealTypes = mealType.toUpperCase();
    if (category && mongoose.Types.ObjectId.isValid(category)) {
      itemMatch.category = new mongoose.Types.ObjectId(category);
    }

    const itemStats = await FoodItem.aggregate([
      { $match: itemMatch },
      {
        $group: {
          _id: '$vendor',
          count: { $sum: 1 },
          minPrice: { $min: { $ifNull: ['$discountPricePaise', '$pricePaise'] } },
          maxPrice: { $max: '$pricePaise' },
          dishNames: { $push: '$name' }
        }
      }
    ]);
    const statsMap = new Map(itemStats.map((s) => [String(s._id), s]));

    const q = String(search || '').trim().toLowerCase();
    const maxPricePaise = maxPrice ? Number(maxPrice) * 100 : null;
    const minPricePaise = minPrice ? Number(minPrice) * 100 : null;

    let results = vendors
      .map((v) => {
        const st = statsMap.get(String(v._id));
        const formatted = formatRestaurantSummary(v, {
          lat,
          lng,
          city,
          pincode,
          locality,
          itemCount: st?.count || 0,
          minPricePaise: st?.minPrice ?? null,
          maxPricePaise: st?.maxPrice ?? null
        });
        return { ...formatted, _dishNames: st?.dishNames || [] };
      })
      .filter((v) => {
        if ((mealType || category) && v.menuItemCount === 0) return false;
        if (city || pincode || locality || (lat !== null && lng !== null)) {
          if (!v.isDeliverable) return false;
        }
        if (maxDeliveryTime && v.estimatedDeliveryMinutes > Number(maxDeliveryTime)) return false;
        if (freeDelivery === 'true' && v.deliveryFeePaise > 0) return false;
        if (hasOffers === 'true' && (!v.offers || v.offers.length === 0)) return false;
        if (maxPricePaise && v.minPricePaise !== null && v.minPricePaise > maxPricePaise) return false;
        if (minPricePaise && v.maxPricePaise !== null && v.maxPricePaise < minPricePaise) return false;
        if (q) {
          const hay = [
            v.kitchenName,
            v.description,
            v.address?.city,
            v.address?.locality,
            ...(v.cuisines || []),
            ...(v._dishNames || [])
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map(({ _dishNames, ...rest }) => rest);

    if (sort === 'rating') {
      results.sort((a, b) => (b.rating?.average || 0) - (a.rating?.average || 0));
    } else if (sort === 'deliveryTime') {
      results.sort((a, b) => a.estimatedDeliveryMinutes - b.estimatedDeliveryMinutes);
    } else if (sort === 'distance') {
      results.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === 'priceLow') {
      results.sort((a, b) => (a.minPricePaise ?? 999999) - (b.minPricePaise ?? 999999));
    } else if (sort === 'priceHigh') {
      results.sort((a, b) => (b.minPricePaise ?? 0) - (a.minPricePaise ?? 0));
    } else {
      results.sort((a, b) => {
        if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return (b.rating?.average || 0) - (a.rating?.average || 0);
      });
    }

    return sendSuccess(res, {
      count: results.length,
      restaurants: results
    });
  } catch (err) {
    next(err);
  }
}

export async function getRestaurantDetail(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid restaurant ID.', 400);
    }

    const vendor = await Vendor.findOne({ _id: id, status: 'APPROVED' }).lean();
    if (!vendor) {
      return sendError(res, 'Restaurant not found or currently inactive.', 404);
    }

    const lat = parseCoord(req.query.lat);
    const lng = parseCoord(req.query.lng);
    const city = String(req.query.city || '').trim();
    const pincode = String(req.query.pincode || '').trim();
    const locality = String(req.query.locality || '').trim();
    const menuSearch = String(req.query.search || '').trim().toLowerCase();
    const mealType = String(req.query.mealType || '').trim().toUpperCase();

    const itemFilter = { vendor: vendor._id, approvalStatus: 'APPROVED' };
    if (mealType && mealType !== 'ALL') {
      itemFilter.mealTypes = mealType;
    }

    const [items, reviews, certification] = await Promise.all([
      FoodItem.find(itemFilter)
        .populate('category', 'name slug sortOrder')
        .sort({ isBestseller: -1, isFeatured: -1, name: 1 })
        .lean(),
      Review.find({ vendor: vendor._id, moderationStatus: { $ne: 'HIDDEN' } })
        .populate('customer', 'name')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      JainCertification.findOne({ vendor: vendor._id }).lean()
    ]);

    const filteredItems = menuSearch
      ? items.filter(
          (i) =>
            i.name?.toLowerCase().includes(menuSearch) ||
            i.description?.toLowerCase().includes(menuSearch) ||
            i.category?.name?.toLowerCase().includes(menuSearch)
        )
      : items;

    // Group menu by category
    const categoryMap = new Map();
    for (const item of filteredItems) {
      const catId = item.category?._id ? String(item.category._id) : 'other';
      const catName = item.category?.name || 'Specialties';
      if (!categoryMap.has(catId)) {
        categoryMap.set(catId, { categoryId: catId, categoryName: catName, items: [] });
      }
      categoryMap.get(catId).items.push(item);
    }

    const restaurant = formatRestaurantSummary(vendor, {
      lat,
      lng,
      city,
      pincode,
      locality,
      itemCount: items.length
    });

    return sendSuccess(res, {
      restaurant: {
        ...restaurant,
        certification: certification || null
      },
      categories: Array.from(categoryMap.values()),
      menuItems: filteredItems,
      reviews
    });
  } catch (err) {
    next(err);
  }
}

export async function getServiceableLocations(req, res, next) {
  try {
    const vendors = await Vendor.find({ status: 'APPROVED' })
      .select('address.city address.locality address.pincode serviceCities serviceLocalities servicePincodes')
      .lean();

    const citiesSet = new Set();
    const localities = [];
    const pincodesSet = new Set();

    for (const v of vendors) {
      if (v.address?.city) citiesSet.add(v.address.city.trim());
      (v.serviceCities || []).forEach((c) => c && citiesSet.add(c.trim()));
      if (v.address?.pincode) pincodesSet.add(v.address.pincode.trim());
      (v.servicePincodes || []).forEach((p) => p && pincodesSet.add(p.trim()));
      if (v.address?.locality && v.address?.city) {
        localities.push({
          locality: v.address.locality.trim(),
          city: v.address.city.trim(),
          pincode: v.address.pincode || ''
        });
      }
      (v.serviceLocalities || []).forEach((loc) => {
        if (loc && v.address?.city) {
          localities.push({
            locality: loc.trim(),
            city: v.address.city.trim(),
            pincode: v.address.pincode || ''
          });
        }
      });
    }

    const uniqueLocalities = [];
    const seenLoc = new Set();
    for (const l of localities) {
      const key = `${l.locality.toLowerCase()}|${l.city.toLowerCase()}`;
      if (!seenLoc.has(key)) {
        seenLoc.add(key);
        uniqueLocalities.push(l);
      }
    }

    return sendSuccess(res, {
      cities: Array.from(citiesSet).sort(),
      pincodes: Array.from(pincodesSet).sort(),
      localities: uniqueLocalities
    });
  } catch (err) {
    next(err);
  }
}
