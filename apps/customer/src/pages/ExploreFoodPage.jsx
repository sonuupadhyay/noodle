import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { getSocket } from '../services/socket';
import FoodReviewsSection from '../components/FoodReviewsSection';
import FullScreenReviewModal from '../components/FullScreenReviewModal';
import {
  UtensilsCrossed,
  Search,
  Filter,
  ShoppingBag,
  Star,
  Check,
  AlertCircle,
  Eye,
  Heart,
  X,
  ShieldCheck,
  Clock,
  Plus,
  Minus,
  MapPin,
  Train
} from 'lucide-react';

const POPULAR_EXPLORE_STATIONS = [
  { code: 'NDLS', name: 'New Delhi' },
  { code: 'BPL', name: 'Bhopal' },
  { code: 'KOTA', name: 'Kota' },
  { code: 'ADI', name: 'Ahmedabad' },
  { code: 'BRC', name: 'Vadodara' },
  { code: 'ST', name: 'Surat' },
  { code: 'MMCT', name: 'Mumbai' },
  { code: 'ET', name: 'Itarsi' },
  { code: 'NGP', name: 'Nagpur' },
  { code: 'CNB', name: 'Kanpur' },
  { code: 'PRYJ', name: 'Prayagraj' }
];

export default function ExploreFoodPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);

  const initialStation = queryParams.get('stationCode') || '';
  const initialCategory = queryParams.get('category') || '';
  const initialTrain = queryParams.get('trainNumber') || '';
  const initialCoach = queryParams.get('coach') || '';
  const initialSeat = queryParams.get('seat') || '';
  const initialFoodId = queryParams.get('foodId') || '';

  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedTag, setSelectedTag] = useState('');
  const [stationCode, setStationCode] = useState(initialStation);
  const [selectedFoodDetail, setSelectedFoodDetail] = useState(null);
  const [reviewModalFood, setReviewModalFood] = useState(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [addingFoodId, setAddingFoodId] = useState(null);

  // Load persistent journey session
  const [journeySession, setJourneySession] = useState(() => {
    try {
      const saved = localStorage.getItem('pjm_journey_session');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const { addToCart, openDrawer } = useCart();
  const token = localStorage.getItem('pjm_customer_token');

  // Synchronize URL query params whenever filters change
  const syncQueryParams = (updatedStation, updatedCat, updatedTag) => {
    const params = new URLSearchParams(location.search);
    const stn = updatedStation !== undefined ? updatedStation : stationCode;
    const cat = updatedCat !== undefined ? updatedCat : selectedCategory;
    const tag = updatedTag !== undefined ? updatedTag : selectedTag;

    if (stn && stn.trim()) {
      params.set('stationCode', stn.trim().toUpperCase());
    } else {
      params.delete('stationCode');
    }

    if (cat) {
      params.set('category', cat);
    } else {
      params.delete('category');
    }

    if (tag) {
      params.set('jainTag', tag);
    } else {
      params.delete('jainTag');
    }

    navigate({ search: params.toString() }, { replace: true });
  };

  const handleStationChange = (code) => {
    setStationCode(code);
    syncQueryParams(code, undefined, undefined);
  };

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    syncQueryParams(undefined, cat, undefined);
  };

  const handleTagChange = (tag) => {
    setSelectedTag(tag);
    syncQueryParams(undefined, undefined, tag);
  };

  const fetchFoods = async () => {
    setLoading(true);
    try {
      const trimmedSearch = (search || '').trim();
      const trimmedStation = (stationCode || '').trim().toUpperCase();

      let url = `/food/items?search=${encodeURIComponent(trimmedSearch)}`;
      if (selectedCategory) url += `&category=${encodeURIComponent(selectedCategory)}`;
      if (selectedTag) url += `&jainTag=${encodeURIComponent(selectedTag)}`;
      if (trimmedStation) url += `&stationCode=${encodeURIComponent(trimmedStation)}`;

      const [foodRes, catRes] = await Promise.all([
        api.get(url),
        api.get('/food/categories')
      ]);

      if (foodRes && foodRes.success) {
        setFoods(foodRes.data || []);
        if (initialFoodId) {
          const matched = (foodRes.data || []).find(f => f._id === initialFoodId);
          if (matched) setSelectedFoodDetail(matched);
        }
      } else {
        setFoods([]);
      }

      if (catRes && catRes.success) {
        setCategories(catRes.data || []);
      }

      if (token) {
        try {
          const favRes = await api.get('/customer/favorites');
          if (favRes && favRes.success) {
            setFavorites(favRes.data?.map(f => f._id) || []);
          }
        } catch (e) {
          // ignore
        }
      }
    } catch (err) {
      console.error('Error fetching foods:', err);
      setFoods([]);
    } finally {
      setLoading(false);
    }
  };

  // Real-time dynamic fetch when stationCode, category, tag, or search changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFoods();
    }, 150);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedTag, stationCode, search]);

  // Real-time synchronization for ratings across all food cards
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleRatingUpdated = (data) => {
      if (!data?.foodItemId) return;
      const targetId = String(data.foodItemId);
      const newAvg = data.rating?.average ?? data.stats?.averageRating;
      const newCount = data.rating?.count ?? data.stats?.totalReviews;

      setFoods((prev) =>
        prev.map((f) => {
          if (String(f._id) === targetId) {
            return {
              ...f,
              rating: {
                average: newAvg !== undefined ? newAvg : f.rating?.average,
                count: newCount !== undefined ? newCount : f.rating?.count
              }
            };
          }
          return f;
        })
      );

      setSelectedFoodDetail((prev) => {
        if (prev && String(prev._id) === targetId) {
          return {
            ...prev,
            rating: {
              average: newAvg !== undefined ? newAvg : prev.rating?.average,
              count: newCount !== undefined ? newCount : prev.rating?.count
            }
          };
        }
        return prev;
      });
    };

    socket.on('food_rating_updated', handleRatingUpdated);
    socket.on('food_updated', handleRatingUpdated);

    return () => {
      socket.off('food_rating_updated', handleRatingUpdated);
      socket.off('food_updated', handleRatingUpdated);
    };
  }, []);

  const handleAddToCart = async (food, qty = 1) => {
    setAddingFoodId(food._id);
    try {
      const activeStn = stationCode || journeySession?.deliveryStation || food.vendor?.deliveryStations?.[0] || 'BPL';
      await addToCart(food, qty, {
        stationCode: activeStn,
        deliveryStation: activeStn,
        deliveryStationName: activeStn,
        trainNumber: journeySession?.trainNumber || initialTrain || '12952',
        trainName: journeySession?.trainName || 'MMCT TEJAS RAJ',
        coach: journeySession?.coach || initialCoach || 'B2',
        seat: journeySession?.seat || initialSeat || '34',
        passengerName: journeySession?.passengerName || 'Passenger',
        journeyDate: journeySession?.journeyDate || new Date().toISOString().slice(0, 10)
      });
      if (selectedFoodDetail) setSelectedFoodDetail(null);
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setAddingFoodId(null), 1200);
    }
  };

  const handleToggleFavorite = async (foodId) => {
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/customer/favorites/${foodId}/toggle`);
      if (res.success) {
        if (favorites.includes(foodId)) {
          setFavorites(favorites.filter(id => id !== foodId));
        } else {
          setFavorites([...favorites, foodId]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Title & Cart Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="px-3 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 rounded-full text-[11px] font-bold uppercase tracking-wider inline-block mb-2">
            Verified Satvik Kitchens
          </span>
          <h1 className="text-2xl sm:text-3xl font-black font-display text-slate-900 tracking-tight">
            Explore Pure Jain Satvik Menu
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {stationCode ? `Showing verified kitchens delivering at Station: ${stationCode}` : 'Browse pure Jain food delivered on Indian Railway trains'}
          </p>
        </div>

        <button
          onClick={openDrawer}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#1d4ed8] text-white text-xs font-bold rounded-full shadow-[0_4px_14px_-4px_rgba(29,78,216,0.5)] hover:bg-[#1e40af] hover:-translate-y-0.5 active:scale-95 transition-all self-start"
        >
          <ShoppingBag size={15} />
          <span>Go to Cart</span>
        </button>
      </div>

      {/* Journey Banner if Railway Journey Session Exists */}
      {journeySession && (
        <div className="bg-sky-50 border border-sky-200/90 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1d4ed8] text-white flex items-center justify-center shrink-0">
              <Train size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-800 px-2 py-0.5 bg-sky-100 rounded-md">
                  Active Railway Journey
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {journeySession.trainNumber} - {journeySession.trainName}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Delivering to Coach <span className="font-bold text-blue-700">{journeySession.coach}</span>, Berth <span className="font-bold text-blue-700">{journeySession.seat}</span> • Passenger: <span className="font-semibold text-slate-900">{journeySession.passengerName}</span>
                {stationCode && <span> • Delivery at: <span className="font-bold text-emerald-700">{stationCode}</span></span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('pjm_journey_session');
                setJourneySession(null);
              }}
              className="px-3 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded-lg transition"
            >
              Clear Journey
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar - Qureo White Panel */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <form onSubmit={(e) => { e.preventDefault(); fetchFoods(); }} className="relative w-full md:w-80">
            <Search size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dish name (e.g. Thali, Paneer)..."
              className="w-full pl-10 pr-4 py-3 text-xs bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10 text-slate-900 transition"
            />
          </form>

          {/* Dynamic Station Search Input */}
          <div className="relative w-full md:w-80">
            <MapPin size={15} className="absolute left-3.5 top-3.5 text-brand-600" />
            <input
              type="text"
              value={stationCode}
              onChange={(e) => handleStationChange(e.target.value)}
              placeholder="Enter Railway Station (e.g. BPL, NDLS, KOTA, ADI)..."
              className="w-full pl-10 pr-8 py-3 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10 text-slate-900 transition"
            />
            {stationCode && (
              <button
                type="button"
                onClick={() => handleStationChange('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 p-0.5 rounded"
                title="Clear station"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 w-full md:w-auto text-xs">
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="border border-slate-200 rounded-2xl px-4 py-3 bg-white text-slate-700 font-medium focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10"
            >
              <option value="">All Food Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>{c.name}</option>
              ))}
            </select>

            <select
              value={selectedTag}
              onChange={(e) => handleTagChange(e.target.value)}
              className="border border-slate-200 rounded-2xl px-4 py-3 bg-white text-slate-700 font-medium focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10"
            >
              <option value="">All Dietary Declarations</option>
              <option value="Pure Satvik">Pure Satvik</option>
              <option value="No Onion">No Onion</option>
              <option value="No Garlic">No Garlic</option>
              <option value="No Root Vegetables">No Root Vegetables</option>
              <option value="Temple Style">Temple Style</option>
              <option value="Swamivatsalya">Swamivatsalya</option>
              <option value="Fasting Food">Fasting Food (Vrat Special)</option>
              <option value="Less Oil">Less Oil</option>
              <option value="Less Spicy">Less Spicy</option>
            </select>

            {stationCode && (
              <button
                onClick={() => handleStationChange('')}
                className="px-3.5 py-2 bg-red-50 text-red-700 rounded-2xl font-bold hover:bg-red-100 flex items-center gap-1.5 border border-red-200 font-mono text-xs"
              >
                <X size={12} />
                <span>Station: {stationCode.toUpperCase()}</span>
              </button>
            )}
          </div>
        </div>

        {/* Popular Station Quick Chips - Qureo Pill Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-bold text-[11px] flex items-center gap-1 mr-1">
            <Train size={12} className="text-brand-600" />
            <span>Filter Station:</span>
          </span>
          <button
            type="button"
            onClick={() => handleStationChange('')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold font-mono transition border ${
              !stationCode
                ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            All Stations
          </button>
          {POPULAR_EXPLORE_STATIONS.map((stn) => {
            const isSelected = stationCode.trim().toUpperCase() === stn.code;
            return (
              <button
                key={stn.code}
                type="button"
                onClick={() => handleStationChange(stn.code)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold font-mono transition border ${
                  isSelected
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : 'bg-white hover:bg-brand-50 text-slate-700 border-slate-200'
                }`}
              >
                {stn.code} <span className="text-[10px] font-sans font-normal opacity-75">({stn.name})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Food Items Grid - Qureo 3D Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : foods.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-card space-y-3">
          <UtensilsCrossed size={36} className="mx-auto text-slate-300" />
          <p className="text-sm font-bold text-slate-800">
            {stationCode
              ? `No pure Jain meal kitchens found for station "${stationCode.toUpperCase()}".`
              : 'No matching Jain food items found.'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {stationCode
              ? 'Try selecting a nearby junction station or clear the filter to view all verified pure Satvik meals.'
              : 'Try clearing your filters or selecting another category.'}
          </p>
          {stationCode && (
            <button
              type="button"
              onClick={() => handleStationChange('')}
              className="mt-2 inline-flex items-center space-x-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-full shadow-xs transition"
            >
              <span>View All Stations Menu</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {foods.map((food) => {
            const isFav = favorites.includes(food._id);
            const hasDiscount = food.discountPricePaise && food.pricePaise > food.discountPricePaise;
            const savingsPaise = hasDiscount ? food.pricePaise - food.discountPricePaise : 0;
            const discountPercent = hasDiscount ? Math.round((savingsPaise / food.pricePaise) * 100) : 0;

            return (
              <div key={food._id} className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col justify-between hover:shadow-[0_20px_50px_-20px_rgba(34,94,223,0.18)] hover:border-brand-200 hover:-translate-y-1.5 transition-all duration-200 group">
                <div>
                  <div className="h-48 relative bg-slate-100 overflow-hidden">
                    <img 
                      src={food.imageUrl} 
                      alt={food.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="flex items-center space-x-1.5 absolute top-3 left-3">
                      <span className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-xs">
                        🌿 Pure Satvik
                      </span>
                      {hasDiscount && (
                        <span className="px-2.5 py-1 bg-brand-600 text-white text-[10px] font-mono font-bold rounded-full shadow-xs">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleFavorite(food._id)}
                      className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-md rounded-full shadow-sm hover:bg-white transition"
                      title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                    >
                      <Heart size={15} className={isFav ? 'fill-red-500 text-red-500' : 'text-slate-400'} />
                    </button>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-bold text-sm text-slate-900 leading-snug">{food.name}</h3>
                      <div className="flex items-baseline space-x-1.5 shrink-0 ml-2">
                        <span className="text-base font-mono font-black text-slate-900">
                          ₹{((hasDiscount ? food.discountPricePaise : food.pricePaise) / 100).toFixed(2)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs font-mono text-slate-400 line-through">
                            ₹{(food.pricePaise / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{food.description}</p>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 font-medium">Kitchen: <span className="font-bold text-slate-800">{food.vendor?.kitchenName}</span></span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReviewModalFood(food);
                        }}
                        className="flex items-center space-x-1.5 text-amber-500 font-bold hover:bg-amber-50 px-2 py-0.5 rounded-lg border border-transparent hover:border-amber-200 transition"
                        title="Click to view ratings and passenger reviews"
                      >
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        <span>{(food.rating?.average || 4.8).toFixed(1)}</span>
                        <span className="text-slate-400 font-medium text-[10px]">({food.rating?.count || 0} reviews)</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {food.jainTags?.map((tag) => (
                        <span key={tag} className="px-2.5 py-0.5 bg-slate-100 text-slate-700 text-[9px] font-semibold rounded-full border border-slate-200/60">
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Delivery Stations Info */}
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] text-slate-600 border-t border-slate-100">
                      <MapPin size={11} className="text-brand-600 shrink-0" />
                      <span className="font-semibold text-slate-500">Delivers at:</span>
                      {food.deliveryStations && food.deliveryStations.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {food.deliveryStations.slice(0, 3).map((stn) => (
                            <span key={stn} className="px-2 py-0.5 bg-brand-50 text-brand-700 font-mono font-bold rounded-full border border-brand-200/60 text-[9px]">
                              {stn}
                            </span>
                          ))}
                          {food.deliveryStations.length > 3 && (
                            <span className="text-[9px] text-slate-500 font-semibold">
                              +{food.deliveryStations.length - 3} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 text-[9px]">
                          All Route Stations
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
                  <button
                    onClick={() => { setSelectedFoodDetail(food); setDetailQuantity(1); }}
                    className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-full text-xs font-semibold border border-slate-200 transition flex items-center space-x-1.5"
                  >
                    <Eye size={13} />
                    <span>View Details</span>
                  </button>

                  <button
                    onClick={() => handleAddToCart(food, 1)}
                    disabled={addingFoodId === food._id}
                    className={`px-4.5 py-2 rounded-full text-xs font-bold transition-all duration-200 flex items-center space-x-1.5 shadow-xs ${
                      addingFoodId === food._id
                        ? 'bg-emerald-600 text-white scale-105'
                        : 'bg-[#1d4ed8] hover:bg-[#1e40af] text-white shadow-[0_4px_14px_-4px_rgba(29,78,216,0.5)] hover:-translate-y-0.5 active:scale-95'
                    }`}
                  >
                    {addingFoodId === food._id ? (
                      <>
                        <Check size={13} strokeWidth={3} className="text-white animate-bounce" />
                        <span>Added ✓</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={13} />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FOOD DETAILS MODAL - Qureo Floating Modal */}
      {selectedFoodDetail && (
        <div
          onClick={() => setSelectedFoodDetail(null)}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] my-auto animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="relative h-60 bg-slate-100 shrink-0">
              <img
                src={selectedFoodDetail.imageUrl}
                alt={selectedFoodDetail.name}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedFoodDetail(null)}
                className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-white rounded-full shadow text-slate-700 transition"
              >
                <X size={18} />
              </button>
              <span className="absolute bottom-3 left-3 px-3 py-1 bg-emerald-600 text-white font-bold text-xs rounded-full shadow-xs">
                100% Pure Satvik Jain
              </span>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold font-display text-slate-900 tracking-tight">{selectedFoodDetail.name}</h2>
                    <div className="flex items-center space-x-2 mt-1">
                      <button
                        type="button"
                        onClick={() => setReviewModalFood(selectedFoodDetail)}
                        className="flex items-center space-x-1 text-amber-500 font-bold text-xs bg-amber-50 hover:bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200 transition"
                        title="Open full-screen reviews"
                      >
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                        <span>{(selectedFoodDetail.rating?.average || 4.8).toFixed(1)}</span>
                        <span className="text-[11px] text-slate-500 font-medium ml-1">
                          ({selectedFoodDetail.rating?.count || 0} reviews)
                        </span>
                      </button>
                      <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                        <ShieldCheck size={11} /> Verified Ahimsa
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-mono font-black text-slate-900 block">
                      ₹{((selectedFoodDetail.discountPricePaise || selectedFoodDetail.pricePaise) / 100).toFixed(2)}
                    </span>
                    {selectedFoodDetail.discountPricePaise && selectedFoodDetail.pricePaise > selectedFoodDetail.discountPricePaise && (
                      <div className="flex items-center space-x-1 justify-end font-mono">
                        <span className="text-[11px] text-slate-400 line-through">
                          ₹{(selectedFoodDetail.pricePaise / 100).toFixed(2)}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200">
                          {Math.round(((selectedFoodDetail.pricePaise - selectedFoodDetail.discountPricePaise) / selectedFoodDetail.pricePaise) * 100)}% OFF
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-slate-600 mt-2 leading-relaxed">{selectedFoodDetail.description}</p>
              </div>

              {/* Kitchen & Prep Time */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Certified Kitchen</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedFoodDetail.vendor?.kitchenName || 'Pavitra Jain Rasoi'}</p>
                  <p className="text-[10px] text-slate-500">FSSAI Certified Unit</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono font-bold block">Preparation Window</span>
                  <p className="font-bold text-slate-800 flex items-center space-x-1 mt-0.5">
                    <Clock size={12} className="text-brand-600" />
                    <span>{selectedFoodDetail.prepTimeMinutes} mins fresh cooking</span>
                  </p>
                  <p className="text-[10px] text-emerald-700 font-semibold">{selectedFoodDetail.portionSize || 'Single Passenger Meal'}</p>
                </div>
              </div>

              {/* Ingredients List */}
              {selectedFoodDetail.ingredients && selectedFoodDetail.ingredients.length > 0 && (
                <div>
                  <h4 className="font-mono text-[10px] font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Ahimsa Ingredients Used:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFoodDetail.ingredients.map((ing, i) => (
                      <span key={i} className="px-2.5 py-0.5 bg-slate-100 rounded-full text-slate-700 text-[10px] border border-slate-200/60">
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Dietary Tags */}
              <div>
                <h4 className="font-mono text-[10px] font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Sacred Declarations:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFoodDetail.jainTags?.map((tag) => (
                    <span key={tag} className="px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200/60 rounded-full text-[10px] font-semibold">
                      ✓ {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Delivery Stations in Modal */}
              <div>
                <h4 className="font-mono text-[10px] font-bold text-slate-700 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                  <MapPin size={12} className="text-brand-600" />
                  <span>Delivery Available at Railway Stations:</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFoodDetail.deliveryStations && selectedFoodDetail.deliveryStations.length > 0 ? (
                    selectedFoodDetail.deliveryStations.map((stn) => (
                      <span key={stn} className="px-2.5 py-0.5 bg-brand-50 text-brand-700 border border-brand-200/60 rounded-full text-[10px] font-mono font-bold flex items-center gap-1">
                        <Train size={11} className="text-brand-600" />
                        <span>{stn}</span>
                      </span>
                    ))
                  ) : (
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200/60 rounded-full text-[10px] font-bold">
                      ✓ Available at All Route Stations Served by Kitchen
                    </span>
                  )}
                </div>
              </div>

              {/* Quantity selector & Add to cart */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center space-x-3 bg-slate-100 p-1 rounded-full border border-slate-200">
                  <button
                    onClick={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}
                    className="p-1 bg-white rounded-full shadow-xs text-slate-700 hover:text-brand-600 transition"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="font-mono font-bold text-sm text-slate-900 px-2">{detailQuantity}</span>
                  <button
                    onClick={() => setDetailQuantity(detailQuantity + 1)}
                    className="p-1 bg-white rounded-full shadow-xs text-slate-700 hover:text-brand-600 transition"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  onClick={() => handleAddToCart(selectedFoodDetail, detailQuantity)}
                  disabled={addingFoodId === selectedFoodDetail._id}
                  className="px-6 py-2.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-xs rounded-full shadow-[0_4px_14px_-4px_rgba(29,78,216,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all flex items-center space-x-2 disabled:opacity-75"
                >
                  {addingFoodId === selectedFoodDetail._id ? (
                    <>
                      <Check size={14} strokeWidth={3} />
                      <span>Added to Cart ✓</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={14} />
                      <span>Add to Train Order (₹{(((selectedFoodDetail.discountPricePaise || selectedFoodDetail.pricePaise) * detailQuantity) / 100).toFixed(2)})</span>
                    </>
                  )}
                </button>
              </div>

              {/* Button to open Full-Screen Reviews */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalFood(selectedFoodDetail)}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 border border-amber-300 text-amber-950 rounded-2xl font-bold text-xs flex items-center justify-center space-x-2 transition shadow-xs cursor-pointer"
                >
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  <span>Open Full-Screen Passenger Reviews & Ratings (100vw)</span>
                </button>
              </div>

              {/* Dynamic Product Ratings & Verified Customer Reviews */}
              <FoodReviewsSection
                foodItemId={selectedFoodDetail._id}
                foodName={selectedFoodDetail.name}
                vendorName={selectedFoodDetail.vendor?.kitchenName}
                onRatingChanged={(newStats) => {
                  setSelectedFoodDetail((prev) =>
                    prev
                      ? {
                          ...prev,
                          rating: {
                            average: newStats.averageRating,
                            count: newStats.totalReviews
                          }
                        }
                      : prev
                  );
                  setFoods((prev) =>
                    prev.map((f) =>
                      f._id === selectedFoodDetail._id
                        ? {
                            ...f,
                            rating: {
                              average: newStats.averageRating,
                              count: newStats.totalReviews
                            }
                          }
                        : f
                    )
                  );
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN CUSTOMER REVIEW MODAL (100vw, 100vh) */}
      {reviewModalFood && (
        <FullScreenReviewModal
          foodItem={reviewModalFood}
          onClose={() => setReviewModalFood(null)}
          onRatingChanged={(newStats) => {
            setFoods((prev) =>
              prev.map((f) =>
                f._id === reviewModalFood._id
                  ? {
                      ...f,
                      rating: {
                        average: newStats.averageRating,
                        count: newStats.totalReviews
                      }
                    }
                  : f
              )
            );
            if (selectedFoodDetail && selectedFoodDetail._id === reviewModalFood._id) {
              setSelectedFoodDetail((prev) => ({
                ...prev,
                rating: {
                  average: newStats.averageRating,
                  count: newStats.totalReviews
                }
              }));
            }
          }}
        />
      )}
    </div>
  );
}
