import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Star,
  Clock,
  MapPin,
  ShieldCheck,
  Search,
  Heart,
  Plus,
  Minus,
  Tag,
  CheckCircle2,
  X,
  ArrowLeft
} from 'lucide-react';
import api from '../services/api';
import { subscribeToMarketplaceUpdates } from '../services/socket';
import { useLocationContext } from '../context/LocationContext';
import { useCart } from '../context/CartContext';

export default function RestaurantDetailPage() {
  const { id } = useParams();
  const { location } = useLocationContext();
  const { cart, addToCart, updateQuantity } = useCart();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedMealType, setSelectedMealType] = useState('ALL');
  const [isFavorite, setIsFavorite] = useState(false);
  const [customizingItem, setCustomizingItem] = useState(null);
  const [selectedCustoms, setSelectedCustoms] = useState({});

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (location?.lat && location?.lng) {
        q.append('lat', location.lat);
        q.append('lng', location.lng);
      }
      if (location?.city) q.append('city', location.city);
      if (location?.pincode) q.append('pincode', location.pincode);
      if (menuSearch.trim()) q.append('search', menuSearch.trim());
      if (selectedMealType !== 'ALL') q.append('mealType', selectedMealType);

      const res = await api.get(`/restaurants/${id}?${q.toString()}`);
      if (res?.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id, location?.lat, location?.lng, location?.city, location?.pincode, menuSearch, selectedMealType]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  useEffect(() => {
    let timer;
    const unsubscribe = subscribeToMarketplaceUpdates((evt, payload) => {
      if (
        payload?.vendorId &&
        String(payload.vendorId) !== String(id) &&
        !['review_created', 'review_updated', 'review_deleted', 'food_updated', 'vendor_status_updated', 'offer_updated'].includes(evt)
      ) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => fetchDetail(), 200);
    }, () => fetchDetail());
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [fetchDetail, id]);

  const handleToggleFavorite = async () => {
    const token = localStorage.getItem('pjm_customer_token');
    if (!token) return;
    try {
      const res = await api.post(`/customer/favorites/restaurants/${id}`);
      if (res?.success) setIsFavorite(Boolean(res.data?.isFavorite));
    } catch (err) {}
  };

  const getCartItemQty = (foodId) => {
    return (cart.items || [])
      .filter((i) => String(i.foodItemId || i.foodItem?._id) === String(foodId))
      .reduce((sum, i) => sum + (i.quantity || 0), 0);
  };

  const openCustomizationModal = (item) => {
    const defaults = {};
    (item.customizations || []).forEach((grp) => {
      const defOpt = grp.options?.find((o) => o.isDefault) || grp.options?.[0];
      if (defOpt) defaults[grp.title] = [defOpt];
    });
    setSelectedCustoms(defaults);
    setCustomizingItem(item);
  };

  const handleToggleCustomOption = (group, option) => {
    setSelectedCustoms((prev) => {
      const current = prev[group.title] || [];
      if ((group.maxSelect || 1) === 1) {
        return { ...prev, [group.title]: [option] };
      }
      const exists = current.some((o) => o.name === option.name);
      if (exists) {
        return { ...prev, [group.title]: current.filter((o) => o.name !== option.name) };
      }
      if (current.length >= (group.maxSelect || 2)) {
        return { ...prev, [group.title]: [...current.slice(1), option] };
      }
      return { ...prev, [group.title]: [...current, option] };
    });
  };

  const confirmCustomizationAdd = () => {
    if (!customizingItem) return;
    const flatCustoms = Object.entries(selectedCustoms).flatMap(([groupTitle, opts]) =>
      (opts || []).map((o) => ({
        groupTitle,
        optionName: o.name,
        extraPricePaise: o.extraPricePaise || 0
      }))
    );
    addToCart(
      { ...customizingItem, vendor: data.restaurant },
      1,
      { customizations: flatCustoms, openDrawer: false }
    );
    setCustomizingItem(null);
  };

  if (loading && !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-6">
        <div className="h-64 rounded-3xl bg-white border border-[#F1D9DC] animate-pulse" />
        <div className="h-96 rounded-3xl bg-white border border-[#F1D9DC] animate-pulse" />
      </div>
    );
  }

  if (!data?.restaurant) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-[#24151A]">Restaurant not found</h2>
        <Link to="/restaurants" className="inline-block px-6 py-3 rounded-xl bg-[#C94C5A] text-white font-bold text-sm">
          Back to Restaurants
        </Link>
      </div>
    );
  }

  const { restaurant, categories = [], reviews = [] } = data;
  const coverUrl =
    restaurant.bannerUrl ||
    restaurant.logoUrl ||
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&q=80';

  return (
    <div className="bg-[#FFFAFA] min-h-screen pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
        <Link to="/restaurants" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8F2638] hover:underline">
          <ArrowLeft size={14} />
          <span>All Restaurants</span>
        </Link>

        {/* Restaurant Banner & Header Card */}
        <div className="bg-white rounded-3xl border border-[#F1D9DC] shadow-sm overflow-hidden">
          <div className="relative h-52 sm:h-64 bg-[#FFF3F3]">
            <img src={coverUrl} alt={restaurant.kitchenName} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171219]/80 via-[#171219]/20 to-transparent" />
            <button
              type="button"
              onClick={handleToggleFavorite}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-white/95 text-[#C94C5A] shadow-md hover:scale-105 transition"
              title="Favorite Restaurant"
            >
              <Heart size={18} className={isFavorite ? 'fill-[#C94C5A]' : ''} />
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {restaurant.logoUrl && (
                  <img
                    src={restaurant.logoUrl}
                    alt={restaurant.kitchenName}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#FCE8E8] shrink-0"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display font-black text-2xl sm:text-3xl text-[#24151A]">
                      {restaurant.kitchenName}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FCE8E8] text-[#8F2638] text-[11px] font-bold flex items-center gap-1">
                      <ShieldCheck size={12} />
                      {restaurant.isPureJainCertified ? 'Noodle Verified' : 'Pure Veg Option'}
                    </span>
                  </div>
                  <p className="text-sm text-[#66565A] mt-1">{restaurant.cuisines?.join(' • ')}</p>
                  <p className="text-xs text-[#94858A] mt-1 flex items-center gap-1">
                    <MapPin size={13} className="text-[#C94C5A]" />
                    <span>
                      {restaurant.address?.street ? `${restaurant.address.street}, ` : ''}
                      {restaurant.address?.locality}, {restaurant.address?.city} - {restaurant.address?.pincode}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="font-black text-lg text-emerald-700 flex items-center justify-center gap-1">
                    <span>{Number(restaurant.rating?.average || 4.5).toFixed(1)}</span>
                    <Star size={15} className="fill-emerald-600 text-emerald-600" />
                  </p>
                  <p className="text-[10px] font-bold text-emerald-800">{restaurant.rating?.count || 0} reviews</p>
                </div>
              </div>
            </div>

            {restaurant.description && (
              <p className="text-xs sm:text-sm text-[#66565A] leading-relaxed">{restaurant.description}</p>
            )}

            {/* Operational Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#F1D9DC] text-xs">
              <div className="p-3 rounded-2xl bg-[#FFF3F3]">
                <p className="text-[#94858A] font-semibold">Delivery Time</p>
                <p className="font-bold text-[#24151A] mt-0.5 flex items-center gap-1">
                  <Clock size={13} className="text-[#C94C5A]" />
                  {restaurant.estimatedDeliveryMinutes} mins
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF3F3]">
                <p className="text-[#94858A] font-semibold">Delivery Fee</p>
                <p className="font-bold text-[#24151A] mt-0.5">
                  ₹{((restaurant.deliveryFeePaise || 0) / 100).toFixed(0)}
                  {restaurant.freeDeliveryAbovePaise ? ` (Free > ₹${(restaurant.freeDeliveryAbovePaise / 100).toFixed(0)})` : ''}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF3F3]">
                <p className="text-[#94858A] font-semibold">Minimum Order</p>
                <p className="font-bold text-[#24151A] mt-0.5">₹{((restaurant.minOrderPaise || 0) / 100).toFixed(0)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF3F3]">
                <p className="text-[#94858A] font-semibold">Kitchen Hours</p>
                <p className="font-bold text-[#24151A] mt-0.5">
                  {restaurant.operatingHours?.openTime} - {restaurant.operatingHours?.closeTime} ({restaurant.isOpen ? 'Open' : 'Closed'})
                </p>
              </div>
            </div>

            {/* Available Restaurant Offers */}
            {restaurant.offers?.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {restaurant.offers.map((offer, i) => (
                  <div key={i} className="px-4 py-2.5 rounded-2xl bg-[#FCE8E8] border border-[#E8A0A8] flex items-center gap-2 text-xs">
                    <Tag size={14} className="text-[#8F2638]" />
                    <div>
                      <span className="font-bold text-[#8F2638]">{offer.title}</span>
                      <span className="text-[#66565A] ml-2 font-mono font-bold">USE CODE: {offer.code}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Menu Search & Meal Type Filter */}
        <div className="bg-white p-4 rounded-2xl border border-[#F1D9DC] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-3 text-[#94858A]" />
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search dishes within this menu..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EBD0D4] text-sm focus:outline-none focus:border-[#C94C5A]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'THALI', 'BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS', 'SWEETS'].map((mt) => (
              <button
                key={mt}
                type="button"
                onClick={() => setSelectedMealType(mt)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedMealType === mt
                    ? 'bg-[#C94C5A] text-white'
                    : 'bg-[#FFF3F3] text-[#66565A] hover:border-[#C94C5A] border border-[#F1D9DC]'
                }`}
              >
                {mt === 'ALL' ? 'All Items' : mt}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Categories & Dishes */}
        {categories.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#F1D9DC] p-12 text-center text-sm text-[#66565A]">
            No menu items found matching your filter.
          </div>
        ) : (
          <div className="space-y-8">
            {categories.map((cat) => (
              <section key={cat.categoryId} className="space-y-4">
                <h2 className="font-display font-black text-xl text-[#24151A] flex items-center gap-2">
                  <span>{cat.categoryName}</span>
                  <span className="text-xs font-bold text-[#94858A]">({cat.items.length})</span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cat.items.map((item) => {
                    const qty = getCartItemQty(item._id);
                    const selling = item.discountPricePaise || item.pricePaise;
                    const img = item.images?.[0] || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80';
                    const hasCustom = Array.isArray(item.customizations) && item.customizations.length > 0;

                    return (
                      <div
                        key={item._id}
                        className="bg-white p-4 rounded-2xl border border-[#F1D9DC] hover:border-[#C94C5A]/60 shadow-2xs flex gap-4 justify-between transition"
                      >
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-emerald-600 rounded-xs flex items-center justify-center shrink-0">
                              <span className="w-2 h-2 rounded-full bg-emerald-600" />
                            </span>
                            {item.isBestseller && (
                              <span className="text-[10px] font-bold uppercase text-[#C94C5A] bg-[#FCE8E8] px-2 py-0.5 rounded-full">
                                Bestseller
                              </span>
                            )}
                            {item.jainTags?.pureJain && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                Pure Veg
                              </span>
                            )}
                          </div>

                          <h3 className="font-bold text-base text-[#24151A]">{item.name}</h3>

                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-[#24151A]">₹{(selling / 100).toFixed(0)}</span>
                            {item.discountPricePaise && item.pricePaise > item.discountPricePaise && (
                              <span className="text-xs text-[#94858A] line-through">₹{(item.pricePaise / 100).toFixed(0)}</span>
                            )}
                            <span className="text-[11px] text-[#94858A]">• {item.prepTimeMinutes || 20} min prep</span>
                          </div>

                          <p className="text-xs text-[#66565A] line-clamp-2 leading-relaxed">{item.description}</p>
                        </div>

                        <div className="flex flex-col items-center justify-between gap-2 shrink-0 w-28">
                          <img src={img} alt={item.name} className="w-28 h-24 rounded-2xl object-cover border border-[#F1D9DC]" />
                          {qty > 0 && !hasCustom ? (
                            <div className="w-full flex items-center justify-between bg-[#C94C5A] text-white rounded-xl px-2 py-1.5 text-xs font-bold">
                              <button type="button" onClick={() => updateQuantity(item._id, qty - 1)}>
                                <Minus size={14} />
                              </button>
                              <span>{qty}</span>
                              <button type="button" onClick={() => updateQuantity(item._id, qty + 1)}>
                                <Plus size={14} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!item.isAvailable || !restaurant.isOpen}
                              onClick={() =>
                                hasCustom
                                  ? openCustomizationModal(item)
                                  : addToCart({ ...item, vendor: restaurant }, 1, { openDrawer: false })
                              }
                              className="w-full py-1.5 rounded-xl bg-[#FCE8E8] hover:bg-[#C94C5A] text-[#8F2638] hover:text-white font-bold text-xs border border-[#E8A0A8]/50 transition disabled:opacity-50"
                            >
                              {hasCustom ? '+ Customize' : '+ Add'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Customer Reviews */}
        <section className="bg-white rounded-3xl border border-[#F1D9DC] p-6 space-y-4">
          <h2 className="font-display font-black text-xl text-[#24151A]">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-xs text-[#66565A]">No customer reviews yet. Order from {restaurant.kitchenName} to share the first review!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#24151A]">{rev.customer?.name || 'Verified Customer'}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold">
                      {rev.foodRating || 5} ★
                    </span>
                  </div>
                  {rev.title && <p className="font-bold text-xs text-[#8F2638]">{rev.title}</p>}
                  <p className="text-xs text-[#66565A] leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Dish Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 bg-[#171219]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#F1D9DC] max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-lg text-[#24151A]">{customizingItem.name}</h3>
                <p className="text-xs text-[#66565A]">Customize your dish preparation</p>
              </div>
              <button type="button" onClick={() => setCustomizingItem(null)} className="p-1.5 rounded-full hover:bg-[#FFF3F3]">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 max-h-80 overflow-y-auto">
              {(customizingItem.customizations || []).map((grp) => (
                <div key={grp.title} className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8F2638]">{grp.title}</p>
                  <div className="space-y-1.5">
                    {(grp.options || []).map((opt) => {
                      const active = (selectedCustoms[grp.title] || []).some((o) => o.name === opt.name);
                      return (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => handleToggleCustomOption(grp, opt)}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition ${
                            active
                              ? 'bg-[#FCE8E8] border-[#C94C5A] text-[#8F2638]'
                              : 'bg-white border-[#F1D9DC] text-[#24151A]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {active && <CheckCircle2 size={14} className="text-[#C94C5A]" />}
                            {opt.name}
                          </span>
                          <span>{opt.extraPricePaise > 0 ? `+₹${(opt.extraPricePaise / 100).toFixed(0)}` : 'Included'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={confirmCustomizationAdd}
              className="w-full py-3 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm"
            >
              Add Customized Dish to Cart
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
