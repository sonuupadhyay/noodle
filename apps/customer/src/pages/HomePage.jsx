import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  Navigation,
  ArrowRight,
  Star,
  Clock,
  Tag,
  Plus,
  Store,
  Copy,
  Check,
  Flame,
  SlidersHorizontal,
  ChevronRight
} from 'lucide-react';
import api from '../services/api';
import { subscribeToMarketplaceUpdates } from '../services/socket';
import { useLocationContext } from '../context/LocationContext';
import { useCart } from '../context/CartContext';
import RestaurantCard from '../components/RestaurantCard';

const CATEGORY_PHOTOS = {
  thali: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80',
  breakfast: 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80',
  snacks: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80',
  sweets: 'https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=400&q=80',
  mithai: 'https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=400&q=80',
  lunch: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80',
  dinner: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80',
  combos: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=400&q=80',
  beverages: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=400&q=80'
};

const COLLECTION_IMAGES = [
  'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=700&q=80',
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=700&q=80',
  'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=700&q=80',
  'https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=700&q=80'
];

function getCategoryPhoto(cat) {
  if (cat?.image) return cat.image;
  const lower = String(cat?.name || '').toLowerCase();
  const match = Object.keys(CATEGORY_PHOTOS).find((key) => lower.includes(key));
  return match ? CATEGORY_PHOTOS[match] : 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80';
}

