import { Review } from '../models/Review.js';
import { FoodItem } from '../models/FoodItem.js';
import { Vendor } from '../models/Vendor.js';
import { broadcastEvent } from '../utils/socket.js';
import { logger } from '../utils/logger.js';

/**
 * Calculates rating statistics (distribution, percentages, average, count) for a food item.
 * @param {string} foodItemId 
 * @returns {Promise<object>} stats object
 */
export async function getFoodRatingStats(foodItemId) {
  try {
    const reviews = await Review.find({ foodItem: foodItemId, status: 'APPROVED' }).lean();

    if (reviews.length > 0) {
      const totalReviews = reviews.length;
      const sum = reviews.reduce((acc, r) => acc + (Number(r.foodRating) || 5), 0);
      const averageRating = Number((sum / totalReviews).toFixed(1));

      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      reviews.forEach(r => {
        const star = Math.min(5, Math.max(1, Math.round(Number(r.foodRating) || 5)));
        distribution[star] = (distribution[star] || 0) + 1;
      });

      const percentages = {
        5: Math.round(((distribution[5] || 0) / totalReviews) * 100),
        4: Math.round(((distribution[4] || 0) / totalReviews) * 100),
        3: Math.round(((distribution[3] || 0) / totalReviews) * 100),
        2: Math.round(((distribution[2] || 0) / totalReviews) * 100),
        1: Math.round(((distribution[1] || 0) / totalReviews) * 100),
      };

      return {
        averageRating,
        totalReviews,
        distribution,
        percentages
      };
    }

    // Fallback to FoodItem's stored rating
    const food = await FoodItem.findById(foodItemId).select('rating').lean();
    const avg = food?.rating?.average || 4.8;
    const count = food?.rating?.count || 0;

    // Baseline distribution approximation if reviews haven't been submitted yet
    const distribution = {
      5: Math.round(count * 0.8),
      4: Math.round(count * 0.15),
      3: Math.max(0, count - Math.round(count * 0.8) - Math.round(count * 0.15)),
      2: 0,
      1: 0
    };

    const percentages = count > 0 ? {
      5: 80,
      4: 15,
      3: 5,
      2: 0,
      1: 0
    } : { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    return {
      averageRating: avg,
      totalReviews: count,
      distribution,
      percentages
    };
  } catch (err) {
    logger.error(`Error calculating food rating stats: ${err.message}`);
    return {
      averageRating: 4.8,
      totalReviews: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };
  }
}

/**
 * Recalculates and updates the food item and vendor ratings in MongoDB and broadcasts via Socket.IO
 * @param {string} foodItemId 
 * @returns {Promise<object>}
 */
export async function recalculateFoodRating(foodItemId) {
  try {
    const food = await FoodItem.findById(foodItemId);
    if (!food) {
      logger.warn(`recalculateFoodRating: FoodItem ${foodItemId} not found`);
      return null;
    }

    const reviews = await Review.find({ foodItem: foodItemId, status: 'APPROVED' }).lean();
    let avg = food.rating?.average || 4.8;
    let count = reviews.length;

    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + (Number(r.foodRating) || 5), 0);
      avg = Number((sum / count).toFixed(1));
    } else {
      // Keep baseline if 0 reviews
      count = food.rating?.count || 0;
    }

    // Update FoodItem
    food.rating = {
      average: avg,
      count: count
    };
    await food.save();

    const stats = await getFoodRatingStats(foodItemId);

    // Recalculate Vendor Rating
    let vendorAvg = 4.8;
    let vendorCount = 0;
    if (food.vendor) {
      const vendorReviews = await Review.find({ vendor: food.vendor, status: 'APPROVED' }).lean();
      if (vendorReviews.length > 0) {
        vendorCount = vendorReviews.length;
        const vSum = vendorReviews.reduce((acc, r) => acc + (Number(r.foodRating) || 5), 0);
        vendorAvg = Number((vSum / vendorCount).toFixed(1));
      } else {
        // Average of vendor's food items
        const allVendorFoods = await FoodItem.find({ vendor: food.vendor }).select('rating').lean();
        if (allVendorFoods.length > 0) {
          const totalFoodAvg = allVendorFoods.reduce((acc, f) => acc + (f.rating?.average || 4.8), 0);
          vendorAvg = Number((totalFoodAvg / allVendorFoods.length).toFixed(1));
          vendorCount = allVendorFoods.reduce((acc, f) => acc + (f.rating?.count || 0), 0);
        }
      }

      await Vendor.findByIdAndUpdate(food.vendor, {
        'rating.average': vendorAvg,
        'rating.count': vendorCount
      });

      broadcastEvent('vendor_rating_updated', {
        vendorId: food.vendor.toString(),
        average: vendorAvg,
        count: vendorCount
      });
    }

    // Broadcast Real-time Socket.IO Events
    broadcastEvent('food_rating_updated', {
      foodItemId: foodItemId.toString(),
      rating: {
        average: avg,
        count: count
      },
      stats
    });

    broadcastEvent('food_updated', {
      foodItemId: foodItemId.toString(),
      rating: {
        average: avg,
        count: count
      }
    });

    logger.info(`Updated rating for food ${food.name} (${foodItemId}): avg=${avg}, count=${count}`);

    return {
      average: avg,
      count,
      stats
    };
  } catch (err) {
    logger.error(`Error in recalculateFoodRating: ${err.message}`);
    throw err;
  }
}
