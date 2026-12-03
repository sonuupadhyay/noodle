import React, { useState, useEffect, useCallback } from 'react';
import {
  Star,
  ShieldCheck,
  Camera,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit3,
  MessageSquare,
  ThumbsUp,
  Heart,
  Flower2,
  X,
  Loader2,
  ArrowLeft,
  UtensilsCrossed,
  Train,
  Check,
  Sparkles,
  Store,
  Filter
} from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';

const RATING_DESCRIPTIONS = {
  1: '1 Star — Poor Experience',
  2: '2 Stars — Below Average',
  3: '3 Stars — Average Jain Food',
  4: '4 Stars — Good & Fresh Meal',
  5: '5 Stars — Excellent Pure Satvik Taste & Ahimsa Purity'
};

export default function FullScreenReviewModal({
  foodItem,
  onClose,
  onRatingChanged
}) {
  const foodId = foodItem?._id || foodItem?.foodItemId;
  const foodName = foodItem?.name || 'Jain Dish';
  const vendorName = foodItem?.vendor?.kitchenName || 'Certified Kitchen';

  // Body scroll lock
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Review List & Stats State
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: foodItem?.rating?.average || 4.8,
    totalReviews: foodItem?.rating?.count || 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [selectedStarFilter, setSelectedStarFilter] = useState('all');
  const [selectedSort, setSelectedSort] = useState('recent');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  // Customer Eligibility & Existing Review State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [eligibility, setEligibility] = useState({
    canReview: true,
    isVerifiedPurchase: false,
    orderId: null,
    existingReview: null
  });
  const [checkingEligibility, setCheckingEligibility] = useState(true);

  // Form State
  const [ratingInput, setRatingInput] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [titleInput, setTitleInput] = useState('');
  const [commentInput, setCommentInput] = useState('');
  const [imagePreviews, setImagePreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [reactingReviewId, setReactingReviewId] = useState(null);

  // Check login & eligibility
  const checkCustomerEligibility = useCallback(async () => {
    const token = localStorage.getItem('pjm_customer_token');
    if (!token) {
      setIsLoggedIn(false);
      setCheckingEligibility(false);
      return;
    }
    setIsLoggedIn(true);

    try {
      setCheckingEligibility(true);
      const res = await api.get(`/reviews/eligibility/${foodId}`);
      if (res && res.success && res.data) {
        setEligibility(res.data);
        if (res.data.existingReview) {
          const rev = res.data.existingReview;
          setRatingInput(rev.foodRating || 5);
          setTitleInput(rev.title || '');
          setCommentInput(rev.comment || '');
          if (rev.images && rev.images.length > 0) {
            setImagePreviews(rev.images);
          }
        }
      }
    } catch (err) {
      console.warn('Eligibility check failed:', err);
    } finally {
      setCheckingEligibility(false);
    }
  }, [foodId]);

  // Fetch reviews list
  const fetchReviews = useCallback(async (isLoadMore = false, targetPage = 1) => {
    if (!foodId) return;
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoadingReviews(true);
      }

      const params = new URLSearchParams({
        rating: selectedStarFilter,
        sort: selectedSort,
        verifiedOnly: verifiedOnly ? 'true' : 'false',
        page: targetPage,
        limit: 12
      });

      const res = await api.get(`/reviews/food/${foodId}?${params.toString()}`);
      if (res && res.success && res.data) {
        const data = res.data;
        if (isLoadMore) {
          setReviews(prev => [...prev, ...(data.reviews || [])]);
        } else {
          setReviews(data.reviews || []);
        }
        if (data.stats) {
          setStats(data.stats);
          if (onRatingChanged) onRatingChanged(data.stats);
        }
        setTotalPages(data.pagination?.totalPages || 1);
        setPage(targetPage);
      }
    } catch (err) {
      console.warn('Failed to fetch food reviews:', err);
    } finally {
      setLoadingReviews(false);
      setLoadingMore(false);
    }
  }, [foodId, selectedStarFilter, selectedSort, verifiedOnly, onRatingChanged]);

  useEffect(() => {
    fetchReviews(false, 1);
    checkCustomerEligibility();
  }, [fetchReviews, checkCustomerEligibility]);

  // Real-time synchronization with Socket.IO
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleRatingUpdated = (data) => {
      if (data && String(data.foodItemId) === String(foodId)) {
        if (data.stats) {
          setStats(data.stats);
          if (onRatingChanged) onRatingChanged(data.stats);
        }
      }
    };

    const handleReviewCreated = (data) => {
      if (data && String(data.foodItem?._id || data.foodItem || data.foodItemId) === String(foodId)) {
        fetchReviews(false, 1);
      }
    };

    const handleReviewUpdated = (data) => {
      if (!data) return;
      setReviews(prev =>
        prev.map(r => (String(r._id) === String(data._id) ? { ...r, ...data } : r))
      );
    };

    const handleReviewDeleted = (data) => {
      if (data && String(data.foodItemId) === String(foodId)) {
        setReviews(prev => prev.filter(r => String(r._id) !== String(data.reviewId)));
      }
    };

    const handleReactionUpdated = (data) => {
      if (!data?.reviewId) return;
      setReviews(prev =>
        prev.map(r => {
          if (String(r._id) === String(data.reviewId)) {
            return {
              ...r,
              reactionSummary: data.reactionSummary,
              userReaction: data.activeType
            };
          }
          return r;
        })
      );
    };

    socket.on('food_rating_updated', handleRatingUpdated);
    socket.on('review_created', handleReviewCreated);
    socket.on('review_updated', handleReviewUpdated);
    socket.on('review_deleted', handleReviewDeleted);
    socket.on('review_reaction_updated', handleReactionUpdated);

    return () => {
      socket.off('food_rating_updated', handleRatingUpdated);
      socket.off('review_created', handleReviewCreated);
      socket.off('review_updated', handleReviewUpdated);
      socket.off('review_deleted', handleReviewDeleted);
      socket.off('review_reaction_updated', handleReactionUpdated);
    };
  }, [foodId, fetchReviews, onRatingChanged]);

  // Handle local image file selections
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    // Validate type and size (max 8MB per file)
    const validFiles = files.filter(file => {
      const isAllowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.type);
      const isSizeOk = file.size <= 8 * 1024 * 1024;
      return isAllowed && isSizeOk;
    });

    if (validFiles.length < files.length) {
      setFormError('Some images were skipped. Only JPG, PNG, and WEBP under 8MB are supported.');
    }

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result].slice(0, 5));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImagePreview = (index) => {
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Submit Review Form
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!ratingInput || ratingInput < 1 || ratingInput > 5) {
      setFormError('Please choose a rating between 1 and 5 stars.');
      return;
    }
    if (!commentInput.trim()) {
      setFormError('Please write your review feedback.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        foodItemId: foodId,
        rating: ratingInput,
        title: titleInput.trim(),
        comment: commentInput.trim(),
        images: imagePreviews
      };

      const res = await api.post('/reviews', payload);
      if (res && res.success) {
        setFormSuccess(res.message || 'Thank you! Your review has been published.');
        setIsEditing(false);
        checkCustomerEligibility();
        fetchReviews(false, 1);
        if (res.data?.stats) {
          setStats(res.data.stats);
          if (onRatingChanged) onRatingChanged(res.data.stats);
        }
      } else {
        setFormError(res?.message || 'Failed to submit review.');
      }
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Customer Review
  const handleDeleteReview = async () => {
    if (!eligibility.existingReview?._id) return;
    if (!window.confirm('Are you sure you want to delete your review?')) return;

    try {
      setDeleting(true);
      const res = await api.delete(`/reviews/${eligibility.existingReview._id}`);
      if (res && res.success) {
        setFormSuccess('Your review was successfully removed.');
        setTitleInput('');
        setCommentInput('');
        setImagePreviews([]);
        setIsEditing(false);
        checkCustomerEligibility();
        fetchReviews(false, 1);
        if (res.data?.stats) {
          setStats(res.data.stats);
          if (onRatingChanged) onRatingChanged(res.data.stats);
        }
      }
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to delete review');
    } finally {
      setDeleting(false);
    }
  };

  // Toggle Reaction on Review
  const handleToggleReaction = async (reviewId, type) => {
    const token = localStorage.getItem('pjm_customer_token');
    if (!token) {
      alert('Please log in to react to reviews.');
      return;
    }

    try {
      setReactingReviewId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/react`, { type });
      if (res && res.success && res.data) {
        setReviews(prev =>
          prev.map(r => {
            if (String(r._id) === String(reviewId)) {
              return {
                ...r,
                reactionSummary: res.data.reactionSummary,
                userReaction: res.data.activeType
              };
            }
            return r;
          })
        );
      }
    } catch (err) {
      console.warn('Reaction failed:', err);
    } finally {
      setReactingReviewId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] w-screen h-screen bg-slate-900/60 backdrop-blur-md flex flex-col overflow-hidden animate-in fade-in duration-200">
      {/* ============================================================== */}
      {/* FULL-SCREEN STICKY TOP NAVIGATION BAR */}
      {/* ============================================================== */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 shadow-xs flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition active:scale-95 shadow-2xs"
        >
          <ArrowLeft size={16} className="text-[#8F2638]" />
          <span>Back to Food Menu</span>
        </button>

        {/* Center Title & Rating Badge */}
        <div className="flex items-center space-x-3 max-w-md truncate">
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 hidden sm:block">
            <img
              src={foodItem?.imageUrl || '/logo.jpg'}
              alt={foodName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="truncate">
            <h2 className="font-bold text-slate-900 text-sm truncate">{foodName}</h2>
            <div className="flex items-center space-x-2 text-[11px] text-slate-500">
              <span>{vendorName}</span>
              <span>•</span>
              <span className="flex items-center text-amber-600 font-bold">
                <Star size={11} className="fill-amber-400 text-amber-400 mr-1" />
                {(stats.averageRating || 4.8).toFixed(1)} ({stats.totalReviews || 0} reviews)
              </span>
            </div>
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition border border-transparent hover:border-slate-200"
          title="Close Full Screen Reviews"
        >
          <X size={20} />
        </button>
      </header>

      {/* ============================================================== */}
      {/* FULL-SCREEN SCROLLABLE CONTENT BODY */}
      {/* ============================================================== */}
      <main className="flex-1 overflow-y-auto bg-[#FFFAFA]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
          {/* DISH OVERVIEW HERO CARD */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row gap-6 items-start">
            <div className="w-full md:w-56 h-48 sm:h-52 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative">
              <img
                src={foodItem?.imageUrl || '/logo.jpg'}
                alt={foodName}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 left-2 px-2.5 py-0.5 bg-emerald-700/90 backdrop-blur-xs text-white text-[10px] font-bold rounded-full shadow-xs">
                100% Satvik Ahimsa
              </span>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <span className="text-[11px] font-bold text-brand-700 uppercase tracking-wider">
                  {foodItem?.category?.name || 'Pure Satvik Dining'}
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                  {foodName}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {foodItem?.description || 'Authentic Jain meal cooked strictly in segregated utensils without onions, garlic, or root vegetables.'}
                </p>
              </div>

              {/* Kitchen & Deliveries */}
              <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                <div className="flex items-center space-x-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-medium">
                  <Store size={14} className="text-brand-600" />
                  <span>Kitchen: <strong className="text-slate-900">{vendorName}</strong></span>
                </div>

                <div className="flex items-center space-x-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-medium">
                  <Train size={14} className="text-brand-600" />
                  <span>Seat Berth Delivery at Station Halts</span>
                </div>
              </div>

              {/* Jain Ahimsa Badges */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(foodItem?.jainTags || ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables']).map(tag => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-[10px] font-bold"
                  >
                    ✓ {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* RATING DISTRIBUTION & OVERALL SCORE */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Big Rating Block */}
            <div className="text-center md:border-r border-slate-200 md:pr-6">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Overall Rating
              </span>
              <div className="text-5xl font-black font-mono text-slate-900 tracking-tight mt-1">
                {(stats.averageRating || 4.8).toFixed(1)}
              </div>
              <div className="flex items-center justify-center space-x-1 text-amber-400 my-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={18}
                    className={
                      star <= Math.round(stats.averageRating || 5)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200'
                    }
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500 font-semibold">
                Based on {stats.totalReviews || 0} customer reviews
              </p>
            </div>

            {/* 5-to-1 Star Percentage Bars */}
            <div className="md:col-span-2 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const pct = stats.percentages?.[star] || 0;
                const count = stats.distribution?.[star] || 0;
                return (
                  <div key={star} className="flex items-center text-xs space-x-3">
                    <span className="w-10 text-xs font-bold text-slate-700 text-right">
                      {star} ★
                    </span>
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-20 text-[11px] text-slate-500 font-mono text-right whitespace-nowrap">
                      {pct}% ({count})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ============================================================== */}
          {/* RATE THIS PRODUCT SECTION (ALLOWS ANY CUSTOMER) */}
          {/* ============================================================== */}
          <div className="bg-gradient-to-br from-amber-50/70 via-white to-orange-50/50 rounded-3xl p-6 sm:p-7 border border-amber-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                  <Star size={18} className="fill-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Rate This Food & Share Your Experience
                  </h3>
                  <p className="text-xs text-slate-500">
                    Your feedback guides thousands of Jain railway passengers
                  </p>
                </div>
              </div>

              {eligibility.existingReview && !isEditing && (
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-300 self-start sm:self-auto">
                  You Reviewed This Dish
                </span>
              )}
            </div>

            {/* Success and Error Alerts */}
            {formSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span className="font-medium">{formSuccess}</span>
              </div>
            )}
            {formError && (
              <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-900 rounded-2xl text-xs flex items-center gap-2 animate-in fade-in">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            {/* Existing Review Display & Edit Options */}
            {eligibility.existingReview && !isEditing ? (
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-1.5 text-amber-500">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={16}
                        className={
                          star <= (eligibility.existingReview.foodRating || 5)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                        }
                      />
                    ))}
                    <span className="text-xs font-bold text-slate-800 ml-1.5">
                      {eligibility.existingReview.foodRating || 5}.0
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-3 py-1.5 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-xl flex items-center gap-1.5 transition"
                    >
                      <Edit3 size={13} />
                      <span>Edit My Review</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteReview}
                      disabled={deleting}
                      className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      <span>{deleting ? 'Deleting...' : 'Delete'}</span>
                    </button>
                  </div>
                </div>

                {eligibility.existingReview.title && (
                  <h4 className="font-bold text-sm text-slate-900">
                    {eligibility.existingReview.title}
                  </h4>
                )}
                <p className="text-xs text-slate-700 leading-relaxed italic">
                  "{eligibility.existingReview.comment}"
                </p>

                {eligibility.existingReview.images?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {eligibility.existingReview.images.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt="customer photo"
                        className="w-16 h-16 object-cover rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:opacity-90"
                        onClick={() => window.open(img, '_blank')}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Submission Form */
              <div>
                {!isLoggedIn ? (
                  <div className="p-6 bg-white/90 rounded-2xl border border-slate-200 text-center space-y-2">
                    <p className="text-xs font-bold text-slate-800">
                      Please log in with your customer account to rate and review this food item.
                    </p>
                    <a
                      href="/login"
                      className="inline-block px-5 py-2 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs rounded-xl shadow-xs transition"
                    >
                      Log In to Review
                    </a>
                  </div>
                ) : checkingEligibility ? (
                  <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center">
                    <Loader2 size={18} className="animate-spin mx-auto text-brand-600 mb-1" />
                    <p className="text-xs text-slate-500">Checking review status...</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    {/* Star Rating Interaction */}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Your Star Rating *
                      </label>
                      <div className="flex items-center space-x-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingInput(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="p-1 transition-transform hover:scale-115 active:scale-95 focus:outline-hidden"
                          >
                            <Star
                              size={28}
                              className={`${
                                star <= (hoverRating || ratingInput)
                                  ? 'fill-amber-400 text-amber-400 drop-shadow-xs'
                                  : 'text-slate-300'
                              } transition-colors`}
                            />
                          </button>
                        ))}
                        <span className="text-sm font-black font-mono text-slate-800 ml-2">
                          {hoverRating || ratingInput}.0 / 5.0
                        </span>
                      </div>
                      <p className="text-xs text-amber-800 font-bold mt-1">
                        {RATING_DESCRIPTIONS[hoverRating || ratingInput]}
                      </p>
                    </div>

                    {/* Headline */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Review Title (Optional)
                      </label>
                      <input
                        type="text"
                        value={titleInput}
                        onChange={(e) => setTitleInput(e.target.value)}
                        placeholder="e.g. Delicious warm dal baati delivered right at Berth 34"
                        className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden text-slate-800"
                        maxLength={120}
                      />
                    </div>

                    {/* Review Description */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Write Your Detailed Review *
                      </label>
                      <textarea
                        rows={3}
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="Describe the taste, Jain Ahimsa purity, aroma, freshness, and train delivery..."
                        className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden text-slate-800 resize-none leading-relaxed"
                        maxLength={1200}
                        required
                      />
                    </div>

                    {/* Photo Upload Section */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <Camera size={14} className="text-slate-500" />
                          <span>Upload Food Photographs (Optional, up to 5)</span>
                        </label>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {imagePreviews.length}/5 uploaded
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2.5 items-center">
                        {imagePreviews.map((img, i) => (
                          <div
                            key={i}
                            className="relative w-20 h-20 rounded-2xl overflow-hidden border border-slate-300 shadow-2xs group"
                          >
                            <img src={img} alt="preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeImagePreview(i)}
                              className="absolute top-1 right-1 p-1 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full transition"
                              title="Remove image"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ))}

                        {imagePreviews.length < 5 && (
                          <label className="w-20 h-20 rounded-2xl border-2 border-dashed border-slate-300 hover:border-amber-400 flex flex-col items-center justify-center cursor-pointer bg-white/70 hover:bg-amber-50/50 transition">
                            <Camera size={18} className="text-slate-400 mb-0.5" />
                            <span className="text-[10px] font-bold text-slate-500">+ Photo</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp"
                              onChange={handleImageSelect}
                              className="hidden"
                              multiple
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Footer Info & Submission */}
                    <div className="flex items-center justify-between pt-2 border-t border-amber-200/50 flex-wrap gap-2">
                      <div className="flex items-center space-x-1.5 text-xs font-semibold">
                        {eligibility.isVerifiedPurchase ? (
                          <span className="text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                            <ShieldCheck size={14} className="text-emerald-600" />
                            Verified Purchase Badge Will Be Displayed
                          </span>
                        ) : (
                          <span className="text-slate-600 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                            Customer Review (General Experience)
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => setIsEditing(false)}
                            className="px-4 py-2 text-xs text-slate-600 hover:text-slate-800 font-bold"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50 flex items-center space-x-2"
                        >
                          {submitting ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              <span>Submitting Review...</span>
                            </>
                          ) : (
                            <span>{isEditing ? 'Update Review' : 'Submit Review'}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* CUSTOMER REVIEWS FEED & REAL-TIME INTERACTIONS */}
          {/* ============================================================== */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-lg">
                  Customer Reviews ({reviews.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Real feedback with passenger photographs, vendor responses, and admin verifications
                </p>
              </div>

              {/* Sorting & Filter Controls */}
              <div className="flex items-center space-x-2">
                <select
                  value={selectedSort}
                  onChange={(e) => setSelectedSort(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 shadow-2xs focus:outline-hidden"
                >
                  <option value="recent">Most Recent</option>
                  <option value="highest">Highest Rated</option>
                  <option value="lowest">Lowest Rated</option>
                  <option value="helpful">Most Helpful</option>
                </select>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-400 mr-1 flex items-center gap-1">
                <Filter size={12} />
                <span>Filter:</span>
              </span>
              {['all', '5', '4', '3', '2', '1'].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSelectedStarFilter(star)}
                  className={`px-3 py-1 text-xs font-bold rounded-full transition ${
                    selectedStarFilter === star
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {star === 'all' ? 'All Stars' : `${star} ★`}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setVerifiedOnly(!verifiedOnly)}
                className={`px-3 py-1 text-xs font-bold rounded-full transition flex items-center gap-1 ${
                  verifiedOnly
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck size={13} />
                <span>Verified Purchases Only</span>
              </button>
            </div>

            {/* Reviews Cards List */}
            {loadingReviews ? (
              <div className="py-12 bg-white rounded-3xl border border-[#F1D9DC] text-center">
                <Loader2 size={24} className="animate-spin text-[#C94C5A] mx-auto mb-2" />
                <p className="text-xs font-semibold text-[#66565A]">Loading customer reviews...</p>
              </div>
            ) : reviews.length === 0 ? (
              <div className="py-12 bg-white rounded-3xl border border-dashed border-slate-300 text-center space-y-2">
                <MessageSquare size={36} className="text-slate-300 mx-auto" />
                <h4 className="font-bold text-slate-800 text-sm">No reviews found for this selection</h4>
                <p className="text-xs text-slate-500">
                  Be the first traveler to share your rating and review for this food!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3.5 hover:border-slate-300 transition"
                  >
                    {/* Passenger Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#C94C5A] to-[#8F2638] text-white font-bold flex items-center justify-center text-sm shadow-xs uppercase">
                          {(rev.customer?.name || 'P')[0]}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-sm text-slate-900">
                              {rev.customer?.name || 'Passenger'}
                            </span>
                            {rev.isVerified ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <ShieldCheck size={11} className="text-emerald-600" />
                                Verified Purchase
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                                Customer Review
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                            {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Star Rating Badge */}
                      <div className="flex items-center space-x-1 text-amber-400 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200/80">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={13}
                            className={
                              star <= (rev.foodRating || 5)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200'
                            }
                          />
                        ))}
                        <span className="text-xs font-black text-amber-800 ml-1">
                          {rev.foodRating || 5}.0
                        </span>
                      </div>
                    </div>

                    {/* Title & Comment */}
                    {rev.title && (
                      <h4 className="font-bold text-slate-900 text-sm leading-snug">
                        {rev.title}
                      </h4>
                    )}
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {rev.comment}
                    </p>

                    {/* Customer-Uploaded Photographs */}
                    {rev.images && rev.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.images.map((img, i) => (
                          <img
                            key={i}
                            src={img}
                            alt="customer food photograph"
                            className="w-20 h-20 object-cover rounded-2xl border border-slate-200 shadow-2xs cursor-pointer hover:opacity-90 hover:scale-105 transition"
                            onClick={() => window.open(img, '_blank')}
                          />
                        ))}
                      </div>
                    )}

                    {/* Official Vendor Response */}
                    {rev.vendorReply && (
                      <div className="p-3.5 bg-amber-50/70 border-l-4 border-amber-500 rounded-r-2xl space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-amber-950 flex items-center gap-1.5">
                            <Store size={13} className="text-amber-600" />
                            <span>Vendor Response — {rev.vendor?.kitchenName || vendorName}</span>
                          </span>
                          {rev.vendorRepliedAt && (
                            <span className="text-[10px] text-amber-800 font-mono">
                              {new Date(rev.vendorRepliedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 italic leading-relaxed">
                          "{rev.vendorReply}"
                        </p>
                      </div>
                    )}

                    {/* Official Admin Response */}
                    {rev.adminReply && (
                      <div className="p-3.5 bg-[#FFF3F3] border-l-4 border-[#8F2638] rounded-r-2xl space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#24151A] flex items-center gap-1.5">
                            <ShieldCheck size={14} className="text-[#8F2638]" />
                            <span>Official Admin Response — Pavitra Jain Meals Support</span>
                          </span>
                          {rev.adminRepliedAt && (
                            <span className="text-[10px] text-[#8F2638] font-mono">
                              {new Date(rev.adminRepliedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#66565A] italic leading-relaxed">
                          "{rev.adminReply}"
                        </p>
                      </div>
                    )}

                    {/* Reaction Buttons Bar */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleReaction(rev._id, 'HELPFUL')}
                          disabled={reactingReviewId === rev._id}
                          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold transition ${
                            rev.userReaction === 'HELPFUL'
                              ? 'bg-[#C94C5A] text-white shadow-xs'
                              : 'bg-[#FFF3F3] hover:bg-[#FCE8E8] text-[#66565A]'
                          }`}
                        >
                          <ThumbsUp size={12} />
                          <span>Helpful ({rev.reactionSummary?.HELPFUL || 0})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleReaction(rev._id, 'APPRECIATE')}
                          disabled={reactingReviewId === rev._id}
                          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold transition ${
                            rev.userReaction === 'APPRECIATE'
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          <Heart size={12} />
                          <span>Appreciate ({rev.reactionSummary?.APPRECIATE || 0})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleReaction(rev._id, 'THANK_YOU')}
                          disabled={reactingReviewId === rev._id}
                          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold transition ${
                            rev.userReaction === 'THANK_YOU'
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          <Flower2 size={12} />
                          <span>Thank You ({rev.reactionSummary?.THANK_YOU || 0})</span>
                        </button>
                      </div>

                      <span className="text-[11px] text-slate-400 font-medium">
                        {(rev.reactionSummary?.total || 0)} passenger interactions
                      </span>
                    </div>
                  </div>
                ))}

                {/* Load More Button */}
                {page < totalPages && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => fetchReviews(true, page + 1)}
                      disabled={loadingMore}
                      className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs rounded-full shadow-xs transition inline-flex items-center space-x-2 disabled:opacity-50"
                    >
                      {loadingMore ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Loading More Reviews...</span>
                        </>
                      ) : (
                        <span>Load More Reviews</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
