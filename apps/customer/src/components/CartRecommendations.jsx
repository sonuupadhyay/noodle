import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Plus,
  Check,
  Clock,
  ShieldCheck,
  ShoppingBag,
  Store,
  Flame,
  Star
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { getSocket } from '../services/socket';

export default function CartRecommendations({ onOpenReviews }) {
  const { cart, addToCart } = useCart();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const [addedId, setAddedId] = useState(null);

  // Compute a deterministic signature of cart items & quantities for dynamic reactivity
  const cartStateKey = (cart.items || [])
    .map(i => `${i.foodItemId || (typeof i.foodItem === 'object' ? i.foodItem?._id : i.foodItem) || i._id}:${i.quantity}`)
    .join('|');

  // Multi-source station resolution
  const getEffectiveStation = useCallback(() => {
    if (cart.deliveryStation) return cart.deliveryStation;
    if (typeof window !== 'undefined') {
      const urlStation = new URLSearchParams(window.location.search).get('stationCode');
      if (urlStation) return urlStation;
      try {
        const session = JSON.parse(localStorage.getItem('pjm_journey_session') || '{}');
        if (session.stationCode || session.deliveryStation) return session.stationCode || session.deliveryStation;
      } catch (e) {}
      const savedStation = localStorage.getItem('pjm_selected_station');
      if (savedStation) return savedStation;
    }
    return '';
  }, [cart.deliveryStation]);

  // Fallback to fetch directly from /food/items if recommendation endpoint returned empty or failed
  const fallbackToAvailableDishes = useCallback(async (excludedFoodIdsStr) => {
    try {
      const res = await api.get('/food/items');
      if (res && res.success && Array.isArray(res.data)) {
        const excludedSet = new Set((excludedFoodIdsStr || '').split(',').filter(Boolean));
        let candidates = res.data.filter(f => !excludedSet.has(f._id?.toString()) && f.isAvailable !== false);
        if (candidates.length === 0) {
          candidates = res.data.filter(f => f.isAvailable !== false);
        }
        setRecommendations(
          candidates.slice(0, 6).map(f => ({
            ...f,
            recommendationScore: 10,
            matchReason: f.matchReason || 'Recommended Jain Meal'
          }))
        );
      }
    } catch (fbErr) {
      console.warn('Fallback dish fetch notice:', fbErr);
    }
  }, []);

  // Fetch recommendations based on cart items, delivery station, and vendor
  const fetchRecommendations = useCallback(async () => {
    if (!cart.items || cart.items.length === 0) {
      setRecommendations([]);
      return;
    }

    // Collect food IDs currently in cart to exclude them
    const cartFoodIds = (cart.items || [])
      .map(item => item.foodItemId || (typeof item.foodItem === 'object' ? item.foodItem?._id : item.foodItem) || item._id)
      .filter(Boolean)
      .map(id => id.toString())
      .join(',');

    const stationCode = getEffectiveStation();
    const vendorId = (typeof cart.vendor === 'object' ? (cart.vendor?._id || cart.vendor?.id) : cart.vendor) || '';

    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (cartFoodIds) queryParams.append('cartFoodIds', cartFoodIds);
      if (stationCode) queryParams.append('stationCode', stationCode);
      if (vendorId) queryParams.append('vendorId', vendorId);
      queryParams.append('limit', '6');

      const res = await api.get(`/food/recommendations?${queryParams.toString()}`);
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setRecommendations(res.data);
      } else {
        // Fallback to /food/items so section is never empty when meals exist
        await fallbackToAvailableDishes(cartFoodIds);
      }
    } catch (err) {
      console.warn('Recommendations endpoint note, falling back to available dishes:', err.message || err);
      await fallbackToAvailableDishes(cartFoodIds);
    } finally {
      setLoading(false);
    }
  }, [cart.items, cart.vendor, getEffectiveStation, fallbackToAvailableDishes]);

  // Initial and reactive fetch on cart/station/quantity change
  useEffect(() => {
    fetchRecommendations();
  }, [cartStateKey, cart.deliveryStation, cart.vendor, fetchRecommendations]);

  // Real-time synchronization via Socket.IO and window events
  useEffect(() => {
    const socket = getSocket();

    const handleRealtimeChange = () => {
      fetchRecommendations();
    };

    const socketEvents = [
      'food_updated',
      'food_created',
      'food_availability_changed',
      'food_rating_updated',
      'food_reviewed',
      'review_submitted',
      'vendor_status_updated',
      'cart_updated',
      'dashboard_stats_updated'
    ];

    if (socket) {
      socketEvents.forEach(evt => socket.on(evt, handleRealtimeChange));
    }

    // Cross-tab and custom event listeners
    const handleStorageChange = (e) => {
      if (e.key === 'pjm_customer_cart' || e.key === 'pjm_journey_session' || e.key === 'pjm_selected_station') {
        fetchRecommendations();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('pjm_cart_updated', handleRealtimeChange);

    return () => {
      if (socket) {
        socketEvents.forEach(evt => socket.off(evt, handleRealtimeChange));
      }
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('pjm_cart_updated', handleRealtimeChange);
    };
  }, [fetchRecommendations]);

  // Add Recommended Dish to Cart
  const handleAddRecommended = async (food) => {
    const foodId = food._id || food.foodItemId;
    setAddingId(foodId);

    try {
      const stationCode = getEffectiveStation() || (food.deliveryStations?.[0] || '');
      const success = await addToCart(food, 1, {
        stationCode,
        trainNumber: cart.trainNumber,
        coach: cart.coach,
        seat: cart.seat
      });

      if (success !== false) {
        setAddedId(foodId);
        setTimeout(() => setAddedId(null), 2000);
      }
    } catch (err) {
      console.error('Error adding recommended dish to cart:', err);
    } finally {
      setAddingId(null);
    }
  };

  // Only hide the section if the cart itself has no items
  if (!cart.items || cart.items.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] p-5 sm:p-6 space-y-5 animate-in fade-in duration-300">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Sparkles size={15} />
            </div>
            <h3 className="font-black text-slate-900 text-base sm:text-lg tracking-tight">
              You May Also Like
            </h3>
            <span className="px-2 py-0.5 bg-brand-50 text-brand-700 border border-brand-200/70 rounded-full text-[10px] font-bold">
              Pure Jain Ahimsa
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Explore more delicious Jain and Satvik meals compatible with your journey
          </p>
        </div>

        {getEffectiveStation() && (
          <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1 rounded-full self-start sm:self-auto">
            Delivering at {getEffectiveStation()}
          </span>
        )}
      </div>

      {/* Loading Skeleton or Recommendations */}
      {loading && recommendations.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="border border-slate-100 rounded-2xl p-3.5 space-y-3 animate-pulse bg-slate-50/50">
              <div className="h-28 bg-slate-200 rounded-xl w-full" />
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-200 rounded w-1/2" />
              <div className="h-8 bg-slate-200 rounded-xl w-full" />
            </div>
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-center py-6 text-xs text-slate-500">
          <Sparkles className="mx-auto text-amber-500 mb-2" size={20} />
          Fetching freshest Satvik recommendations for your journey...
        </div>
      ) : (
        /* Recommendations Responsive Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendations.map((food) => {
            const foodId = food._id || food.foodItemId;
            const isAdding = addingId === foodId;
            const isJustAdded = addedId === foodId;

            // Price resolution
            const sellingPrice = food.discountPricePaise
              ? food.discountPricePaise / 100
              : (food.pricePaise ? food.pricePaise / 100 : food.price || 0);

            const mrpPrice = food.pricePaise
              ? food.pricePaise / 100
              : (food.mrp || sellingPrice);

            const hasDiscount = mrpPrice > sellingPrice;
            const foodImg = food.imageUrl || '/logo.jpg';
            const prepTime = food.prepTimeMinutes || 15;
            const isAvailable = food.isAvailable !== false;

            return (
              <div
                key={foodId}
                className="group flex flex-col justify-between border border-slate-200/80 hover:border-brand-300 rounded-2xl p-3 sm:p-3.5 bg-white hover:bg-slate-50/40 hover:shadow-md transition-all duration-200 overflow-hidden"
              >
                <div>
                  {/* Image Container with Badges */}
                  <div className="relative h-32 w-full rounded-xl overflow-hidden bg-slate-100 mb-2.5">
                    <img
                      src={foodImg}
                      alt={food.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.src = '/logo.jpg';
                      }}
                    />

                    {/* Match Reason Pill */}
                    {food.matchReason && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-bold rounded-md shadow-xs">
                        {food.matchReason}
                      </div>
                    )}

                    {/* Prep Time Badge */}
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-white/95 backdrop-blur-xs text-slate-700 text-[10px] font-semibold rounded flex items-center space-x-1 shadow-2xs">
                      <Clock size={10} className="text-brand-600" />
                      <span>{prepTime}m</span>
                    </div>

                    {/* Stock Status if Unavailable */}
                    {!isAvailable && (
                      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center">
                        <span className="px-2.5 py-1 bg-red-600 text-white text-[11px] font-bold rounded-lg uppercase">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Title & Category */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase">
                      <span>{food.category?.name || 'Pure Jain Food'}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onOpenReviews) onOpenReviews(food);
                        }}
                        className="flex items-center text-amber-600 hover:text-amber-700 font-bold text-[10px] bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200 transition cursor-pointer"
                        title="View dish ratings & customer reviews"
                      >
                        <Star size={11} className="fill-amber-400 text-amber-400 mr-1" />
                        {(food.rating?.average || 4.8).toFixed(1)}
                        <span className="text-slate-400 font-medium ml-1">({food.rating?.count || 0})</span>
                      </button>
                    </div>

                    <h4
                      className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-1 group-hover:text-brand-700 transition cursor-pointer hover:underline"
                      title={food.name}
                      onClick={() => onOpenReviews && onOpenReviews(food)}
                    >
                      {food.name}
                    </h4>

                    {food.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {food.description}
                      </p>
                    )}

                    {/* Jain Dietary Badges */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        100% Satvik
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Zero Root Veg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Price & Add to Cart Action */}
                <div className="pt-3 mt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-baseline justify-between gap-1">
                    <div className="flex items-baseline space-x-1.5 font-mono">
                      <span className="font-black text-slate-900 text-sm sm:text-base">
                        ₹{sellingPrice.toFixed(2)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[11px] text-slate-400 line-through">
                          ₹{mrpPrice.toFixed(2)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 font-sans font-medium truncate">
                      {food.deliveryCharge !== undefined && Number(food.deliveryCharge) > 0
                        ? `+₹${Number(food.deliveryCharge).toFixed(0)} delivery`
                        : 'Free delivery'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReviews && onOpenReviews(food)}
                      className="w-full py-2 px-2 rounded-xl text-xs font-bold text-slate-700 hover:text-amber-800 bg-slate-50 hover:bg-amber-50/80 border border-slate-200 hover:border-amber-200 transition flex items-center justify-center space-x-1 shadow-2xs cursor-pointer active:scale-95"
                      title="View reviews & ratings"
                    >
                      <Star size={12} className="fill-amber-400 text-amber-400 shrink-0" />
                      <span>Reviews</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isAvailable || isAdding}
                      onClick={() => handleAddRecommended(food)}
                      className={`w-full py-2 px-2 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 flex items-center justify-center space-x-1 cursor-pointer ${
                        isJustAdded
                          ? 'bg-emerald-600 text-white'
                          : isAvailable
                          ? 'bg-[#1d4ed8] hover:bg-[#1e40af] text-white shadow-[0_2px_8px_-2px_rgba(29,78,216,0.4)]'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isJustAdded ? (
                        <>
                          <Check size={13} className="stroke-[3]" />
                          <span>Added ✓</span>
                        </>
                      ) : isAdding ? (
                        <span className="inline-block animate-spin text-[10px]">●</span>
                      ) : (
                        <>
                          <Plus size={13} className="stroke-[3]" />
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
