import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, SlidersHorizontal, X, Navigation, RotateCcw } from 'lucide-react';
import api from '../services/api';
import { subscribeToMarketplaceUpdates } from '../services/socket';
import { useLocationContext } from '../context/LocationContext';
import RestaurantCard from '../components/RestaurantCard';

const MEAL_TYPE_OPTIONS = [
  { value: '', label: 'All Meals' },
  { value: 'THALI', label: 'Thali & Combos' },
  { value: 'BREAKFAST', label: 'Breakfast' },
  { value: 'LUNCH', label: 'Lunch' },
  { value: 'DINNER', label: 'Dinner' },
  { value: 'SNACKS', label: 'Snacks & Chaat' },
  { value: 'SWEETS', label: 'Desserts & Sweets' }
];

export default function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { location, openLocationModal, detectCurrentLocation, detectingGps } = useLocationContext();

  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [pureJain, setPureJain] = useState(searchParams.get('pureJain') === 'true');
  const [noOnionGarlic, setNoOnionGarlic] = useState(searchParams.get('noOnionGarlic') === 'true');
  const [satvik, setSatvik] = useState(searchParams.get('satvik') === 'true');
  const [noRootVeg, setNoRootVeg] = useState(searchParams.get('noRootVeg') === 'true');
  const [mealType, setMealType] = useState(searchParams.get('mealType') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [maxDeliveryTime, setMaxDeliveryTime] = useState(searchParams.get('maxDeliveryTime') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [freeDelivery, setFreeDelivery] = useState(searchParams.get('freeDelivery') === 'true');
  const [openOnly, setOpenOnly] = useState(searchParams.get('openOnly') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'recommended');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  useEffect(() => {
    api.get('/food/categories').then((res) => {
      if (res?.success && Array.isArray(res.data)) setCategories(res.data);
    }).catch(() => {});
  }, []);

  const fetchRestaurants = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setFetchError('');
    }
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.append('search', search.trim());
      if (location?.lat && location?.lng) {
        q.append('lat', location.lat);
        q.append('lng', location.lng);
      }
      if (location?.city) q.append('city', location.city);
      if (location?.pincode) q.append('pincode', location.pincode);
      if (location?.locality) q.append('locality', location.locality);
      if (pureJain) q.append('pureJain', 'true');
      if (noOnionGarlic) q.append('noOnionGarlic', 'true');
      if (satvik) q.append('satvik', 'true');
      if (noRootVeg) q.append('noRootVeg', 'true');
      if (mealType) q.append('mealType', mealType);
      if (category) q.append('category', category);
      if (minRating) q.append('minRating', minRating);
      if (maxDeliveryTime) q.append('maxDeliveryTime', maxDeliveryTime);
      if (maxPrice) q.append('maxPrice', maxPrice);
      if (freeDelivery) q.append('freeDelivery', 'true');
      if (openOnly) q.append('openOnly', 'true');
      if (sort) q.append('sort', sort);

      const res = await api.get(`/restaurants?${q.toString()}`);
      if (res?.success && res.data?.restaurants) {
        setRestaurants(res.data.restaurants);
        setFetchError('');
      }
    } catch (err) {
      if (!silent) {
        setRestaurants([]);
        setFetchError(err?.message || 'Unable to load restaurants right now. Please try again.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [
    search,
    location?.lat,
    location?.lng,
    location?.city,
    location?.pincode,
    location?.locality,
    pureJain,
    noOnionGarlic,
    satvik,
    noRootVeg,
    mealType,
    category,
    minRating,
    maxDeliveryTime,
    maxPrice,
    freeDelivery,
    openOnly,
    sort
  ]);

  useEffect(() => {
    const t = setTimeout(() => fetchRestaurants(), 220);
    return () => clearTimeout(t);
  }, [fetchRestaurants]);

  useEffect(() => {
    let debounceTimer;
    const unsubscribe = subscribeToMarketplaceUpdates(
      () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => fetchRestaurants({ silent: true }), 250);
      },
      () => fetchRestaurants({ silent: true })
    );
    return () => {
      clearTimeout(debounceTimer);
      unsubscribe();
    };
  }, [fetchRestaurants]);

  const resetFilters = () => {
    setSearch('');
    setPureJain(false);
    setNoOnionGarlic(false);
    setSatvik(false);
    setNoRootVeg(false);
    setMealType('');
    setCategory('');
    setMinRating('');
    setMaxDeliveryTime('');
    setMaxPrice('');
    setFreeDelivery(false);
    setOpenOnly(false);
    setSort('recommended');
    setSearchParams({});
  };

  return (
    <div className="bg-[#FFFAFA] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Search & Location Bar */}
        <div className="bg-white p-4 sm:p-6 rounded-3xl border border-[#F1D9DC] shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#24151A]">
                Restaurants {location?.city ? `in ${location.city}` : 'Near You'}
              </h1>
              <p className="text-xs sm:text-sm text-[#66565A] mt-1">
                {restaurants.length} active restaurants &amp; cloud kitchens delivering hot food to your doorstep
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openLocationModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF3F3] hover:bg-[#FCE8E8] border border-[#F1D9DC] text-xs font-bold text-[#8F2638]"
              >
                <MapPin size={15} className="text-[#C94C5A]" />
                <span>{location?.label || location?.city || location?.pincode || 'All Cities'}</span>
              </button>
              <button
                type="button"
                onClick={detectCurrentLocation}
                disabled={detectingGps}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold"
              >
                <Navigation size={14} />
                <span>{detectingGps ? 'Locating...' : 'Use GPS'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={17} className="absolute left-3.5 top-3 text-[#94858A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search restaurants, thalis, biryanis, snacks, desserts, locality..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#EBD0D4] bg-[#FFFAFA] text-sm focus:outline-none focus:border-[#C94C5A] focus:bg-white"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-[#EBD0D4] bg-white text-xs sm:text-sm font-bold text-[#24151A] focus:outline-none focus:border-[#C94C5A]"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="rating">Rating: High to Low</option>
              <option value="deliveryTime">Fastest Delivery</option>
              <option value="distance">Nearest First</option>
              <option value="priceLow">Price: Low to High</option>
              <option value="priceHigh">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFiltersMobile((s) => !s)}
              className="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FCE8E8] text-[#8F2638] text-xs font-bold"
            >
              <SlidersHorizontal size={15} />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Main Filter + Results Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Filters Sidebar */}
          <aside className={`lg:col-span-3 space-y-5 ${showFiltersMobile ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white p-5 rounded-3xl border border-[#F1D9DC] space-y-6 sticky top-24">
              <div className="flex items-center justify-between border-b border-[#F1D9DC] pb-3">
                <h2 className="font-bold text-sm text-[#24151A] flex items-center gap-2">
                  <SlidersHorizontal size={15} className="text-[#C94C5A]" />
                  <span>Marketplace Filters</span>
                </h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-[#C94C5A] hover:underline flex items-center gap-1"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              </div>

              {/* Dietary & Kitchen Preferences */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A]">Kitchen Preferences</p>
                {[
                  { label: 'Pure Veg Kitchen', checked: pureJain, set: setPureJain },
                  { label: 'No Onion & Garlic Available', checked: noOnionGarlic, set: setNoOnionGarlic },
                  { label: 'Chef Special Kitchens', checked: satvik, set: setSatvik },
                  { label: 'Homestyle Cooking', checked: noRootVeg, set: setNoRootVeg }
                ].map((f) => (
                  <label key={f.label} className="flex items-center gap-2.5 text-xs font-medium text-[#24151A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={f.checked}
                      onChange={(e) => f.set(e.target.checked)}
                      className="rounded border-[#EBD0D4] text-[#C94C5A] focus:ring-[#C94C5A]"
                    />
                    <span>{f.label}</span>
                  </label>
                ))}
              </div>

              {/* Meal Timing / Type */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A]">Meal & Dish Type</p>
                <div className="flex flex-wrap gap-1.5">
                  {MEAL_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value || 'all'}
                      type="button"
                      onClick={() => setMealType(opt.value)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                        mealType === opt.value
                          ? 'bg-[#C94C5A] text-white'
                          : 'bg-[#FFF3F3] text-[#66565A] border border-[#F1D9DC] hover:border-[#C94C5A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories */}
              {categories.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A]">Category</p>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBD0D4] text-xs font-medium bg-[#FFFAFA]"
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Rating & Delivery Time & Price */}
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A] mb-1.5">Minimum Rating</p>
                  <div className="flex gap-1.5">
                    {['', '4.0', '4.5'].map((r) => (
                      <button
                        key={r || 'any'}
                        type="button"
                        onClick={() => setMinRating(r)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                          minRating === r ? 'bg-[#8F2638] text-white border-[#8F2638]' : 'bg-white border-[#F1D9DC] text-[#66565A]'
                        }`}
                      >
                        {r ? `${r}+ ★` : 'Any'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A] mb-1.5">Max Delivery Time</p>
                  <select
                    value={maxDeliveryTime}
                    onChange={(e) => setMaxDeliveryTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBD0D4] text-xs font-medium bg-[#FFFAFA]"
                  >
                    <option value="">Any Time</option>
                    <option value="25">Under 25 mins</option>
                    <option value="35">Under 35 mins</option>
                    <option value="45">Under 45 mins</option>
                  </select>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A] mb-1.5">Budget (Dish Under)</p>
                  <select
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBD0D4] text-xs font-medium bg-[#FFFAFA]"
                  >
                    <option value="">Any Budget</option>
                    <option value="150">Under ₹150</option>
                    <option value="250">Under ₹250</option>
                    <option value="400">Under ₹400</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#F1D9DC]">
                <label className="flex items-center gap-2 text-xs font-medium text-[#24151A] cursor-pointer">
                  <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} className="rounded text-[#C94C5A]" />
                  <span>Open Now Only</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#24151A] cursor-pointer">
                  <input type="checkbox" checked={freeDelivery} onChange={(e) => setFreeDelivery(e.target.checked)} className="rounded text-[#C94C5A]" />
                  <span>Free Delivery Only</span>
                </label>
              </div>
            </div>
          </aside>

          {/* Restaurants Results Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-72 rounded-2xl bg-white border border-[#F1D9DC] animate-pulse" />
                ))}
              </div>
            ) : fetchError ? (
              <div className="bg-white rounded-3xl border border-[#C94C5A] p-12 text-center space-y-4">
                <p className="text-lg font-bold text-[#8F2638]">Unable to load restaurants</p>
                <p className="text-xs text-[#66565A] max-w-md mx-auto">{fetchError}</p>
                <button
                  type="button"
                  onClick={() => fetchRestaurants()}
                  className="px-5 py-2.5 rounded-xl bg-[#C94C5A] text-white text-xs font-bold"
                >
                  Retry
                </button>
              </div>
            ) : restaurants.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#F1D9DC] p-12 text-center space-y-4">
                <p className="text-lg font-bold text-[#24151A]">No restaurants match your current filters</p>
                <p className="text-xs text-[#66565A] max-w-md mx-auto">
                  Try clearing some dietary/price filters or selecting a different city or PIN code.
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2.5 rounded-xl bg-[#C94C5A] text-white text-xs font-bold"
                  >
                    Clear All Filters
                  </button>
                  <button
                    type="button"
                    onClick={openLocationModal}
                    className="px-5 py-2.5 rounded-xl bg-[#FCE8E8] text-[#8F2638] text-xs font-bold"
                  >
                    Change Location
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {restaurants.map((rest) => (
                  <RestaurantCard key={rest._id} restaurant={rest} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
