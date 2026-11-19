import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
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
  const [cartSuccess, setCartSuccess] = useState('');
  const [cartError, setCartError] = useState('');
  const [selectedFoodDetail, setSelectedFoodDetail] = useState(null);
  const [detailQuantity, setDetailQuantity] = useState(1);

  const token = localStorage.getItem('pjm_customer_token');

  const fetchFoods = async () => {
    setLoading(true);
    setCartSuccess('');
    setCartError('');
    try {
      let url = `/food/items?search=${search}`;
      if (selectedCategory) url += `&category=${selectedCategory}`;
      if (selectedTag) url += `&jainTag=${encodeURIComponent(selectedTag)}`;
      if (stationCode) url += `&stationCode=${stationCode}`;

      const [foodRes, catRes] = await Promise.all([
        api.get(url),
        api.get('/food/categories')
      ]);

      if (foodRes.success) {
        setFoods(foodRes.data || []);
        if (initialFoodId) {
          const matched = foodRes.data.find(f => f._id === initialFoodId);
          if (matched) setSelectedFoodDetail(matched);
        }
      }
      if (catRes.success) setCategories(catRes.data || []);

      // If user logged in, fetch their favorites
      if (token) {
        try {
          const favRes = await api.get('/customer/favorites');
          if (favRes.success) {
            setFavorites(favRes.data?.map(f => f._id) || []);
          }
        } catch (e) {
          // ignore
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFoods();
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedTag, stationCode]);

  const handleAddToCart = async (food, qty = 1) => {
    if (!token) {
      navigate('/login');
      return;
    }

    setCartSuccess('');
    setCartError('');

    try {
      const res = await api.post('/customer/cart/items', {
        foodItemId: food._id,
        quantity: qty,
        deliveryStation: stationCode || food.vendor?.deliveryStations?.[0] || '',
        trainNumber: initialTrain || '',
        coach: initialCoach,
        seat: initialSeat,
        journeyDate: new Date().toISOString()
      });

      if (res.success) {
        setCartSuccess(`Added ${qty}x "${food.name}" to your train cart!`);
        if (selectedFoodDetail) setSelectedFoodDetail(null);
        setTimeout(() => setCartSuccess(''), 3500);
      }
    } catch (err) {
      setCartError(err.message || 'Could not add to cart.');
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-maroon">Explore Pure Jain Satvik Menu</h1>
          <p className="text-xs text-gray-500">
            {stationCode ? `Showing verified kitchens delivering at Station: ${stationCode}` : 'Browse pure Jain food delivered on Indian Railway trains'}
          </p>
        </div>

        <button
          onClick={() => navigate('/cart')}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-maroon text-white text-xs font-bold rounded-xl shadow hover:bg-maroon-dark transition self-start"
        >
          <ShoppingBag size={15} />
          <span>Go to Cart</span>
        </button>
      </div>

      {/* Cart Feedback Alerts */}
      {cartSuccess && (
        <div className="p-3 bg-green-50 text-green-800 text-xs rounded-xl border border-green-200 flex items-center space-x-2">
          <Check size={16} className="text-green-600 shrink-0" />
          <span className="font-semibold">{cartSuccess}</span>
        </div>
      )}
      {cartError && (
        <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{cartError}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <form onSubmit={(e) => { e.preventDefault(); fetchFoods(); }} className="relative w-full md:w-72">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dish name (e.g. Thali, Paneer)..."
              className="w-full pl-9 pr-4 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
            />
          </form>

          {/* Dynamic Station Search Input */}
          <div className="relative w-full md:w-72">
            <MapPin size={15} className="absolute left-3 top-2.5 text-maroon" />
            <input
              type="text"
              value={stationCode}
              onChange={(e) => setStationCode(e.target.value)}
              placeholder="Enter Railway Station (e.g. BPL, NDLS, Kota)..."
              className="w-full pl-9 pr-7 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-maroon font-bold text-gray-900 bg-amber-50/20"
            />
            {stationCode && (
              <button
                type="button"
                onClick={() => setStationCode('')}
                className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600 p-0.5 rounded"
                title="Clear station"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto text-xs">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-maroon"
            >
              <option value="">All Food Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>{c.name}</option>
              ))}
            </select>

            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-maroon"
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
                onClick={() => setStationCode('')}
                className="px-3 py-1.5 bg-red-50 text-red-700 rounded-xl font-bold hover:bg-red-100 flex items-center gap-1 border border-red-200"
              >
                <X size={12} />
                <span>Station: {stationCode.toUpperCase()}</span>
              </button>
            )}
          </div>
        </div>

        {/* Popular Station Quick Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 text-xs">
          <span className="text-gray-500 font-bold text-[11px] flex items-center gap-1 mr-1">
            <Train size={12} className="text-maroon" />
            <span>Filter Station:</span>
          </span>
          <button
            type="button"
            onClick={() => setStationCode('')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
              !stationCode
                ? 'bg-maroon text-white border-maroon'
                : 'bg-white hover:bg-gray-100 text-gray-700 border-gray-200'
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
                onClick={() => setStationCode(stn.code)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                  isSelected
                    ? 'bg-maroon text-white border-maroon'
                    : 'bg-white hover:bg-amber-50 text-gray-700 border-gray-200'
                }`}
              >
                {stn.code} <span className="text-[10px] font-normal opacity-80">({stn.name})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Food Items Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : foods.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-200">
          <UtensilsCrossed size={36} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No matching Jain food items found.</p>
          <p className="text-xs text-gray-500 mt-1">Try clearing filters or selecting another category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {foods.map((food) => {
            const isFav = favorites.includes(food._id);
            return (
              <div key={food._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition group">
                <div>
                  <div className="h-44 relative bg-cream overflow-hidden">
                    <img 
                      src={food.imageUrl} 
                      alt={food.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="flex items-center space-x-1 absolute top-2 left-2">
                      <span className="px-2 py-0.5 bg-green-700 text-white text-[10px] font-bold rounded shadow">
                        Pure Satvik
                      </span>
                      {food.discountPricePaise && food.pricePaise > food.discountPricePaise && (
                        <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-extrabold rounded shadow">
                          {Math.round(((food.pricePaise - food.discountPricePaise) / food.pricePaise) * 100)}% OFF
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleFavorite(food._id)}
                      className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full shadow hover:bg-white transition"
                      title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                    >
                      <Heart size={15} className={isFav ? 'fill-red-500 text-red-500' : 'text-gray-500'} />
                    </button>
                    <div className="absolute bottom-2 right-2 px-2.5 py-1 bg-maroon text-white font-bold text-xs rounded-lg shadow flex items-baseline space-x-1">
                      <span>₹{(food.discountPricePaise ? food.discountPricePaise / 100 : food.pricePaise / 100).toFixed(2)}</span>
                      {food.discountPricePaise && food.pricePaise > food.discountPricePaise && (
                        <span className="line-through text-[10px] text-white/70">
                          ₹{(food.pricePaise / 100).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-sm text-gray-900 leading-snug">{food.name}</h3>
                    </div>
                    <p className="text-[11px] text-gray-500 line-clamp-2">{food.description}</p>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-maroon font-bold">Kitchen: {food.vendor?.kitchenName}</span>
                      <div className="flex items-center space-x-1 text-saffron-dark font-bold">
                        <Star size={12} className="fill-saffron text-saffron" />
                        <span>4.9</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {food.jainTags?.map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 bg-green-50 text-green-800 text-[9px] font-semibold rounded border border-green-200">
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Delivery Stations Info */}
                    <div className="pt-1.5 flex items-center gap-1.5 text-[10px] text-gray-600 border-t border-gray-100">
                      <MapPin size={11} className="text-maroon shrink-0" />
                      <span className="font-semibold text-gray-500">Delivers at:</span>
                      {food.deliveryStations && food.deliveryStations.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {food.deliveryStations.slice(0, 3).map((stn) => (
                            <span key={stn} className="px-1.5 py-0.2 bg-red-50 text-maroon font-bold rounded border border-red-200 text-[9px]">
                              {stn}
                            </span>
                          ))}
                          {food.deliveryStations.length > 3 && (
                            <span className="text-[9px] text-gray-500 font-semibold">
                              +{food.deliveryStations.length - 3} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 text-[9px]">
                          All Route Stations
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => { setSelectedFoodDetail(food); setDetailQuantity(1); }}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-cream text-gray-700 hover:text-maroon rounded-xl text-xs font-semibold transition flex items-center space-x-1"
                  >
                    <Eye size={13} />
                    <span>View Details</span>
                  </button>

                  <button
                    onClick={() => handleAddToCart(food, 1)}
                    className="px-3.5 py-1.5 bg-maroon text-white rounded-xl text-xs font-bold shadow hover:bg-maroon-dark transition flex items-center space-x-1.5"
                  >
                    <ShoppingBag size={13} />
                    <span>Add to Cart</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FOOD DETAILS MODAL */}
      {selectedFoodDetail && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-saffron/30 flex flex-col max-h-[90vh]">
            <div className="relative h-56 bg-cream shrink-0">
              <img
                src={selectedFoodDetail.imageUrl}
                alt={selectedFoodDetail.name}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedFoodDetail(null)}
                className="absolute top-3 right-3 p-2 bg-white/80 hover:bg-white rounded-full shadow text-gray-700"
              >
                <X size={18} />
              </button>
              <span className="absolute bottom-3 left-3 px-3 py-1 bg-green-700 text-white font-bold text-xs rounded-full shadow">
                100% Pure Satvik Jain
              </span>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <div className="flex justify-between items-start">
                  <h2 className="text-xl font-bold font-display text-maroon">{selectedFoodDetail.name}</h2>
                  <div className="text-right">
                    <span className="text-lg font-bold text-maroon block">
                      ₹{((selectedFoodDetail.discountPricePaise || selectedFoodDetail.pricePaise) / 100).toFixed(2)}
                    </span>
                    {selectedFoodDetail.discountPricePaise && selectedFoodDetail.pricePaise > selectedFoodDetail.discountPricePaise && (
                      <div className="flex items-center space-x-1 justify-end">
                        <span className="text-[11px] text-gray-400 line-through">
                          ₹{(selectedFoodDetail.pricePaise / 100).toFixed(2)}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          {Math.round(((selectedFoodDetail.pricePaise - selectedFoodDetail.discountPricePaise) / selectedFoodDetail.pricePaise) * 100)}% OFF
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-gray-600 mt-2 leading-relaxed">{selectedFoodDetail.description}</p>
              </div>

              {/* Kitchen & Prep Time */}
              <div className="p-3 bg-cream/70 rounded-2xl border border-saffron/30 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-gray-500 uppercase font-bold block">Certified Kitchen</span>
                  <p className="font-bold text-gray-800">{selectedFoodDetail.vendor?.kitchenName || 'Pavitra Jain Rasoi'}</p>
                  <p className="text-[10px] text-gray-500">FSSAI Certified Unit</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase font-bold block">Preparation Window</span>
                  <p className="font-bold text-gray-800 flex items-center space-x-1">
                    <Clock size={12} className="text-maroon" />
                    <span>{selectedFoodDetail.prepTimeMinutes} mins fresh cooking</span>
                  </p>
                  <p className="text-[10px] text-green-700 font-semibold">{selectedFoodDetail.portionSize || 'Single Passenger Meal'}</p>
                </div>
              </div>

              {/* Ingredients List */}
              {selectedFoodDetail.ingredients && selectedFoodDetail.ingredients.length > 0 && (
                <div>
                  <h4 className="font-bold text-gray-800 mb-1.5 uppercase text-[10px] tracking-wider">Ahimsa Ingredients Used:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFoodDetail.ingredients.map((ing, i) => (
                      <span key={i} className="px-2 py-0.5 bg-gray-100 rounded-lg text-gray-700 text-[10px]">
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Dietary Tags */}
              <div>
                <h4 className="font-bold text-gray-800 mb-1.5 uppercase text-[10px] tracking-wider">Sacred Declarations:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFoodDetail.jainTags?.map((tag) => (
                    <span key={tag} className="px-2 py-0.5 bg-green-50 text-green-800 border border-green-200 rounded-lg text-[10px] font-semibold">
                      ✓ {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Delivery Stations in Modal */}
              <div>
                <h4 className="font-bold text-gray-800 mb-1.5 uppercase text-[10px] tracking-wider flex items-center gap-1">
                  <MapPin size={12} className="text-maroon" />
                  <span>Delivery Available at Railway Stations:</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFoodDetail.deliveryStations && selectedFoodDetail.deliveryStations.length > 0 ? (
                    selectedFoodDetail.deliveryStations.map((stn) => (
                      <span key={stn} className="px-2 py-0.5 bg-red-50 text-maroon border border-red-200 rounded-lg text-[10px] font-bold flex items-center gap-1">
                        <Train size={11} className="text-maroon" />
                        <span>{stn}</span>
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[10px] font-bold">
                      ✓ Available at All Route Stations Served by Kitchen
                    </span>
                  )}
                </div>
              </div>

              {/* Quantity selector & Add to cart */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <div className="flex items-center space-x-3 bg-gray-100 p-1.5 rounded-xl">
                  <button
                    onClick={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}
                    className="p-1 bg-white rounded-lg shadow-sm text-gray-700 hover:text-maroon"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="font-bold text-sm text-gray-900 px-2">{detailQuantity}</span>
                  <button
                    onClick={() => setDetailQuantity(detailQuantity + 1)}
                    className="p-1 bg-white rounded-lg shadow-sm text-gray-700 hover:text-maroon"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  onClick={() => handleAddToCart(selectedFoodDetail, detailQuantity)}
                  className="px-6 py-2.5 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition flex items-center space-x-2"
                >
                  <ShoppingBag size={14} />
                  <span>Add to Train Order (₹{(((selectedFoodDetail.discountPricePaise || selectedFoodDetail.pricePaise) * detailQuantity) / 100).toFixed(2)})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
