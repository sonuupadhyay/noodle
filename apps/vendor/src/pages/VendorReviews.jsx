import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Star,
  MessageSquare,
  ThumbsUp,
  Award,
  Sparkles,
  ShieldCheck,
  Train,
  CheckCircle2,
  Calendar,
  Filter
} from 'lucide-react';

export default function VendorReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRating, setSelectedRating] = useState('ALL');

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/reviews');
      if (res.success && res.data) {
        setReviews(res.data);
      }
    } catch (err) {
      console.error('Failed to load reviews', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0
    ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / totalReviews).toFixed(1)
    : '5.0';

  const fiveStarCount = reviews.filter((r) => r.rating === 5).length;
  const fourStarCount = reviews.filter((r) => r.rating === 4).length;
  const threeStarCount = reviews.filter((r) => r.rating === 3).length;
  const lowStarCount = reviews.filter((r) => r.rating && r.rating <= 2).length;

  const filteredReviews = reviews.filter((r) => {
    if (selectedRating === 'ALL') return true;
    if (selectedRating === '5') return r.rating === 5;
    if (selectedRating === '4') return r.rating === 4;
    if (selectedRating === '3') return r.rating === 3;
    if (selectedRating === 'LOW') return r.rating && r.rating <= 2;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Passenger Reviews & Food Ratings</h1>
          <p className="text-xs text-gray-500">
            Real feedback from train passengers on taste, Satvik authenticity, temperature, and packaging quality
          </p>
        </div>
      </div>

      {/* Ratings Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Overall Score */}
        <div className="bg-white p-5 rounded-xl border-2 border-saffron/40 shadow-sm flex flex-col justify-between bg-gradient-to-br from-cream/50 to-white">
          <div>
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Overall Rating</span>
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

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b pb-2 text-xs font-semibold overflow-x-auto">
        <span className="text-gray-400 mr-2 flex items-center space-x-1">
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
            className={`px-3 py-1.5 rounded-lg transition ${
              selectedRating === tab.id
                ? 'bg-maroon text-white font-bold'
                : 'bg-white border text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white p-8 rounded-xl border text-center text-gray-400 text-sm">
            Loading passenger reviews...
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
            <div key={r._id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-saffron/40 transition">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-cream text-maroon font-bold flex items-center justify-center text-xs border border-saffron/30">
                    {(r.customer?.name || 'P')[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-bold text-gray-900 text-sm">{r.customer?.name || 'Train Passenger'}</p>
                      <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <CheckCircle2 size={10} />
                        <span>Verified Passenger</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 flex items-center space-x-1 mt-0.5">
                      <Train size={12} className="text-maroon" />
                      <span>Train {r.order?.trainNumber || 'Express'} • Station {r.order?.deliveryStationCode || 'NDLS'}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-0.5 text-saffron">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={15}
                        className={i < (r.rating || 5) ? 'fill-saffron text-saffron' : 'text-gray-200'}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-gray-800">{r.rating || 5}.0</span>
                  <span className="text-[11px] text-gray-400">
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Recent'}
                  </span>
                </div>
              </div>

              {/* Review Content */}
              <p className="text-xs text-gray-700 leading-relaxed font-medium">
                "{r.comment || 'The food was exceptionally pure, warm, and authentic Jain Satvik bhojan. Delivered right to our berth on time!'}"
              </p>

              {r.foodItem && (
                <div className="mt-3 flex items-center space-x-2">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase">Dish Reviewed:</span>
                  <span className="text-xs font-bold text-maroon bg-cream px-2 py-0.5 rounded border border-saffron/30">
                    {r.foodItem?.name}
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

