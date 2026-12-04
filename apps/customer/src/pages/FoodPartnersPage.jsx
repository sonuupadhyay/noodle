import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Store, ShieldCheck, MapPin, Star, Clock } from 'lucide-react';
import api from '../services/api';
import { subscribeToMarketplaceUpdates } from '../services/socket';

export default function FoodPartnersPage() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPartners = useCallback(() => {
    api.get('/customer/partners')
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) setPartners(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPartners();
    const unsubscribe = subscribeToMarketplaceUpdates((evt) => {
      if (['vendor_status_updated', 'vendor_updated', 'vendor_registered', 'vendor_rating_updated'].includes(evt)) {
        loadPartners();
      }
    }, loadPartners);
    return unsubscribe;
  }, [loadPartners]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-[#FCE8E8] text-[#8F2638] text-xs font-bold uppercase tracking-wider">
            Verified Kitchen Network
          </span>
          <h1 className="font-display font-black text-3xl text-[#24151A] mt-2">Featured Restaurant Partners</h1>
          <p className="text-xs sm:text-sm text-[#66565A] mt-1">
            Top-rated partner kitchens delivering hot, delicious meals across Indian cities.
          </p>
        </div>
        <Link
          to="/become-vendor"
          className="px-5 py-3 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs self-start"
        >
          Register Your Restaurant
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => <div key={n} className="h-56 rounded-2xl bg-white border border-[#F1D9DC] animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {partners.map((p) => (
            <div key={p._id} className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-2xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center">
                    <Store size={20} />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold flex items-center gap-1">
                    <Star size={12} className="fill-emerald-600 text-emerald-600" />
                    {Number(p.rating?.average || 4.8).toFixed(1)}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-[#24151A]">{p.kitchenName}</h3>
                <p className="text-xs text-[#66565A] flex items-center gap-1">
                  <MapPin size={13} className="text-[#C94C5A]" />
                  <span>{p.address?.street || p.address?.locality}, {p.address?.city} - {p.address?.pincode}</span>
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(p.servicePincodes || []).slice(0, 4).map((pin) => (
                    <span key={pin} className="px-2 py-0.5 rounded-md bg-[#FFF3F3] border border-[#F1D9DC] text-[10px] font-mono font-bold text-[#8F2638]">
                      PIN {pin}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#F1D9DC] flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 text-[#66565A] font-semibold">
                  <Clock size={13} className="text-[#C94C5A]" /> ~{p.estimatedDeliveryMinutes || 35} mins
                </span>
                <Link
                  to={`/restaurants/${p._id}`}
                  className="font-bold text-[#8F2638] hover:underline flex items-center gap-1"
                >
                  <span>View Menu →</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