function VegDot() {
  return (
    <span
      title="100% Pure Vegetarian"
      className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-emerald-600 shrink-0"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
    </span>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { location, openLocationModal, detectCurrentLocation, detectingGps } = useLocationContext();
  const { addToCart } = useCart();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuickFilter, setActiveQuickFilter] = useState('ALL');
  const [feed, setFeed] = useState({
    categories: [],
    featuredRestaurants: [],
    recommendedRestaurants: [],
    newlyRegisteredRestaurants: [],
    popularDishes: [],
    collections: [],
    offers: [],
    locationMatchedCount: 0,
    showingFallbackAllCities: false
  });
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const fetchHomeFeed = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setFeedError('');
    }
    try {
      const params = new URLSearchParams();
      if (location?.lat && location?.lng) {
        params.append('lat', location.lat);
        params.append('lng', location.lng);
      }
      if (location?.city) params.append('city', location.city);
      if (location?.pincode) params.append('pincode', location.pincode);
      if (location?.locality) params.append('locality', location.locality);

      const res = await api.get(`/restaurants/home?${params.toString()}`);
      if (res?.success && res.data) {
        setFeed(res.data);
        setFeedError('');
      }
    } catch (err) {
      if (!silent) {
        setFeedError(err?.message || 'Unable to load restaurants right now. Please try again.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [location?.lat, location?.lng, location?.city, location?.pincode, location?.locality]);

  useEffect(() => {
    fetchHomeFeed();
  }, [fetchHomeFeed]);

  useEffect(() => {
    let debounceTimer;
    const unsubscribe = subscribeToMarketplaceUpdates(
      () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          fetchHomeFeed({ silent: true });
        }, 250);
      },
      () => fetchHomeFeed({ silent: true })
    );
    return () => {
      clearTimeout(debounceTimer);
      unsubscribe();
    };
  }, [fetchHomeFeed]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/restaurants?search=${encodeURIComponent(q)}` : '/restaurants');
  };

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  // Combine and filter restaurants for the Zomato/Swiggy discovery grid
  const combinedRestaurants = useMemo(() => {
    const map = new Map();
    [...(feed.featuredRestaurants || []), ...(feed.recommendedRestaurants || [])].forEach((r) => {
      if (r?._id && !map.has(r._id)) map.set(r._id, r);
    });
    const list = Array.from(map.values());
    if (activeQuickFilter === 'ALL') return list;
    return list.filter((r) => {
      if (activeQuickFilter === 'FAST') return (r.estimatedDeliveryMinutes || 35) <= 35;
      if (activeQuickFilter === 'RATING') return Number(r.rating?.average || 0) >= 4.0;
      if (activeQuickFilter === 'PURE_VEG') return r.isPureJainCertified || r.jainClassification === 'PURE_JAIN';
      if (activeQuickFilter === 'FREE_DELIVERY') return Number(r.deliveryFeePaise ?? 3500) === 0 || Number(r.freeDeliveryAbovePaise || 49900) <= 29900;
      if (activeQuickFilter === 'UNDER_200') return Number(r.minPricePaise || 0) <= 20000;
      if (activeQuickFilter === 'OFFERS') return (r.offers || []).length > 0;
      return true;
    });
  }, [feed.featuredRestaurants, feed.recommendedRestaurants, activeQuickFilter]);

  const heroPrimaryDish = feed.popularDishes?.[0] || null;
  const heroMiniDishes = (feed.popularDishes || []).slice(1, 3);
  const topOffer = feed.offers?.[0] || null;

  return (
    <div className="bg-[#FFFAFA] text-[#171219] min-h-screen">
      {/* 1. ZOMATO / SWIGGY STYLE HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFFAFA] via-[#FFF3F3] to-[#FCE8E8] border-b border-[#F1D9DC] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F1D9DC] shadow-xs text-xs font-bold text-[#8F2638]">
              <Flame size={14} className="text-[#C94C5A]" />
              <span>Order Hot Food Online • Live Restaurant Delivery</span>
            </div>

            <h1 className="font-display font-black text-3xl sm:text-5xl lg:text-[50px] leading-[1.12] tracking-tight text-[#24151A]">
              Craving Great Food,{' '}
              <span className="bg-gradient-to-r from-[#8F2638] to-[#C94C5A] bg-clip-text text-transparent">
                Delivered Hot &amp; Fast to Your Door.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#66565A] max-w-2xl leading-relaxed">
              Discover top-rated neighborhood restaurants, explore full menus, unlock instant deals, and track your food live from kitchen to doorstep.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/restaurants"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm shadow-md shadow-[#8F2638]/15 transition"
              >
                <span>Explore Restaurants</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/become-vendor"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] font-bold text-sm border border-[#E8A0A8]/60 transition"
              >
                <Store size={16} />
                <span>Become a Food Partner</span>
              </Link>
            </div>

            {/* Zomato/Swiggy Unified Location + Dish Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="bg-white p-2 sm:p-2.5 rounded-2xl border border-[#F1D9DC] shadow-lg shadow-[#8F2638]/8 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-3"
            >
              <div className="flex items-center gap-2 px-3 py-2 sm:border-r border-[#F1D9DC] sm:min-w-[215px]">
                <button
                  type="button"
                  onClick={openLocationModal}
                  className="flex items-center gap-2 text-left flex-1 min-w-0"
                >
                  <MapPin size={17} className="text-[#C94C5A] shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-[#24151A] truncate">
                    {location?.label || location?.city || location?.pincode || 'Enter your delivery location'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={detectCurrentLocation}
                  disabled={detectingGps}
                  title="Detect My Location"
                  className="p-1.5 rounded-lg bg-[#FCE8E8] text-[#8F2638] hover:bg-[#F8D7DA] transition shrink-0"
                >
                  <Navigation size={13} />
                </button>
              </div>

              <div className="flex-1 flex items-center gap-2 px-3 py-2">
                <Search size={17} className="text-[#94858A] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for restaurant, cuisine or a dish..."
                  className="w-full text-sm text-[#171219] placeholder:text-[#94858A] focus:outline-none bg-transparent"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm transition shrink-0"
              >
                Search Food
              </button>
            </form>

            {/* Quick Zomato/Swiggy Craving & Delivery Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-bold text-[#94858A] uppercase tracking-wider text-[11px]">Quick Filters:</span>
              <Link to="/restaurants?minRating=4" className="px-3 py-1.5 rounded-full bg-[#8F2638] text-white font-bold">
                Top Rated 4.0+
              </Link>
              <Link to="/restaurants?maxDeliveryTime=35" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                Fast Delivery
              </Link>
              <Link to="/restaurants?pureJain=true" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                Pure Veg
              </Link>
              <Link to="/restaurants?freeDelivery=true" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                Free Delivery
              </Link>
              <Link to="/restaurants?mealType=THALI" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                Thalis &amp; Combos
              </Link>
            </div>
          </div>

          {/* Right Column: Live Zomato/Swiggy Trending Order Showcase */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl border border-[#F1D9DC] shadow-xl shadow-[#8F2638]/10 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black uppercase tracking-wider text-[#8F2638] flex items-center gap-1.5">
                  <Flame size={14} className="text-[#C94C5A]" />
                  <span>Top Picks Ready to Order</span>
                </span>
                {topOffer ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCE8E8] text-[#8F2638] text-[10px] font-extrabold">
                    {topOffer.code} • {topOffer.discountType === 'PERCENTAGE' ? `${topOffer.discountValue}% OFF` : `₹${topOffer.discountValue} OFF`}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-emerald-700">Freshly Prepared</span>
                )}
              </div>

              {/* Spotlight Dish / Featured Kitchen Card */}
              <div className="relative rounded-2xl overflow-hidden bg-[#FFF3F3] border border-[#F1D9DC]">
                <Link to={heroPrimaryDish ? `/restaurants/${heroPrimaryDish.vendor?._id || heroPrimaryDish.vendor}` : '/restaurants'} className="block relative h-48 sm:h-52">
                  <img
                    src={heroPrimaryDish?.images?.[0] || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&q=80'}
                    alt={heroPrimaryDish?.name || 'Special Signature Thali'}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#171219]/85 via-[#171219]/20 to-transparent" />

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#C94C5A] text-white text-[10px] font-extrabold uppercase tracking-wide shadow">
                      {heroPrimaryDish?.isBestseller ? 'Bestseller' : 'Most Ordered'}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow">
                    <span>{Number(heroPrimaryDish?.rating?.average || 4.8).toFixed(1)}</span>
                    <Star size={11} className="fill-white" />
                  </div>

                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#F8D7DA] font-semibold">
                        <VegDot />
                        <span className="truncate">{heroPrimaryDish?.vendor?.kitchenName || 'Top Rated Restaurant'}</span>
                      </div>
                      <h3 className="font-bold text-base sm:text-lg leading-tight truncate mt-0.5">
                        {heroPrimaryDish?.name || 'Chef Special Deluxe Thali'}
                      </h3>
                      <p className="text-[11px] text-white/80 flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} /> {heroPrimaryDish?.vendor?.estimatedDeliveryMinutes || 30} mins
                        </span>
                        <span>• ₹{Math.round(((heroPrimaryDish?.discountPricePaise || heroPrimaryDish?.pricePaise || 24900)) / 100)}</span>
                      </p>
                    </div>
                  </div>
                </Link>

                {heroPrimaryDish && (
                  <div className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#66565A] truncate">
                      {heroPrimaryDish.description || 'Hot & Fresh • Cooked on Order • Fast Delivery'}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(heroPrimaryDish, 1)}
                      className="shrink-0 px-3.5 py-1.5 rounded-xl bg-[#FCE8E8] hover:bg-[#C94C5A] text-[#8F2638] hover:text-white font-extrabold text-xs border border-[#E8A0A8]/70 transition inline-flex items-center gap-1"
                    >
                      <Plus size={13} />
                      <span>ADD</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 2 Compact Mini-Order Cards (Zomato/Swiggy Style) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {heroMiniDishes.length > 0 ? (
                  heroMiniDishes.map((dish) => {
                    const price = Math.round((dish.discountPricePaise || dish.pricePaise) / 100);
                    return (
                      <div
                        key={dish._id}
                        className="p-2.5 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] flex items-center gap-2.5"
                      >
                        <img
                          src={dish.images?.[0] || 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=300&q=80'}
                          alt={dish.name}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#F1D9DC]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <VegDot />
                            <span className="text-[10px] font-bold text-[#8F2638] truncate">
                              {dish.vendor?.kitchenName || 'Partner Kitchen'}
                            </span>
                          </div>
                          <Link
                            to={`/restaurants/${dish.vendor?._id || dish.vendor}`}
                            className="font-bold text-xs text-[#24151A] hover:text-[#8F2638] truncate block mt-0.5"
                          >
                            {dish.name}
                          </Link>
                          <div className="flex items-center justify-between mt-1">
                            <span className="font-black text-xs text-[#24151A]">₹{price}</span>
                            <button
                              type="button"
                              onClick={() => addToCart(dish, 1)}
                              className="px-2 py-0.5 rounded-lg bg-white hover:bg-[#C94C5A] text-[#8F2638] hover:text-white border border-[#E8A0A8] text-[10px] font-extrabold transition"
                            >
                              + ADD
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <>
                    <Link
                      to="/restaurants?mealType=THALI"
                      className="p-3 rounded-2xl bg-[#FFF3F3] hover:bg-[#FCE8E8] border border-[#F1D9DC] transition flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-xs text-[#24151A]">Thalis &amp; Value Combos</p>
                        <p className="text-[11px] text-[#66565A]">Starting ₹149 • 30 mins</p>
                      </div>
                      <ChevronRight size={16} className="text-[#8F2638]" />
                    </Link>
                    <Link
                      to="/restaurants?mealType=SWEETS"
                      className="p-3 rounded-2xl bg-[#FFF3F3] hover:bg-[#FCE8E8] border border-[#F1D9DC] transition flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-xs text-[#24151A]">Desserts &amp; Evening Snacks</p>
                        <p className="text-[11px] text-[#66565A]">Fresh daily • Offers inside</p>
                      </div>
                      <ChevronRight size={16} className="text-[#8F2638]" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
        {feedError && (
          <div className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#C94C5A] flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#8F2638]">
            <span>{feedError}</span>
            <button
              type="button"
              onClick={() => fetchHomeFeed()}
              className="px-3.5 py-1.5 rounded-lg bg-[#C94C5A] text-white hover:bg-[#8F2638] transition"
            >
              Retry
            </button>
          </div>
        )}

        {feed.showingFallbackAllCities && (
          <div className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#66565A]">
              No restaurants currently deliver directly to <strong>{location?.label || location?.city || location?.pincode}</strong>. Showing popular restaurants on Noodle.
            </span>
            <button type="button" onClick={openLocationModal} className="font-bold text-[#8F2638] underline">
              Change Location
            </button>
          </div>
        )}

        {/* 2. SWIGGY-STYLE "WHAT'S ON YOUR MIND?" CATEGORY STRIP */}
        {feed.categories?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">What&apos;s on your mind?</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Tap a category to explore nearby kitchens &amp; menus</p>
              </div>
              <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center gap-1">
                <span>See All</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-4">
              {feed.categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/restaurants?category=${cat._id}`}
                  className="group flex flex-col items-center text-center gap-2.5 p-2 rounded-2xl hover:bg-[#FFF3F3] transition"
                >
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-[#F1D9DC] group-hover:border-[#C94C5A] shadow-sm transition bg-white">
                    <img
                      src={getCategoryPhoto(cat)}
                      alt={cat.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                    />
                  </div>
                  <span className="font-bold text-xs sm:text-sm text-[#24151A] group-hover:text-[#8F2638] line-clamp-1">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 3. TOP RESTAURANTS WITH ZOMATO/SWIGGY FILTER BAR */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display font-black text-2xl text-[#24151A]">
                Top restaurants {location?.city ? `in ${location.city}` : 'near you'}
              </h2>
              <p className="text-xs sm:text-sm text-[#66565A]">Order hot meals delivered fresh to your doorstep</p>
            </div>
            <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center gap-1 shrink-0">
              <span>Explore All Restaurants</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Swiggy/Zomato Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#F1D9DC] font-bold text-[#24151A] shrink-0">
              <SlidersHorizontal size={13} className="text-[#8F2638]" />
              <span>Filter</span>
            </span>
            {[
              { id: 'ALL', label: 'All Restaurants' },
              { id: 'FAST', label: 'Fast Delivery' },
              { id: 'RATING', label: 'Ratings 4.0+' },
              { id: 'PURE_VEG', label: 'Pure Veg' },
              { id: 'FREE_DELIVERY', label: 'Free Delivery' },
              { id: 'UNDER_200', label: 'Under ₹200' },
              { id: 'OFFERS', label: 'Great Offers' }
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActiveQuickFilter(pill.id)}
                className={`px-3.5 py-2 rounded-full font-bold whitespace-nowrap transition shrink-0 ${
                  activeQuickFilter === pill.id
                    ? 'bg-[#8F2638] text-white shadow-xs'
                    : 'bg-white text-[#66565A] border border-[#F1D9DC] hover:border-[#C94C5A]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-72 rounded-2xl bg-white border border-[#F1D9DC] animate-pulse" />
              ))}
            </div>
          ) : combinedRestaurants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {combinedRestaurants.slice(0, 6).map((rest) => (
                <RestaurantCard key={rest._id} restaurant={rest} />
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white border border-[#F1D9DC] text-center space-y-2">
              <p className="text-sm font-bold text-[#24151A]">No restaurants match this filter right now</p>
              <button
                type="button"
                onClick={() => setActiveQuickFilter('ALL')}
                className="text-xs font-bold text-[#8F2638] underline"
              >
                Show All Restaurants
              </button>
            </div>
          )}
        </section>

        {/* 4. ZOMATO-STYLE COLLECTIONS */}
        {feed.collections?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">Collections</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Explore curated lists of top restaurants, cravings, and dishes</p>
              </div>
              <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center gap-1">
                <span>All collections</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {feed.collections.map((col, idx) => {
                const qs = new URLSearchParams(col.filter || {}).toString();
                const cover = COLLECTION_IMAGES[idx % COLLECTION_IMAGES.length];
                return (
                  <Link
                    key={col.id}
                    to={`/restaurants?${qs}`}
                    className="group relative rounded-2xl overflow-hidden h-64 border border-[#F1D9DC] shadow-sm hover:shadow-xl transition"
                  >
                    <img
                      src={cover}
                      alt={col.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#171219]/90 via-[#171219]/30 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                      <h3 className="font-bold text-lg leading-snug">{col.title}</h3>
                      <p className="text-xs text-[#F8D7DA] line-clamp-1">{col.subtitle}</p>
                      <p className="text-xs font-bold text-white inline-flex items-center gap-1 pt-0.5">
                        <span>{col.count}+ Places</span>
                        <ChevronRight size={13} />
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. SWIGGY-STYLE BESTSELLING DISHES */}
        {feed.popularDishes?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">Popular Dishes to Order Now</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Most reordered thalis, snacks, and sweets</p>
              </div>
              <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline">Explore Menu →</Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {feed.popularDishes.slice(0, 8).map((dish) => {
                const selling = dish.discountPricePaise || dish.pricePaise;
                const img = dish.images?.[0] || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80';
                return (
                  <div
                    key={dish._id}
                    className="bg-white rounded-2xl border border-[#F1D9DC] hover:border-[#C94C5A] shadow-xs overflow-hidden flex flex-col justify-between transition"
                  >
                    <div>
                      <Link to={`/restaurants/${dish.vendor?._id || dish.vendor}`} className="block relative h-40 bg-[#FFF3F3] overflow-hidden">
                        <img src={img} alt={dish.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                        {dish.isBestseller && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#C94C5A] text-white text-[10px] font-bold">
                            ★ Bestseller
                          </span>
                        )}
                      </Link>
                      <div className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#8F2638] font-bold">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <VegDot />
                            <span className="truncate">{dish.vendor?.kitchenName || 'Partner Kitchen'}</span>
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 shrink-0">
                            <Star size={11} className="fill-emerald-600 text-emerald-600" />
                            {Number(dish.rating?.average || 4.6).toFixed(1)}
                          </span>
                        </div>
                        <Link
                          to={`/restaurants/${dish.vendor?._id || dish.vendor}`}
                          className="font-bold text-sm text-[#24151A] hover:text-[#8F2638] line-clamp-1 block"
                        >
                          {dish.name}
                        </Link>
                        <p className="text-xs text-[#66565A] line-clamp-2">{dish.description}</p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 flex items-center justify-between border-t border-[#F1D9DC]/60">
                      <div>
                        <span className="font-black text-base text-[#24151A]">₹{(selling / 100).toFixed(0)}</span>
                        {dish.discountPricePaise && dish.pricePaise > dish.discountPricePaise && (
                          <span className="text-xs text-[#94858A] line-through ml-1.5">₹{(dish.pricePaise / 100).toFixed(0)}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(dish, 1)}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-white hover:bg-[#C94C5A] text-[#8F2638] hover:text-white border border-[#E8A0A8] font-extrabold text-xs shadow-2xs transition"
                      >
                        <Plus size={14} />
                        <span>ADD</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. GREAT OFFERS & COUPONS */}
        {feed.offers?.length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="font-display font-black text-2xl text-[#24151A]">Great Offers &amp; Deals</h2>
              <p className="text-xs sm:text-sm text-[#66565A]">Apply promo codes at checkout to save on every order</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {feed.offers.slice(0, 6).map((offer, idx) => (
                <div
                  key={`${offer.code}-${idx}`}
                  className="p-5 rounded-2xl bg-gradient-to-r from-[#FFF3F3] to-white border border-[#E8A0A8]/60 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#8F2638] text-white text-[10px] font-bold">
                      <Tag size={11} />
                      <span>{offer.source === 'RESTAURANT' ? offer.kitchenName : 'NOODLE OFFER'}</span>
                    </div>
                    <h3 className="font-bold text-sm text-[#24151A]">
                      {offer.title ||
                        (offer.discountType === 'PERCENTAGE'
                          ? `${offer.discountValue}% OFF`
                          : `Flat ₹${offer.discountValue} OFF`)}
                    </h3>
                    <p className="text-xs text-[#66565A]">
                      {offer.description || `Min order ₹${Math.round((offer.minOrderPaise || 0) / 100)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(offer.code)}
                    className="shrink-0 px-3 py-2 rounded-xl bg-white border border-dashed border-[#C94C5A] text-[#8F2638] font-mono font-bold text-xs flex items-center gap-1.5 hover:bg-[#FCE8E8] transition"
                  >
                    <span>{offer.code}</span>
                    {copiedCode === offer.code ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. NEWLY ONBOARDED RESTAURANTS */}
        {feed.newlyRegisteredRestaurants?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">New on Noodle</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Freshly joined restaurants delivering near you</p>
              </div>
              <Link to="/restaurants?sort=newest" className="text-xs font-bold text-[#8F2638] hover:underline">
                View Newest →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {feed.newlyRegisteredRestaurants.slice(0, 4).map((rest) => (
                <RestaurantCard key={rest._id} restaurant={rest} />
              ))}
            </div>
          </section>
        )}

        {/* 8. PARTNER WITH US BANNER */}
        <section className="rounded-3xl bg-gradient-to-r from-[#8F2638] to-[#C94C5A] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl shadow-[#8F2638]/15">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Store size={13} />
              <span>Partner With Noodle</span>
            </span>
            <h2 className="font-display font-black text-2xl sm:text-3xl">
              Own a Restaurant, Café, or Cloud Kitchen?
            </h2>
            <p className="text-sm text-[#FCE8E8]">
              List your restaurant on Noodle, reach thousands of food lovers in your city, and manage doorstep orders seamlessly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/become-vendor"
              className="px-6 py-3.5 rounded-xl bg-white text-[#8F2638] font-bold text-sm hover:bg-[#FCE8E8] transition"
            >
              Become a Food Partner
            </Link>
            <Link
              to="/become-delivery-partner"
              className="px-6 py-3.5 rounded-xl bg-[#651B2B] text-white font-bold text-sm hover:bg-[#24151A] transition"
            >
              Deliver With Us
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
