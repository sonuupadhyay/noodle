import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  Navigation,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Star,
  Clock,
  Tag,
  Plus,
  Store,
  CheckCircle2,
  Leaf,
  Copy,
  Check
} from 'lucide-react';
import api from '../services/api';
import { useLocationContext } from '../context/LocationContext';
import { useCart } from '../context/CartContext';
import RestaurantCard from '../components/RestaurantCard';

export default function HomePage() {
  const navigate = useNavigate();
  const { location, openLocationModal, detectCurrentLocation, detectingGps } = useLocationContext();
  const { addToCart } = useCart();

  const [searchQuery, setSearchQuery] = useState('');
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
  const [copiedCode, setCopiedCode] = useState('');

  const fetchHomeFeed = useCallback(async () => {
    setLoading(true);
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
      }
    } catch (err) {
      // keep existing state cleanly
    } finally {
      setLoading(false);
    }
  }, [location?.lat, location?.lng, location?.city, location?.pincode, location?.locality]);

  useEffect(() => {
    fetchHomeFeed();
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

  return (
    <div className="bg-[#FFFAFA] text-[#171219] min-h-screen">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFFAFA] via-[#FFF3F3] to-[#FCE8E8] border-b border-[#F1D9DC] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F1D9DC] shadow-xs text-xs font-bold text-[#8F2638]">
              <ShieldCheck size={14} className="text-[#C94C5A]" />
              <span>100% Pure Jain & Satvik Food Marketplace</span>
            </div>

            <h1 className="font-display font-black text-3xl sm:text-5xl lg:text-[52px] leading-[1.12] tracking-tight text-[#24151A]">
              Pure Jain Food,{' '}
              <span className="bg-gradient-to-r from-[#8F2638] to-[#C94C5A] bg-clip-text text-transparent">
                Delivered Fresh to Your Doorstep.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#66565A] max-w-2xl leading-relaxed">
              Discover trusted Jain restaurants and enjoy delicious, pure Satvik meals delivered straight to your home.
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

            {/* Zomato/Swiggy Location + Restaurant/Dish Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="bg-white p-2 sm:p-2.5 rounded-2xl border border-[#F1D9DC] shadow-lg shadow-[#8F2638]/8 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-4"
            >
              <div className="flex items-center gap-2 px-3 py-2 sm:border-r border-[#F1D9DC] sm:min-w-[215px]">
                <button
                  type="button"
                  onClick={openLocationModal}
                  className="flex items-center gap-2 text-left flex-1 min-w-0"
                >
                  <MapPin size={17} className="text-[#C94C5A] shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-[#24151A] truncate">
                    {location?.label || location?.city || location?.pincode || 'Select City / Area'}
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
                  placeholder="Search for Jain thalis, sweets, dishes, or restaurants..."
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

            {/* Quick Purity Filter Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-bold text-[#94858A] uppercase tracking-wider text-[11px]">Purity Filters:</span>
              <Link to="/restaurants?pureJain=true" className="px-3 py-1.5 rounded-full bg-[#8F2638] text-white font-bold">
                ✓ 100% Pure Jain
              </Link>
              <Link to="/restaurants?noOnionGarlic=true" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                Zero Onion & Garlic
              </Link>
              <Link to="/restaurants?satvik=true" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                Satvik Kitchens
              </Link>
              <Link to="/restaurants?noRootVeg=true" className="px-3 py-1.5 rounded-full bg-white border border-[#F1D9DC] hover:border-[#C94C5A] text-[#66565A] font-semibold">
                No Root Vegetables
              </Link>
            </div>
          </div>

          {/* Right Highlight Card */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl border border-[#F1D9DC] shadow-xl shadow-[#8F2638]/10 p-5 sm:p-6 space-y-5">
              <div className="relative rounded-2xl overflow-hidden h-56 sm:h-64 bg-[#FFF3F3]">
                <img
                  src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&q=80"
                  alt="Fresh Pure Jain Satvik Thali"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#24151A]/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <span className="px-2.5 py-1 rounded-full bg-[#C94C5A] text-[10px] font-bold uppercase tracking-wider">
                    Verified Ahimsa Standard
                  </span>
                  <h3 className="font-bold text-lg mt-2">Separate Utensils • Zero Contamination</h3>
                  <p className="text-xs text-[#F8D7DA]">Freshly cooked per order in 100% Pure Jain certified kitchens.</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC]">
                  <p className="text-lg font-black text-[#8F2638]">100%</p>
                  <p className="text-[11px] font-semibold text-[#66565A]">No Onion & Garlic</p>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC]">
                  <p className="text-lg font-black text-[#8F2638]">Zero</p>
                  <p className="text-[11px] font-semibold text-[#66565A]">Root Vegetables</p>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC]">
                  <p className="text-lg font-black text-[#8F2638]">~30 min</p>
                  <p className="text-[11px] font-semibold text-[#66565A]">Doorstep Delivery</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {feed.showingFallbackAllCities && (
          <div className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#66565A]">
              No restaurants deliver directly to <strong>{location?.label || location?.city || location?.pincode}</strong> yet. Showing all verified Jain kitchens on Noodle.
            </span>
            <button type="button" onClick={openLocationModal} className="font-bold text-[#8F2638] underline">
              Change Location
            </button>
          </div>
        )}

        {/* 2. FOOD CATEGORIES */}
        {feed.categories?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">What's Your Satvik Craving Today?</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Browse authentic Jain categories prepared fresh</p>
              </div>
              <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center gap-1">
                <span>View All</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {feed.categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/restaurants?category=${cat._id}`}
                  className="group p-4 rounded-2xl bg-white border border-[#F1D9DC] hover:border-[#C94C5A] hover:bg-[#FFF3F3] text-center shadow-xs transition flex flex-col items-center justify-center gap-2"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center group-hover:scale-105 transition">
                    <Leaf size={20} />
                  </div>
                  <span className="font-bold text-xs text-[#24151A] line-clamp-1">{cat.name}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 3. PURE JAIN & SATVIK COLLECTIONS */}
        {feed.collections?.length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="font-display font-black text-2xl text-[#24151A]">Curated Pure Jain & Satvik Collections</h2>
              <p className="text-xs sm:text-sm text-[#66565A]">Handpicked collections audited for strict dietary purity</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {feed.collections.map((col) => {
                const qs = new URLSearchParams(col.filter || {}).toString();
                return (
                  <Link
                    key={col.id}
                    to={`/restaurants?${qs}`}
                    className="group p-5 rounded-2xl bg-gradient-to-br from-white to-[#FFF3F3] border border-[#F1D9DC] hover:border-[#C94C5A] shadow-xs hover:shadow-md transition flex flex-col justify-between min-h-[148px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold uppercase tracking-wider">
                        Collection
                      </span>
                      <span className="text-xs font-bold text-[#94858A]">{col.count}+ options</span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-base text-[#24151A] group-hover:text-[#8F2638] transition">{col.title}</h3>
                      <p className="text-xs text-[#66565A] mt-1 leading-relaxed">{col.subtitle}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. FEATURED JAIN RESTAURANTS */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-black text-2xl text-[#24151A]">
                Featured Jain Restaurants {location?.city ? `in ${location.city}` : ''}
              </h2>
              <p className="text-xs sm:text-sm text-[#66565A]">Top verified kitchens trusted for Pure Satvik preparation</p>
            </div>
            <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center gap-1">
              <span>See All Restaurants</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-72 rounded-2xl bg-white border border-[#F1D9DC] animate-pulse" />
              ))}
            </div>
          ) : feed.featuredRestaurants?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {feed.featuredRestaurants.map((rest) => (
                <RestaurantCard key={rest._id} restaurant={rest} />
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white border border-[#F1D9DC] text-center text-sm text-[#66565A]">
              No restaurants available yet. Register as a food partner to get listed!
            </div>
          )}
        </section>

        {/* 5. POPULAR & BEST-SELLING DISHES */}
        {feed.popularDishes?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">Popular & Best-Selling Jain Meals</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Most loved thalis, ghar-ka-khana combos, and mithais</p>
              </div>
              <Link to="/restaurants" className="text-xs font-bold text-[#8F2638] hover:underline">Explore Menu</Link>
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
                            Bestseller
                          </span>
                        )}
                      </Link>
                      <div className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-[#8F2638] font-bold">
                          <span className="truncate">{dish.vendor?.kitchenName || 'Jain Kitchen'}</span>
                          <span className="inline-flex items-center gap-0.5 text-emerald-700">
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FCE8E8] hover:bg-[#C94C5A] text-[#8F2638] hover:text-white font-bold text-xs transition"
                      >
                        <Plus size={14} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. OFFERS & DISCOUNTS */}
        {feed.offers?.length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="font-display font-black text-2xl text-[#24151A]">Active Offers & Satvik Savings</h2>
              <p className="text-xs sm:text-sm text-[#66565A]">Apply verified promo codes during checkout</p>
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

        {/* 7. RECOMMENDED & NEWLY REGISTERED RESTAURANTS */}
        {feed.recommendedRestaurants?.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-2xl text-[#24151A]">Recommended & Newly Joined Kitchens</h2>
                <p className="text-xs sm:text-sm text-[#66565A]">Highest rated Pure Jain kitchens & newly certified partners</p>
              </div>
              <Link to="/restaurants?sort=rating" className="text-xs font-bold text-[#8F2638] hover:underline">
                Top Rated →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(feed.newlyRegisteredRestaurants?.length ? feed.newlyRegisteredRestaurants : feed.recommendedRestaurants)
                .slice(0, 4)
                .map((rest) => (
                  <RestaurantCard key={rest._id} restaurant={rest} />
                ))}
            </div>
          </section>
        )}

        {/* 8. PARTNER CTA BANNER */}
        <section className="rounded-3xl bg-gradient-to-r from-[#8F2638] to-[#C94C5A] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl shadow-[#8F2638]/15">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Sparkles size={13} />
              <span>Partner With Noodle</span>
            </span>
            <h2 className="font-display font-black text-2xl sm:text-3xl">
              Own a Pure Jain Restaurant or Satvik Home Kitchen?
            </h2>
            <p className="text-sm text-[#FCE8E8]">
              Reach thousands of Jain families in your city. Manage your menu, delivery radius, and orders effortlessly on the Noodle Vendor Portal.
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
              Join Delivery Fleet
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
