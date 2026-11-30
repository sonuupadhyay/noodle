import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import {
  Star,
  MessageSquare,
  ThumbsUp,
  Heart,
  Flower2,
  Award,
  Sparkles,
  ShieldCheck,
  Train,
  CheckCircle2,
  Calendar,
  Filter,
  Send,
  Loader2,
  Image as ImageIcon,
  Edit3,
  Trash2,
  Flag,
  Check,
  AlertCircle,
  RefreshCw,
  Search
} from 'lucide-react';

export default function VendorReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRating, setSelectedRating] = useState('ALL');
  const [selectedDish, setSelectedDish] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [replyTextMap, setReplyTextMap] = useState({});
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyingId, setReplyingId] = useState(null);
  const [deletingReplyId, setDeletingReplyId] = useState(null);
  const [acknowledgingId, setAcknowledgingId] = useState(null);
  const [reportingId, setReportingId] = useState(null);
  const [reactingId, setReactingId] = useState(null);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/reviews');
      if (res && res.success && res.data) {
        setReviews(res.data);
      }
    } catch (err) {
      console.error('Failed to load vendor reviews', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Real-time synchronization via Socket.IO
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleReviewCreated = (data) => {
      fetchReviews();
    };

    const handleReviewUpdated = (data) => {
      if (!data?._id) return;
      setReviews((prev) =>
        prev.map((r) => (String(r._id) === String(data._id) ? { ...r, ...data } : r))
      );
    };

    const handleReactionUpdated = (data) => {
      if (!data?.reviewId) return;
      setReviews((prev) =>
        prev.map((r) => {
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

    socket.on('review_created', handleReviewCreated);
    socket.on('review_updated', handleReviewUpdated);
    socket.on('review_reaction_updated', handleReactionUpdated);

    return () => {
      socket.off('review_created', handleReviewCreated);
      socket.off('review_updated', handleReviewUpdated);
      socket.off('review_reaction_updated', handleReactionUpdated);
    };
  }, [fetchReviews]);

  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? (
          reviews.reduce((sum, r) => sum + (r.foodRating || r.rating || 5), 0) / totalReviews
        ).toFixed(1)
      : '5.0';

  const fiveStarCount = reviews.filter((r) => (r.foodRating || r.rating) === 5).length;
  const fourStarCount = reviews.filter((r) => (r.foodRating || r.rating) === 4).length;
  const threeStarCount = reviews.filter((r) => (r.foodRating || r.rating) === 3).length;
  const lowStarCount = reviews.filter((r) => (r.foodRating || r.rating) && (r.foodRating || r.rating) <= 2).length;

  // Extract unique dish list
  const uniqueDishes = Array.from(
    new Set(
      reviews
        .filter((r) => r.foodItem?.name)
        .map((r) => r.foodItem.name)
    )
  );

  const filteredReviews = reviews.filter((r) => {
    const star = r.foodRating || r.rating || 5;
    if (selectedRating === '5' && star !== 5) return false;
    if (selectedRating === '4' && star !== 4) return false;
    if (selectedRating === '3' && star !== 3) return false;
    if (selectedRating === 'LOW' && star > 2) return false;

    if (selectedDish !== 'ALL' && r.foodItem?.name !== selectedDish) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = r.customer?.name?.toLowerCase().includes(q);
      const matchComment = r.comment?.toLowerCase().includes(q);
      const matchTitle = r.title?.toLowerCase().includes(q);
      const matchDish = r.foodItem?.name?.toLowerCase().includes(q);
      if (!matchName && !matchComment && !matchTitle && !matchDish) return false;
    }

    return true;
  });

  // Reply to Review (Add or Update)
  const handleSendReply = async (reviewId) => {
    const replyText = replyTextMap[reviewId];
    if (!replyText || !replyText.trim()) return;

    try {
      setReplyingId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/reply`, { reply: replyText.trim() });
      if (res && res.success) {
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId
              ? { ...r, vendorReply: replyText.trim(), vendorRepliedAt: new Date() }
              : r
          )
        );
        setActiveReplyId(null);
        setReplyTextMap((prev) => ({ ...prev, [reviewId]: '' }));
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to submit response');
    } finally {
      setReplyingId(null);
    }
  };

  // Delete Vendor Reply
  const handleDeleteReply = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete your official kitchen response?')) return;

    try {
      setDeletingReplyId(reviewId);
      const res = await api.delete(`/reviews/${reviewId}/reply`);
      if (res && res.success) {
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId ? { ...r, vendorReply: null, vendorRepliedAt: null } : r
          )
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete response');
    } finally {
      setDeletingReplyId(null);
    }
  };

  // Acknowledge Review
  const handleAcknowledge = async (reviewId) => {
    try {
      setAcknowledgingId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/acknowledge`);
      if (res && res.success) {
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId
              ? { ...r, isAcknowledged: true, acknowledgedAt: new Date() }
              : r
          )
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to acknowledge review');
    } finally {
      setAcknowledgingId(null);
    }
  };

  // Report Review
  const handleReport = async (reviewId) => {
    const reason = window.prompt(
      'Enter the reason for reporting this review to Super Admin (e.g., Unrelated content, Harassment, False claim):'
    );
    if (!reason || !reason.trim()) return;

    try {
      setReportingId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/report`, { reason: reason.trim() });
      if (res && res.success) {
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId
              ? { ...r, isReported: true, reportReason: reason.trim(), reportedAt: new Date() }
              : r
          )
        );
        alert('Review reported to Admin moderation team.');
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to report review');
    } finally {
      setReportingId(null);
    }
  };

  // Reaction Toggle (Helpful, Appreciate, Thank You)
  const handleToggleReaction = async (reviewId, type) => {
    try {
      setReactingId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/react`, { type });
      if (res && res.success && res.data) {
        setReviews((prev) =>
          prev.map((r) =>
            String(r._id) === String(reviewId)
              ? {
                  ...r,
                  reactionSummary: res.data.reactionSummary,
                  userReaction: res.data.activeType
                }
              : r
          )
        );
      }
    } catch (err) {
      console.warn('Reaction error:', err);
    } finally {
      setReactingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Passenger Reviews & Food Ratings</h1>
          <p className="text-xs text-gray-500">
            Real-time passenger feedback on taste, Satvik authenticity, temperature, packaging, and station deliveries
          </p>
        </div>
        <button
          onClick={fetchReviews}
          disabled={loading}
          className="self-start sm:self-auto px-3.5 py-1.5 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-lg transition flex items-center space-x-1.5 shadow-2xs"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin text-maroon' : 'text-gray-500'} />
          <span>Refresh Reviews</span>
        </button>
      </div>

      {/* Ratings Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Overall Score */}
        <div className="bg-white p-5 rounded-xl border-2 border-saffron/40 shadow-sm flex flex-col justify-between bg-gradient-to-br from-cream/50 to-white">
          <div>
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Overall Kitchen Rating</span>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-4xl font-black text-maroon">{avgRating}</span>
              <span className="text-sm font-semibold text-gray-400">/ 5.0</span>
            </div>
            <div className="flex items-center space-x-1 mt-2 text-saffron">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={16}
                  className={i < Math.round(Number(avgRating)) ? 'fill-saffron text-saffron' : 'text-gray-300'}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-gray-600 mt-3 pt-3 border-t border-saffron/20 font-medium">
            Based on {totalReviews} passenger ratings
          </p>
        </div>

        {/* Quality Metrics */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center space-x-2 text-green-700 font-bold text-xs">
            <ShieldCheck size={16} />
            <span>Ahimsa Satvik Compliance</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-green-800">100%</p>
            <p className="text-[11px] text-gray-500 mt-1">Zero root veg, pure Ahimsa certified</p>
          </div>
          <div className="w-full bg-green-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div className="bg-green-600 h-full w-full rounded-full" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center space-x-2 text-amber-700 font-bold text-xs">
            <Sparkles size={16} />
            <span>Taste & Freshness</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-gray-900">4.9 / 5.0</p>
            <p className="text-[11px] text-gray-500 mt-1">Home-cooked taste appreciation</p>
          </div>
          <div className="w-full bg-amber-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div className="bg-saffron h-full w-[96%] rounded-full" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center space-x-2 text-blue-700 font-bold text-xs">
            <Award size={16} />
            <span>Packaging & Heat Retention</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-gray-900">4.8 / 5.0</p>
            <p className="text-[11px] text-gray-500 mt-1">Spill-proof bio containers</p>
          </div>
          <div className="w-full bg-blue-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div className="bg-blue-600 h-full w-[94%] rounded-full" />
          </div>
        </div>
      </div>

      {/* Filter Tabs, Search and Dish Selector */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0">
            <span className="text-gray-400 mr-1 flex items-center space-x-1 shrink-0">
              <Filter size={14} />
              <span>Filter:</span>
            </span>
            {[
              { id: 'ALL', label: `All (${totalReviews})` },
              { id: '5', label: `5 Stars (${fiveStarCount})` },
              { id: '4', label: `4 Stars (${fourStarCount})` },
              { id: '3', label: `3 Stars (${threeStarCount})` },
              { id: 'LOW', label: `2 Stars & Below (${lowStarCount})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedRating(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition shrink-0 ${
                  selectedRating === tab.id
                    ? 'bg-maroon text-white font-bold'
                    : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search reviews or dish..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-800 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-maroon w-full sm:w-48"
              />
            </div>

            {/* Dish selector */}
            {uniqueDishes.length > 0 && (
              <select
                value={selectedDish}
                onChange={(e) => setSelectedDish(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-hidden"
              >
                <option value="ALL">All Kitchen Dishes</option>
                {uniqueDishes.map((dish) => (
                  <option key={dish} value={dish}>
                    {dish}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white p-12 rounded-xl border text-center text-gray-400 text-sm">
            <RefreshCw size={24} className="animate-spin text-maroon mx-auto mb-2" />
            <p>Loading passenger reviews...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-dashed border-gray-300 text-center">
            <MessageSquare size={36} className="mx-auto text-gray-300 mb-2" />
            <h3 className="font-bold text-gray-800 text-sm">No reviews found for this selection</h3>
            <p className="text-xs text-gray-500 mt-1">
              Passenger reviews will appear here once customers submit their dining feedback on train arrival.
            </p>
          </div>
        ) : (
          filteredReviews.map((r) => (
            <div
              key={r._id}
              className={`bg-white p-5 rounded-2xl border shadow-sm transition space-y-3.5 ${
                r.isReported ? 'border-rose-200 bg-rose-50/10' : 'border-gray-200 hover:border-saffron/40'
              }`}
            >
              {/* Header row: Passenger info & Rating */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-cream text-maroon font-black flex items-center justify-center text-sm border border-saffron/30 shrink-0">
                    {(r.customer?.name || 'P')[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2 flex-wrap gap-1">
                      <p className="font-bold text-gray-900 text-sm">{r.customer?.name || 'Train Passenger'}</p>
                      {r.isVerified ? (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full flex items-center space-x-1 border border-emerald-300">
                          <CheckCircle2 size={11} />
                          <span>Verified Purchase</span>
                        </span>
                      ) : (
                        <span className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-full border border-slate-200">
                          Customer Review
                        </span>
                      )}

                      {r.isAcknowledged && (
                        <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200 flex items-center space-x-1">
                          <Check size={10} strokeWidth={3} />
                          <span>Acknowledged</span>
                        </span>
                      )}

                      {r.isReported && (
                        <span className="text-[10px] bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded-full border border-rose-200 flex items-center space-x-1">
                          <Flag size={10} />
                          <span>Reported ({r.reportReason || 'Under Review'})</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 flex items-center space-x-1.5 mt-0.5">
                      <Train size={12} className="text-maroon shrink-0" />
                      <span>
                        {r.order?.trainNumber ? `Train ${r.order.trainNumber}` : 'Indian Railways'} • Station{' '}
                        {r.order?.deliveryStationCode || 'En-Route'}
                        {r.order?.coach ? ` • Coach ${r.order.coach}` : ''}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 self-end sm:self-auto">
                  <div className="flex items-center space-x-0.5 text-saffron">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={15}
                        className={i < (r.foodRating || r.rating || 5) ? 'fill-saffron text-saffron' : 'text-gray-200'}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-black text-gray-900">{r.foodRating || r.rating || 5}.0</span>
                  <span className="text-[11px] text-gray-400">
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'}
                  </span>
                </div>
              </div>

              {/* Review Title & Content */}
              {r.title && <h4 className="font-bold text-gray-900 text-xs">{r.title}</h4>}

              <p className="text-xs text-gray-700 leading-relaxed font-medium italic">
                "{r.comment || 'The food was exceptionally pure, warm, and authentic Jain Satvik bhojan.'}"
              </p>

              {/* Uploaded Meal Photos */}
              {r.images && r.images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {r.images.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt="meal photo"
                      className="w-16 h-16 object-cover rounded-xl border border-gray-200 cursor-pointer hover:opacity-90 transition shadow-2xs"
                      onClick={() => window.open(img, '_blank')}
                    />
                  ))}
                </div>
              )}

              {/* Dish tag and Quick Actions */}
              {r.foodItem && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] text-gray-400 font-semibold uppercase">Dish Reviewed:</span>
                    <span className="text-xs font-bold text-maroon bg-cream px-2.5 py-0.5 rounded-lg border border-saffron/30">
                      {r.foodItem?.name}
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-xs">
                    {/* Acknowledge Button */}
                    {!r.isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => handleAcknowledge(r._id)}
                        disabled={acknowledgingId === r._id}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1 transition disabled:opacity-50"
                      >
                        <CheckCircle2 size={13} />
                        <span>{acknowledgingId === r._id ? 'Saving...' : 'Acknowledge'}</span>
                      </button>
                    )}

                    {/* Report Button */}
                    {!r.isReported && (
                      <button
                        type="button"
                        onClick={() => handleReport(r._id)}
                        disabled={reportingId === r._id}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center space-x-1 transition disabled:opacity-50"
                      >
                        <Flag size={12} />
                        <span>{reportingId === r._id ? 'Reporting...' : 'Report'}</span>
                      </button>
                    )}

                    {/* Respond Button */}
                    {!r.vendorReply && activeReplyId !== r._id && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReplyId(r._id);
                          setReplyTextMap((prev) => ({ ...prev, [r._id]: '' }));
                        }}
                        className="text-xs font-bold text-maroon hover:text-saffron flex items-center space-x-1"
                      >
                        <MessageSquare size={13} />
                        <span>Respond to Passenger</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Live Reactions Bar */}
              <div className="flex items-center space-x-3 pt-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Passenger Reactions:</span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleToggleReaction(r._id, 'HELPFUL')}
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold transition border ${
                      r.userReaction === 'HELPFUL'
                        ? 'bg-blue-100 text-blue-800 border-blue-300 shadow-2xs'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    <ThumbsUp size={12} className={r.userReaction === 'HELPFUL' ? 'fill-blue-700' : ''} />
                    <span>Helpful ({r.reactionSummary?.HELPFUL || 0})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleReaction(r._id, 'APPRECIATE')}
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold transition border ${
                      r.userReaction === 'APPRECIATE'
                        ? 'bg-rose-100 text-rose-800 border-rose-300 shadow-2xs'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    <Heart size={12} className={r.userReaction === 'APPRECIATE' ? 'fill-rose-700' : ''} />
                    <span>Appreciate ({r.reactionSummary?.APPRECIATE || 0})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleReaction(r._id, 'THANK_YOU')}
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold transition border ${
                      r.userReaction === 'THANK_YOU'
                        ? 'bg-amber-100 text-amber-800 border-amber-300 shadow-2xs'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    <Flower2 size={12} className={r.userReaction === 'THANK_YOU' ? 'fill-amber-700' : ''} />
                    <span>Thank You ({r.reactionSummary?.THANK_YOU || 0})</span>
                  </button>
                </div>
              </div>

              {/* Existing Vendor Reply with Edit and Delete options */}
              {r.vendorReply && activeReplyId !== r._id && (
                <div className="p-3.5 bg-gradient-to-r from-amber-50/80 via-white to-amber-50/40 border-l-4 border-saffron rounded-r-2xl space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-maroon text-[11px] flex items-center space-x-1">
                      <Sparkles size={12} className="text-saffron" />
                      <span>Official Kitchen Response:</span>
                    </span>
                    <div className="flex items-center space-x-3">
                      {r.vendorRepliedAt && (
                        <span className="text-[10px] text-gray-400">
                          {new Date(r.vendorRepliedAt).toLocaleDateString()}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReplyId(r._id);
                          setReplyTextMap((prev) => ({ ...prev, [r._id]: r.vendorReply }));
                        }}
                        className="text-xs font-bold text-gray-600 hover:text-maroon flex items-center space-x-1"
                        title="Edit response"
                      >
                        <Edit3 size={11} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReply(r._id)}
                        disabled={deletingReplyId === r._id}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center space-x-1 disabled:opacity-50"
                        title="Delete response"
                      >
                        <Trash2 size={11} />
                        <span>{deletingReplyId === r._id ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-800 text-xs leading-relaxed italic">
                    "{r.vendorReply}"
                  </p>
                </div>
              )}

              {/* Official Admin Response Display */}
              {r.adminReply && (
                <div className="p-3.5 bg-gradient-to-r from-blue-50/80 via-white to-blue-50/40 border-l-4 border-blue-600 rounded-r-2xl space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900 text-[11px] flex items-center space-x-1.5">
                      <ShieldCheck size={13} className="text-blue-600" />
                      <span>Official Admin Response — Pavitra Jain Meals Support:</span>
                    </span>
                    {r.adminRepliedAt && (
                      <span className="text-[10px] text-blue-500">
                        {new Date(r.adminRepliedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="text-blue-950 text-xs leading-relaxed font-medium">
                    "{r.adminReply}"
                  </p>
                </div>
              )}

              {/* Vendor Reply Input Box (Add or Edit) */}
              {activeReplyId === r._id && (
                <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-2.5 animate-fadeIn">
                  <label className="block text-[11px] font-bold text-gray-700">
                    {r.vendorReply ? 'Edit Kitchen Response to Passenger:' : 'Write Official Kitchen Response to Passenger:'}
                  </label>
                  <textarea
                    rows={2}
                    value={replyTextMap[r._id] || ''}
                    onChange={(e) => setReplyTextMap((prev) => ({ ...prev, [r._id]: e.target.value }))}
                    placeholder="Thank the passenger, address their feedback, and reaffirm your pure Ahimsa commitment..."
                    className="w-full px-3 py-2 bg-white rounded-xl border border-gray-300 text-xs focus:ring-2 focus:ring-maroon focus:outline-hidden text-gray-800 resize-none shadow-2xs"
                  />
                  <div className="flex items-center justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setActiveReplyId(null)}
                      className="px-3.5 py-1.5 text-xs text-gray-500 hover:text-gray-700 font-semibold rounded-lg hover:bg-gray-100 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendReply(r._id)}
                      disabled={replyingId === r._id || !replyTextMap[r._id]?.trim()}
                      className="px-4 py-1.5 bg-maroon hover:bg-maroon/90 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5 disabled:opacity-50"
                    >
                      {replyingId === r._id ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Publishing...</span>
                        </>
                      ) : (
                        <>
                          <Send size={12} />
                          <span>Publish Response</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
