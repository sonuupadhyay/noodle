import { Review } from '../models/Review.js';
import { FoodItem } from '../models/FoodItem.js';
import { Order } from '../models/Order.js';
import { Vendor } from '../models/Vendor.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { getFoodRatingStats, recalculateFoodRating } from '../services/ratingService.js';
import { uploadBase64ToCloudinary } from '../services/uploadService.js';
import { broadcastEvent } from '../utils/socket.js';
import { logger } from '../utils/logger.js';

function normalizeName(name) {
  if (!name) return '';
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Format reaction counts for a review
 */
function getReactionSummary(reactions = []) {
  const summary = {
    HELPFUL: 0,
    APPRECIATE: 0,
    THANK_YOU: 0,
    total: 0
  };
  reactions.forEach(r => {
    if (summary[r.type] !== undefined) {
      summary[r.type]++;
      summary.total++;
    }
  });
  return summary;
}

/**
 * Upload multiple base64 image strings to Cloudinary if needed
 */
async function processReviewImages(images = []) {
  if (!Array.isArray(images)) return [];
  const processed = [];

  for (const img of images) {
    if (typeof img === 'string' && img.startsWith('data:image/')) {
      try {
        const uploadRes = await uploadBase64ToCloudinary(img, {
          folder: 'pavitra-jain-meals/food-reviews'
        });
        processed.push(uploadRes.url);
      } catch (err) {
        logger.warn(`Failed to upload review image to Cloudinary: ${err.message}`);
        // Fallback to storing as-is if Cloudinary upload errors
        processed.push(img);
      }
    } else if (typeof img === 'string' && img.trim()) {
      processed.push(img.trim());
    }
  }

  return processed;
}

/**
 * Public / Protected: Get reviews and rating stats for a food item
 * GET /api/reviews/food/:foodItemId
 */
export async function getFoodReviews(req, res, next) {
  try {
    const { foodItemId } = req.params;
    const { rating, sort = 'recent', verifiedOnly, page = 1, limit = 20 } = req.query;

    if (!foodItemId) {
      return sendError(res, 'Food item ID is required', 400);
    }

    const query = {
      foodItem: foodItemId,
      status: 'APPROVED'
    };

    if (rating && rating !== 'all') {
      const star = parseInt(rating, 10);
      if (!isNaN(star) && star >= 1 && star <= 5) {
        query.foodRating = star;
      }
    }

    if (verifiedOnly === 'true') {
      query.isVerified = true;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'highest') {
      sortObj = { foodRating: -1, createdAt: -1 };
    } else if (sort === 'lowest') {
      sortObj = { foodRating: 1, createdAt: -1 };
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const [rawReviews, totalCount, stats] = await Promise.all([
      Review.find(query)
        .populate('customer', 'name phone profilePhoto')
        .populate('vendor', 'kitchenName')
        .populate('adminRepliedBy', 'name')
        .sort(sortObj)
        .skip(skip)
        .limit(take)
        .lean(),
      Review.countDocuments(query),
      getFoodRatingStats(foodItemId)
    ]);

    // Enhance reviews with reaction summaries and user's active reaction
    const currentUserId = req.user?._id ? req.user._id.toString() : null;
    const reviews = rawReviews.map(r => {
      const reactionSummary = getReactionSummary(r.reactions || []);
      const userReaction = currentUserId
        ? (r.reactions || []).find(rx => rx.user && rx.user.toString() === currentUserId)?.type || null
        : null;
      return {
        ...r,
        reactionSummary,
        userReaction
      };
    });

    // If sorting by most helpful
    if (sort === 'helpful') {
      reviews.sort((a, b) => (b.reactionSummary?.total || 0) - (a.reactionSummary?.total || 0));
    }

    return sendSuccess(res, {
      reviews,
      stats,
      pagination: {
        page: parseInt(page, 10),
        limit: take,
        totalCount,
        totalPages: Math.ceil(totalCount / take) || 1
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Protected: Check if authenticated customer has verified purchase status or existing review
 * GET /api/reviews/eligibility/:foodItemId
 */
export async function checkReviewEligibility(req, res, next) {
  try {
    const { foodItemId } = req.params;
    const userId = req.user._id;

    const food = await FoodItem.findById(foodItemId).lean();
    if (!food) {
      return sendError(res, 'Food item not found', 404);
    }

    // Check existing review
    const existingReview = await Review.findOne({
      customer: userId,
      foodItem: foodItemId
    })
      .populate('vendor', 'kitchenName')
      .lean();

    // Check delivered orders for verified purchase badge
    const deliveredOrders = await Order.find({
      customer: userId,
      orderStatus: 'DELIVERED'
    }).sort({ createdAt: -1 }).lean();

    const normalizedFoodName = normalizeName(food.name);
    let matchingOrder = null;

    for (const order of deliveredOrders) {
      if (!order.items || !Array.isArray(order.items)) continue;
      const foundItem = order.items.find(item => {
        if (item.foodItem && item.foodItem.toString() === foodItemId.toString()) return true;
        if (item.name) {
          const normItem = normalizeName(item.name);
          return normItem.includes(normalizedFoodName) || normalizedFoodName.includes(normItem);
        }
        return false;
      });

      if (foundItem) {
        matchingOrder = order;
        break;
      }
    }

    const isVerifiedPurchase = !!matchingOrder;

    return sendSuccess(res, {
      canReview: true,
      isVerifiedPurchase,
      orderId: matchingOrder?._id || null,
      orderNumber: matchingOrder?.orderNumber || null,
      existingReview: existingReview || null
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Protected: Submit a rating & review (Allows any authenticated customer, tags verified if delivered order exists)
 * POST /api/reviews
 */
export async function submitReview(req, res, next) {
  try {
    const { foodItemId, rating, title, comment, images } = req.body;
    const userId = req.user._id;

    if (!foodItemId) {
      return sendError(res, 'Food item ID is required', 400);
    }

    const numericRating = Math.min(5, Math.max(1, parseInt(rating, 10)));
    if (isNaN(numericRating)) {
      return sendError(res, 'A valid star rating between 1 and 5 is required', 400);
    }

    const food = await FoodItem.findById(foodItemId);
    if (!food) {
      return sendError(res, 'Food item not found', 404);
    }

    // Check for matching delivered order
    const deliveredOrders = await Order.find({
      customer: userId,
      orderStatus: 'DELIVERED'
    }).sort({ createdAt: -1 }).lean();

    const normalizedFoodName = normalizeName(food.name);
    let matchedOrder = null;

    for (const order of deliveredOrders) {
      if (!order.items || !Array.isArray(order.items)) continue;
      const foundItem = order.items.find(item => {
        if (item.foodItem && item.foodItem.toString() === foodItemId.toString()) return true;
        if (item.name) {
          const normItem = normalizeName(item.name);
          return normItem.includes(normalizedFoodName) || normalizedFoodName.includes(normItem);
        }
        return false;
      });

      if (foundItem) {
        matchedOrder = order;
        break;
      }
    }

    const isVerified = !!matchedOrder;

    // Process images via Cloudinary upload
    const processedImages = await processReviewImages(images || []);

    // Check if review already exists for this customer & dish
    let review = await Review.findOne({
      customer: userId,
      foodItem: foodItemId
    });

    let isNew = false;
    if (review) {
      review.foodRating = numericRating;
      review.packagingRating = numericRating;
      review.deliveryRating = numericRating;
      review.title = title !== undefined ? title.trim() : review.title;
      review.comment = comment !== undefined ? comment.trim() : review.comment;
      if (processedImages.length > 0) review.images = processedImages;
      if (isVerified) {
        review.isVerified = true;
        review.order = matchedOrder._id;
      }
      review.status = 'APPROVED';
      await review.save();
    } else {
      isNew = true;
      review = await Review.create({
        order: matchedOrder?._id || null,
        customer: userId,
        vendor: food.vendor,
        foodItem: food._id,
        foodRating: numericRating,
        packagingRating: numericRating,
        deliveryRating: numericRating,
        title: title ? title.trim() : '',
        comment: comment ? comment.trim() : '',
        images: processedImages,
        isVerified,
        status: 'APPROVED',
        reactions: []
      });
    }

    // Recalculate ratings
    const ratingStats = await recalculateFoodRating(foodItemId);

    // Populate for broadcasts
    const populatedReview = await Review.findById(review._id)
      .populate('customer', 'name phone profilePhoto')
      .populate('vendor', 'kitchenName')
      .populate('foodItem', 'name imageUrl pricePaise')
      .lean();

    populatedReview.reactionSummary = getReactionSummary(populatedReview.reactions || []);

    // Broadcast Socket.IO events for live UI updates across Customer, Vendor and Admin
    broadcastEvent(isNew ? 'review_created' : 'review_updated', populatedReview);

    // Create In-App Notification for Vendor
    try {
      const vendorDoc = await Vendor.findById(food.vendor).select('user');
      if (vendorDoc?.user) {
        await Notification.create({
          recipient: vendorDoc.user,
          role: 'VENDOR',
          title: 'New Customer Review Received',
          message: `${req.user.name || 'A customer'} rated "${food.name}" with ${numericRating} Stars.`,
          type: 'SYSTEM_ALERT',
          metadata: {
            reviewId: review._id,
            foodItemId: food._id,
            rating: numericRating
          }
        });
      }
    } catch (notifErr) {
      logger.debug(`Vendor review notification error: ${notifErr.message}`);
    }

    return sendSuccess(res, {
      review: populatedReview,
      stats: ratingStats
    }, isVerified
      ? 'Thank you! Your verified purchase rating & review has been published.'
      : 'Thank you! Your customer rating & review has been published.'
    );
  } catch (err) {
    next(err);
  }
}

/**
 * Protected: Update an existing review
 * PUT /api/reviews/:id
 */
export async function updateReview(req, res, next) {
  try {
    const { id } = req.params;
    const { rating, title, comment, images } = req.body;
    const userId = req.user._id;

    const review = await Review.findById(id);
    if (!review) {
      return sendError(res, 'Review not found', 404);
    }

    if (review.customer.toString() !== userId.toString() && req.user.role !== 'SUPER_ADMIN') {
      return sendError(res, 'You are not authorized to update this review', 403);
    }

    if (rating !== undefined) {
      const numRating = Math.min(5, Math.max(1, parseInt(rating, 10)));
      if (!isNaN(numRating)) {
        review.foodRating = numRating;
        review.packagingRating = numRating;
        review.deliveryRating = numRating;
      }
    }

    if (title !== undefined) review.title = title.trim();
    if (comment !== undefined) review.comment = comment.trim();
    if (Array.isArray(images)) {
      const processed = await processReviewImages(images);
      review.images = processed;
    }

    await review.save();

    const ratingStats = await recalculateFoodRating(review.foodItem);

    const populated = await Review.findById(review._id)
      .populate('customer', 'name phone profilePhoto')
      .populate('vendor', 'kitchenName')
      .populate('foodItem', 'name imageUrl pricePaise')
      .lean();

    populated.reactionSummary = getReactionSummary(populated.reactions || []);

    broadcastEvent('review_updated', populated);

    return sendSuccess(res, { review: populated, stats: ratingStats }, 'Review updated successfully');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected: Delete an existing review
 * DELETE /api/reviews/:id
 */
export async function deleteReview(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const review = await Review.findById(id);
    if (!review) {
      return sendError(res, 'Review not found', 404);
    }

    if (review.customer.toString() !== userId.toString() && req.user.role !== 'SUPER_ADMIN') {
      return sendError(res, 'You are not authorized to delete this review', 403);
    }

    const foodItemId = review.foodItem;
    await Review.findByIdAndDelete(id);

    const ratingStats = await recalculateFoodRating(foodItemId);

    broadcastEvent('review_deleted', {
      reviewId: id,
      foodItemId: foodItemId.toString()
    });

    return sendSuccess(res, { stats: ratingStats }, 'Review deleted successfully');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected: Toggle a reaction on a review (HELPFUL, APPRECIATE, THANK_YOU)
 * POST /api/reviews/:id/react
 */
export async function toggleReviewReaction(req, res, next) {
  try {
    const { id } = req.params;
    const { type = 'HELPFUL' } = req.body;
    const userId = req.user._id;

    if (!['HELPFUL', 'APPRECIATE', 'THANK_YOU'].includes(type)) {
      return sendError(res, 'Invalid reaction type', 400);
    }

    const review = await Review.findById(id);
    if (!review) {
      return sendError(res, 'Review not found', 404);
    }

    if (!review.reactions) review.reactions = [];

    const existingIndex = review.reactions.findIndex(
      r => r.user && r.user.toString() === userId.toString()
    );

    let activeType = null;
    if (existingIndex > -1) {
      if (review.reactions[existingIndex].type === type) {
        // Toggle off if same type clicked again
        review.reactions.splice(existingIndex, 1);
        activeType = null;
      } else {
        // Change type
        review.reactions[existingIndex].type = type;
        review.reactions[existingIndex].createdAt = new Date();
        activeType = type;
      }
    } else {
      // Add new reaction
      review.reactions.push({
        user: userId,
        role: req.user.role || 'CUSTOMER',
        type,
        createdAt: new Date()
      });
      activeType = type;
    }

    await review.save();

    const reactionSummary = getReactionSummary(review.reactions);

    const payload = {
      reviewId: review._id.toString(),
      foodItemId: review.foodItem.toString(),
      reactionSummary,
      activeType,
      userId: userId.toString()
    };

    broadcastEvent('review_reaction_updated', payload);

    return sendSuccess(res, payload, 'Reaction updated');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Vendor): Add or edit official vendor response
 * POST /api/reviews/:id/reply
 */
export async function replyToReview(req, res, next) {
  try {
    const { id } = req.params;
    const { reply } = req.body;

    if (!reply || !reply.trim()) {
      return sendError(res, 'Reply message cannot be empty', 400);
    }

    const review = await Review.findById(id);
    if (!review) {
      return sendError(res, 'Review not found', 404);
    }

    // Verify vendor ownership
    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor || review.vendor.toString() !== vendor._id.toString()) {
      if (req.user.role !== 'SUPER_ADMIN') {
        return sendError(res, 'Unauthorized to reply to this review', 403);
      }
    }

    review.vendorReply = reply.trim();
    review.vendorRepliedAt = new Date();
    await review.save();

    const populated = await Review.findById(review._id)
      .populate('customer', 'name phone profilePhoto')
      .populate('vendor', 'kitchenName')
      .populate('foodItem', 'name imageUrl pricePaise')
      .lean();

    populated.reactionSummary = getReactionSummary(populated.reactions || []);

    broadcastEvent('review_updated', populated);

    // Notify Customer of kitchen reply
    try {
      await Notification.create({
        recipient: review.customer,
        role: 'CUSTOMER',
        title: 'Kitchen Responded to Your Review',
        message: `${vendor?.kitchenName || 'The kitchen'} posted a response to your review.`,
        type: 'SYSTEM_ALERT',
        metadata: { reviewId: review._id, foodItemId: review.foodItem }
      });
    } catch (e) {
      // ignore
    }

    return sendSuccess(res, populated, 'Kitchen response published successfully');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Vendor): Delete vendor reply
 * DELETE /api/reviews/:id/reply
 */
export async function deleteVendorReply(req, res, next) {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) return sendError(res, 'Review not found', 404);

    const vendor = await Vendor.findOne({ user: req.user._id });
    if (!vendor || review.vendor.toString() !== vendor._id.toString()) {
      if (req.user.role !== 'SUPER_ADMIN') {
        return sendError(res, 'Unauthorized to delete this reply', 403);
      }
    }

    review.vendorReply = '';
    review.vendorRepliedAt = null;
    await review.save();

    broadcastEvent('review_updated', {
      _id: review._id.toString(),
      vendorReply: '',
      vendorRepliedAt: null
    });

    return sendSuccess(res, null, 'Reply deleted successfully');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Vendor): Mark review as acknowledged
 * POST /api/reviews/:id/acknowledge
 */
export async function acknowledgeReview(req, res, next) {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) return sendError(res, 'Review not found', 404);

    review.isAcknowledged = true;
    review.acknowledgedAt = new Date();
    await review.save();

    broadcastEvent('review_updated', {
      _id: review._id.toString(),
      isAcknowledged: true,
      acknowledgedAt: review.acknowledgedAt
    });

    return sendSuccess(res, review, 'Review marked as acknowledged');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected: Report a review
 * POST /api/reviews/:id/report
 */
export async function reportReview(req, res, next) {
  try {
    const { id } = req.params;
    const { reason = 'Inappropriate content' } = req.body;

    const review = await Review.findById(id);
    if (!review) return sendError(res, 'Review not found', 404);

    review.isReported = true;
    review.reportReason = reason.trim();
    review.reportedBy = req.user._id;
    review.reportedAt = new Date();
    review.status = 'REPORTED';
    await review.save();

    broadcastEvent('review_updated', {
      _id: review._id.toString(),
      isReported: true,
      status: 'REPORTED',
      reportReason: review.reportReason
    });

    return sendSuccess(res, review, 'Review reported for administrative moderation');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Admin): Add or edit official Admin response
 * POST /api/reviews/:id/admin-reply
 */
export async function replyToReviewAdmin(req, res, next) {
  try {
    const { id } = req.params;
    const { reply } = req.body;

    if (!reply || !reply.trim()) {
      return sendError(res, 'Response cannot be empty', 400);
    }

    const review = await Review.findById(id);
    if (!review) return sendError(res, 'Review not found', 404);

    review.adminReply = reply.trim();
    review.adminRepliedAt = new Date();
    review.adminRepliedBy = req.user._id;
    await review.save();

    const populated = await Review.findById(review._id)
      .populate('customer', 'name phone profilePhoto')
      .populate('vendor', 'kitchenName')
      .populate('foodItem', 'name imageUrl pricePaise')
      .populate('adminRepliedBy', 'name')
      .lean();

    populated.reactionSummary = getReactionSummary(populated.reactions || []);

    broadcastEvent('review_updated', populated);

    return sendSuccess(res, populated, 'Official admin response published');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Admin): Delete Admin reply
 * DELETE /api/reviews/:id/admin-reply
 */
export async function deleteAdminReply(req, res, next) {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) return sendError(res, 'Review not found', 404);

    review.adminReply = '';
    review.adminRepliedAt = null;
    review.adminRepliedBy = null;
    await review.save();

    broadcastEvent('review_updated', {
      _id: review._id.toString(),
      adminReply: '',
      adminRepliedAt: null
    });

    return sendSuccess(res, null, 'Admin response removed');
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Admin): Get all reviews across all food items & kitchens with dashboard analytics
 * GET /api/reviews/admin
 */
export async function getAdminReviews(req, res, next) {
  try {
    const { status, search, rating, page = 1, limit = 50 } = req.query;

    const query = {};
    if (status && status !== 'ALL') {
      query.status = status;
    }
    if (rating && rating !== 'ALL') {
      const star = parseInt(rating, 10);
      if (!isNaN(star)) query.foodRating = star;
    }

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const [allReviews, reviews, totalCount] = await Promise.all([
      Review.find({}).select('foodRating status isReported vendorReply').lean(),
      Review.find(query)
        .populate('customer', 'name phone email profilePhoto')
        .populate('vendor', 'kitchenName ownerName phone')
        .populate('foodItem', 'name pricePaise imageUrl')
        .populate('order', 'orderNumber trainNumber deliveryStationCode coach seat')
        .populate('adminRepliedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(take)
        .lean(),
      Review.countDocuments(query)
    ]);

    // Compute admin dashboard stats
    const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let totalStarSum = 0;
    let pendingModerationCount = 0;
    let reportedCount = 0;
    let withVendorReplyCount = 0;

    allReviews.forEach(r => {
      const star = Math.min(5, Math.max(1, r.foodRating || 5));
      starCounts[star] = (starCounts[star] || 0) + 1;
      totalStarSum += star;
      if (r.status === 'REPORTED' || r.isReported) reportedCount++;
      if (r.status === 'REPORTED') pendingModerationCount++;
      if (r.vendorReply) withVendorReplyCount++;
    });

    const totalAllReviews = allReviews.length;
    const avgRating = totalAllReviews > 0 ? Number((totalStarSum / totalAllReviews).toFixed(1)) : 4.9;

    // Enhance reviews with reactions
    const enrichedReviews = reviews.map(r => ({
      ...r,
      reactionSummary: getReactionSummary(r.reactions || [])
    }));

    // Optional client search filter
    let filteredReviews = enrichedReviews;
    if (search && search.trim()) {
      const q = search.toLowerCase();
      filteredReviews = enrichedReviews.filter(r =>
        (r.customer?.name && r.customer.name.toLowerCase().includes(q)) ||
        (r.customer?.phone && r.customer.phone.includes(q)) ||
        (r.foodItem?.name && r.foodItem.name.toLowerCase().includes(q)) ||
        (r.vendor?.kitchenName && r.vendor.kitchenName.toLowerCase().includes(q)) ||
        (r.title && r.title.toLowerCase().includes(q)) ||
        (r.comment && r.comment.toLowerCase().includes(q))
      );
    }

    return sendSuccess(res, {
      reviews: filteredReviews,
      totalCount,
      page: parseInt(page, 10),
      totalPages: Math.ceil(totalCount / take) || 1,
      analytics: {
        totalReviews: totalAllReviews,
        avgRating,
        starCounts,
        pendingModerationCount,
        reportedCount,
        withVendorReplyCount
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Protected (Admin): Moderate review (Hide, Approve, Report)
 * PUT /api/reviews/admin/:id/moderate
 */
export async function moderateReview(req, res, next) {
  try {
    const { id } = req.params;
    const { status, moderationReason } = req.body;

    if (!['APPROVED', 'HIDDEN', 'REPORTED'].includes(status)) {
      return sendError(res, 'Invalid moderation status', 400);
    }

    const review = await Review.findById(id);
    if (!review) {
      return sendError(res, 'Review not found', 404);
    }

    review.status = status;
    if (status === 'APPROVED') {
      review.isReported = false;
    }
    if (moderationReason !== undefined) review.moderationReason = moderationReason;
    await review.save();

    const stats = await recalculateFoodRating(review.foodItem);

    broadcastEvent('review_updated', {
      _id: review._id.toString(),
      status: review.status,
      moderationReason: review.moderationReason
    });

    return sendSuccess(res, { review, stats }, `Review marked as ${status}`);
  } catch (err) {
    next(err);
  }
}
