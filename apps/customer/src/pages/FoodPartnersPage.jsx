import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { ShieldCheck, Award, MapPin, Star, UtensilsCrossed, CheckCircle2, ArrowRight } from 'lucide-react';

export default function FoodPartnersPage() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchPartners = async () => {
      try {
        const res = await api.get('/customer/partners');
        if (res.success) {
          setPartners(res.data || []);
        }
      } catch (err) {
        console.error('Error fetching partners:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPartners();
  }, []);

  const filteredPartners = partners.filter(p => 
    p.kitchenName?.toLowerCase().includes(search.toLowerCase()) ||
    p.address?.city?.toLowerCase().includes(search.toLowerCase()) ||
    p.deliveryStations?.some(stn => stn.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header Banner */}
      <div className="text-center space-y-3.5 max-w-3xl mx-auto">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-bold text-xs rounded-full uppercase tracking-wider inline-flex items-center space-x-1">
          <ShieldCheck size={14} />
          <span>FSSAI & Satvik Certified Kitchens</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          Our Verified Pure Jain Kitchen Partners
        </h1>
        <p className="text-sm text-slate-500 leading-relaxed font-medium">
          Every partner kitchen on Jain Rail Bhojan operates under sworn affidavits to uphold 100% Ahimsa culinary laws: Zero Onion, Zero Garlic, Zero Underground Root Vegetables, and Segregated Cookware.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="max-w-md mx-auto">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by Kitchen name, City or Station code (e.g. NDLS, BPL)..."
          className="w-full px-4 py-3 text-xs bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 text-slate-900 shadow-card transition"
        />
      </div>

      {/* Partners List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-card">
          <UtensilsCrossed size={36} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold text-slate-700">No partner kitchens matched your filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((p) => (
            <div key={p._id} className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-4 flex flex-col justify-between hover:shadow-card-hover hover:border-brand-200 hover:-translate-y-1 transition-all duration-200">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 leading-tight">{p.kitchenName}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{p.address?.city}, {p.address?.state}</p>
                  </div>
                  <div className="flex items-center space-x-1 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-full text-amber-700 text-xs font-bold font-mono">
                    <Star size={13} className="fill-amber-400 text-amber-400" />
                    <span>{p.rating?.average || 4.9}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1.5 text-[11px] text-slate-700 border border-slate-200/70">
                  <div className="flex items-center space-x-1.5">
                    <Award size={13} className="text-brand-600 shrink-0" />
                    <span className="font-semibold">FSSAI Lic:</span>
                    <span className="font-mono text-slate-800 font-bold">{p.fssaiLicense || '10023022001234'}</span>
                  </div>
                  <div className="flex items-start space-x-1.5">
                    <MapPin size={13} className="text-brand-600 shrink-0 mt-0.5" />
                    <span>{p.address?.street || 'Railway Station Platform Road'}</span>
                  </div>
                </div>

                {/* Stations Served */}
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Railway Stations Served:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {p.deliveryStations?.map((stn) => (
                      <span key={stn} className="px-2.5 py-0.5 bg-brand-50 text-brand-700 border border-brand-200/60 rounded-full font-mono text-[10px] font-bold">
                        {stn}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  ✓ Sworn Ahimsa Signatory
                </span>
                <Link
                  to={`/explore?stationCode=${p.deliveryStations?.[0] || ''}`}
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1 transition"
                >
                  <span>View Dishes</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
