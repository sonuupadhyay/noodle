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
  Image as ImageIcon,
  X,
  Loader2,
  Lock
} from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';

const RATING_LABELS = {
  5: '5 - Exceptional Pure Satvik Taste & Ahimsa Purity',
  4: '4 - Very Good & Fresh Jain Meal',
  3: '3 - Satisfactory Jain Train Food',
  2: '2 - Needs Improvement',
  1: '1 - Poor Experience'
};

export default function FoodReviewsSection({ foodItemId, foodName, vendorName, onRatingChanged }) {
  // Review List State
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: 4.8,
    totalReviews: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [selectedStarFilter, setSelectedStarFilter] = useState('all');
  const [selectedSort, setSelectedSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  // Review Form & Eligibility State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [eligibility, setEligibility] = useState({
    eligible: false,
    reason: '',
    existingReview: null,
    isVerified: false
  });
  const [checkingEligibility, setCheckingEligibility] = useState(true);

  // Form inputs
  const [ratingInput, setRatingInput] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [titleInput, setTitleInput] = useState('');
  const [commentInput, setCommentInput] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');
  const [isEditing, setIsEditing] = useState(false);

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
      const res = await api.get(`/reviews/eligibility/${foodItemId}`);
      if (res && res.success) {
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
  }, [foodItemId]);

  // Fetch reviews list
  const fetchReviews = useCallback(async (isLoadMore = false, targetPage = 1) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoadingReviews(true);
      }

      const params = new URLSearchParams({
        rating: selectedStarFilter,
        sort: selectedSort,
        page: targetPage,
        limit: 10
      });

      const res = await api.get(`/reviews/food/${foodItemId}?${params.toString()}`);
      if (res && res.success) {
        const data = res.data;
        if (isLoadMore) {
          setReviews(prev => [...prev, ...(data.reviews || [])]);
        } else {
          setReviews(data.reviews || []);
        }
        if (data.stats) {
          setStats(data.stats);
          if (onRatingChanged) {
            onRatingChanged(data.stats);
          }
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
  }, [foodItemId, selectedStarFilter, selectedSort, onRatingChanged]);

  useEffect(() => {
    fetchReviews(false, 1);
    checkCustomerEligibility();
  }, [fetchReviews, checkCustomerEligibility]);

  // Real-time synchronization with Socket.IO
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleRatingUpdated = (data) => {
      if (data && String(data.foodItemId) === String(foodItemId)) {
        if (data.stats) {
          setStats(data.stats);
          if (onRatingChanged) onRatingChanged(data.stats);
        }
      }
    };

    const handleReviewCreated = (data) => {
      if (data && String(data.foodItemId) === String(foodItemId)) {
        fetchReviews(false, 1);
      }
    };

    const handleReviewUpdated = () => {
      fetchReviews(false, 1);
    };

    socket.on('food_rating_updated', handleRatingUpdated);
    socket.on('review_created', handleReviewCreated);
    socket.on('review_updated', handleReviewUpdated);

    return () => {
      socket.off('food_rating_updated', handleRatingUpdated);
      socket.off('review_created', handleReviewCreated);
      socket.off('review_updated', handleReviewUpdated);
    };
  }, [foodItemId, fetchReviews, onRatingChanged]);

  // Handle local image attachment
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const newPreviews = [];
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push(reader.result);
        if (newPreviews.length === files.length) {
          setImagePreviews(prev => [...prev, ...newPreviews].slice(0, 3));
          setImageFiles(prev => [...prev, ...files].slice(0, 3));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImagePreview = (index) => {
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
    setImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Submit Review Form
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!ratingInput || ratingInput < 1 || ratingInput > 5) {
      setFormError('Please choose a star rating from 1 to 5.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        foodItemId,
        rating: ratingInput,
        title: titleInput.trim(),
        comment: commentInput.trim(),
        images: imagePreviews
      };

      const res = await api.post('/reviews', payload);
      if (res && res.success) {
        setFormSuccess(res.message || 'Thank you! Your verified rating & review has been published.');
        setIsEditing(false);
        checkCustomerEligibility();
        fetchReviews(false, 1);
        if (res.data?.stats) {
          setStats(res.data.stats);
          if (onRatingChanged) onRatingChanged(res.data.stats);
        }
      } else {
        setFormError(res?.message || 'Failed to submit review. Please try again.');
      }
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete My Review
  const handleDeleteReview = async () => {
    if (!eligibility.existingReview?._id) return;
    if (!window.confirm('Are you sure you want to delete your review?')) return;

    try {
      setDeleting(true);
      const res = await api.delete(`/reviews/${eligibility.existingReview._id}`);
      if (res && res.success) {
        setFormSuccess('Review removed successfully.');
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

  return (
    <div className="space-y-6 pt-4 border-t border-slate-200">
      {/* ============================================================== */}
      {/* 1. RATE THIS PRODUCT & SHARE YOUR EXPERIENCE */}
      {/* ============================================================== */}
      <div className="bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 rounded-2xl p-5 border border-amber-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Star size={16} className="fill-white" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Rate This Product & Share Your Experience
              </h3>
              <p className="text-[11px] text-slate-500">
                Help fellow Jain passengers choose authentic Ahimsa certified meals
              </p>
            </div>
          </div>
          {eligibility.existingReview && !isEditing && (
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-300">
              Reviewed by You
            </span>
          )}
        </div>

        {/* Status Banners */}
        {formSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{formSuccess}</span>
          </div>
        )}
        {formError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2 animate-fadeIn">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Existing review display if already reviewed and not currently editing */}
        {eligibility.existingReview && !isEditing ? (
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={15}
                    className={i < (eligibility.existingReview.foodRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                  />
                ))}
                <span className="text-xs font-bold text-slate-800 ml-1">
                  {eligibility.existingReview.foodRating || 5}.0
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-2.5 py-1 text-[11px] font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg flex items-center gap-1 transition"
                >
                  <Edit3 size={12} />
                  <span>Edit My Review</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteReview}
                  disabled={deleting}
                  className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg flex items-center gap-1 transition disabled:opacity-50"
                >
                  <Trash2 size={12} />
                  <span>{deleting ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </div>

            {eligibility.existingReview.title && (
              <h5 className="font-bold text-slate-900 text-xs">
                {eligibility.existingReview.title}
              </h5>
            )}
            {eligibility.existingReview.comment && (
              <p className="text-xs text-slate-600 leading-relaxed italic">
                "{eligibility.existingReview.comment}"
              </p>
            )}
            {eligibility.existingReview.images?.length > 0 && (
              <div className="flex gap-2 pt-1">
                {eligibility.existingReview.images.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt="review attachment"
                    className="w-14 h-14 object-cover rounded-lg border border-slate-200"
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Submission Form */
          <div>
            {!isLoggedIn ? (
              <div className="p-4 bg-white/80 rounded-xl border border-slate-200 text-center space-y-2">
                <Lock size={20} className="mx-auto text-slate-400" />
                <p className="text-xs font-semibold text-slate-700">
                  Please log in with your passenger account to write a verified review.
                </p>
                <a
                  href="/login"
                  className="inline-block px-4 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-full shadow-xs transition"
                >
                  Login to Review
                </a>
              </div>
            ) : checkingEligibility ? (
              <div className="p-4 bg-white/80 rounded-xl border border-slate-200 text-center">
                <Loader2 size={18} className="animate-spin mx-auto text-brand-600 mb-1" />
                <p className="text-[11px] text-slate-500">Checking verified purchase status...</p>
              </div>
            ) : !eligibility.eligible && !eligibility.existingReview ? (
              <div className="p-3.5 bg-white/90 rounded-xl border border-amber-200/80 text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <ShieldCheck size={14} className="text-amber-600" />
                  <span>Verified Purchase Policy</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Only passengers with a confirmed and delivered train order for <span className="font-semibold text-slate-700">{foodName}</span> can submit a verified review. Order this dish on your upcoming journey to share your review!
                </p>
              </div>
            ) : (
              /* Verified Review Entry Form */
              <form onSubmit={handleSubmitReview} className="space-y-3.5">
                {/* 5 Clickable Stars */}
                <div>
                  <div className="flex items-center space-x-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingInput(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 transition-transform hover:scale-110 active:scale-95 focus:outline-hidden"
                      >
                        <Star
                          size={24}
                          className={`${
                            star <= (hoverRating || ratingInput)
                              ? 'fill-amber-400 text-amber-400 drop-shadow-xs'
                              : 'text-slate-300'
                          } transition-colors`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-slate-700 ml-2">
                      {hoverRating || ratingInput}.0 / 5.0
                    </span>
                  </div>
                  <p className="text-[10px] text-amber-800 font-semibold mt-1">
                    {RATING_LABELS[hoverRating || ratingInput]}
                  </p>
                </div>

                {/* Review Title */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Review Headline (Optional)
                  </label>
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="e.g., Authentic Satvik taste delivered warm at station"
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden text-slate-800"
                    maxLength={100}
                  />
                </div>

                {/* Review Text */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Detailed Customer Review *
                  </label>
                  <textarea
                    rows={3}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Share your experience with the taste, pure Jain packaging, hygiene, and coach berth delivery coordination..."
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden text-slate-800 resize-none leading-relaxed"
                    maxLength={1000}
                    required
                  />
                </div>

                {/* Optional Image Upload */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <Camera size={13} className="text-slate-500" />
                      <span>Upload Meal Photos (Optional, Max 3)</span>
                    </label>
                    <span className="text-[10px] text-slate-400">
                      {imagePreviews.length}/3 photos
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 items-center">
                    {imagePreviews.map((img, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-300 group">
                        <img src={img} alt="preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeImagePreview(i)}
                          className="absolute top-1 right-1 p-1 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full transition"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}

                    {imagePreviews.length < 3 && (
                      <label className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 hover:border-amber-400 flex flex-col items-center justify-center cursor-pointer bg-white/70 hover:bg-amber-50/50 transition">
                        <Camera size={16} className="text-slate-400 mb-0.5" />
                        <span className="text-[9px] font-bold text-slate-500">+ Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          className="hidden"
                          multiple
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Verified Purchase Tag & Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-amber-200/50">
                  <div className="flex items-center space-x-1.5 text-[11px] text-emerald-700 font-semibold">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    <span>Verified Passenger Review</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50 flex items-center space-x-1.5"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Publishing...</span>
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
      {/* 2. CUSTOMER RATINGS & REVIEWS BREAKDOWN */}
      {/* ============================================================== */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              Customer Ratings & Reviews
            </h4>
            <p className="text-[11px] text-slate-500">
              Aggregated from authentic passenger feedback
            </p>
          </div>
          <div className="flex items-center space-x-1 text-emerald-700 text-xs font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <ShieldCheck size={13} />
            <span>100% Verified Purchases</span>
          </div>
        </div>

        {/* Aggregate Ratings & 5-to-1 Star Percentage Bars */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          {/* Big Average Score */}
          <div className="text-center sm:border-r border-slate-200 sm:pr-4">
            <div className="text-3xl font-black font-mono text-slate-900 tracking-tight">
              {(stats.averageRating || 4.8).toFixed(1)}
            </div>
            <div className="flex items-center justify-center space-x-0.5 text-amber-400 my-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={14}
                  className={i < Math.round(stats.averageRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                />
              ))}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Based on {stats.totalReviews || 0} reviews
            </p>
          </div>

          {/* Star Distribution Progress Bars */}
          <div className="sm:col-span-2 space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const pct = stats.percentages?.[star] || 0;
              const count = stats.distribution?.[star] || 0;
              return (
                <div key={star} className="flex items-center text-xs space-x-2">
                  <span className="w-6 text-[11px] font-semibold text-slate-600 text-right">
                    {star} ★
                  </span>
                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-[10px] text-slate-500 font-mono text-right whitespace-nowrap">
                    {pct}% ({count})
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {/* Star Filter Pills */}
          <div className="flex flex-wrap gap-1">
            {['all', '5', '4', '3', '2', '1'].map((star) => (
              <button
                key={star}
                onClick={() => setSelectedStarFilter(star)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition ${
                  selectedStarFilter === star
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {star === 'all' ? 'All Reviews' : `${star} ★`}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <select
            value={selectedSort}
            onChange={(e) => setSelectedSort(e.target.value)}
            className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-brand-500"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </div>

        {/* Reviews List */}
        {loadingReviews ? (
          <div className="py-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <Loader2 size={16} className="animate-spin text-brand-600" />
            <span>Loading verified passenger reviews...</span>
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-200/80 text-center space-y-1">
            <MessageSquare size={20} className="mx-auto text-slate-300" />
            <p className="text-xs font-bold text-slate-700">No reviews found for this filter</p>
            <p className="text-[11px] text-slate-400">
              Be the first passenger to share a verified Ahimsa review!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev._id}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5 hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-slate-900">
                        {rev.customer?.name || 'Verified Passenger'}
                      </span>
                      {rev.isVerified && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          <ShieldCheck size={10} className="text-emerald-600" />
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-1 text-amber-400 mt-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={12}
                          className={i < (rev.foodRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                        />
                      ))}
                      <span className="text-[10px] text-slate-400 font-mono ml-1.5">
                        {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {rev.title && (
                  <h5 className="font-bold text-xs text-slate-900">{rev.title}</h5>
                )}

                <p className="text-xs text-slate-600 leading-relaxed">
                  {rev.comment}
                </p>

                {/* Uploaded Photos */}
                {rev.images && rev.images.length > 0 && (
                  <div className="flex gap-2 pt-1">
                    {rev.images.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt="review attachment"
                        className="w-14 h-14 object-cover rounded-xl border border-slate-200 cursor-pointer hover:opacity-90 transition"
                        onClick={() => window.open(img, '_blank')}
                      />
                    ))}
                  </div>
                )}

                {/* Vendor Official Response */}
                {rev.vendorReply && (
                  <div className="mt-2 p-2.5 bg-slate-50 border-l-2 border-brand-600 rounded-r-xl space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-brand-900">
                        Response from Kitchen ({rev.vendor?.kitchenName || vendorName || 'Vendor Kitchen'}):
                      </span>
                      {rev.vendorRepliedAt && (
                        <span className="text-[9px] text-slate-400">
                          {new Date(rev.vendorRepliedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {rev.vendorReply}
                    </p>
                  </div>
                )}
              </div>
            ))}

            {/* Load More Button */}
            {page < totalPages && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => fetchReviews(true, page + 1)}
                  disabled={loadingMore}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 mx-auto disabled:opacity-50"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Loading...</span>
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
  );
}
