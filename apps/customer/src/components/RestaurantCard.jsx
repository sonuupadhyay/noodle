import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, MapPin, ShieldCheck, Tag } from 'lucide-react';

export default function RestaurantCard({ restaurant }) {
  if (!restaurant) return null;

  const {
    _id,
    kitchenName,
    description,
    logoUrl,
    bannerUrl,
    cuisines = [],
    address = {},
    estimatedDeliveryMinutes = 35,
    distanceKm,
    deliveryFeePaise = 3500,
    minOrderPaise = 14900,
    rating = { average: 4.5, count: 0 },
    isPureJainCertified,
    isOpen = true,
    offers = []
  } = restaurant;

  const coverImage =
    bannerUrl ||
    logoUrl ||
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&q=80';

  const topOffer = offers?.[0];

  return (
    <Link
      to={`/restaurants/${_id}`}
      className="group bg-white rounded-2xl border border-[#F1D9DC] hover:border-[#C94C5A] shadow-xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col"
    >
      {/* Image Header */}
      <div className="relative h-44 bg-[#FFF3F3] overflow-hidden">
        <img
          src={coverImage}
          alt={kitchenName}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${!isOpen ? 'grayscale opacity-75' : ''}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171219]/70 via-transparent to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-xs ${
              isPureJainCertified
                ? 'bg-[#8F2638] text-white'
                : 'bg-white/95 text-[#8F2638] border border-[#F1D9DC]'
            }`}
          >
            <ShieldCheck size={12} />
            {isPureJainCertified ? 'Noodle Verified' : 'Pure Veg Option'}
          </span>

          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
              isOpen ? 'bg-emerald-600 text-white' : 'bg-[#24151A]/85 text-white'
            }`}
          >
            {isOpen ? 'Open' : 'Closed'}
          </span>
        </div>

        {/* Bottom Overlay: Offer + Delivery Time */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          {topOffer ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#C94C5A] text-white text-[11px] font-bold shadow-sm">
              <Tag size={11} />
              {topOffer.title}
            </span>
          ) : (
            <span />
          )}

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 text-[#24151A] text-[11px] font-bold shadow-xs">
            <Clock size={11} className="text-[#C94C5A]" />
            {estimatedDeliveryMinutes} mins
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-base text-[#24151A] group-hover:text-[#8F2638] transition line-clamp-1">
              {kitchenName}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shrink-0">
              <span>{Number(rating?.average || 4.5).toFixed(1)}</span>
              <Star size={11} className="fill-white" />
            </span>
          </div>

          <p className="text-xs text-[#66565A] mt-1 line-clamp-1">
            {cuisines?.join(' • ') || 'North Indian • Fast Food • Beverages'}
          </p>

          {description && (
            <p className="text-xs text-[#94858A] mt-1.5 line-clamp-2 leading-relaxed">
              {description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#F1D9DC] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66565A]">
          <span className="inline-flex items-center gap-1 truncate max-w-[55%]">
            <MapPin size={12} className="text-[#C94C5A] shrink-0" />
            <span className="truncate">
              {address?.locality ? `${address.locality}, ${address.city}` : address?.city || 'Local Hub'}
              {distanceKm !== null && distanceKm !== undefined ? ` • ${distanceKm} km` : ''}
            </span>
          </span>

          <span className="font-semibold text-[#24151A]">
            {deliveryFeePaise === 0 ? 'Free Delivery' : `₹${(deliveryFeePaise / 100).toFixed(0)} delivery`}
            {minOrderPaise ? ` • Min ₹${(minOrderPaise / 100).toFixed(0)}` : ''}
          </span>
        </div>
      </div>
    </Link>
  );
}
