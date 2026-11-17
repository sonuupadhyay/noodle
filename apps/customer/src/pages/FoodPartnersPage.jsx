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
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <span className="px-3.5 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider inline-flex items-center space-x-1">
          <ShieldCheck size={14} />
          <span>FSSAI & Satvik Certified Kitchens</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          Our Verified Pure Jain Kitchen Partners
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed">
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
          className="w-full px-4 py-3 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-maroon shadow-sm"
        />
      </div>

      {/* Partners List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-200">
          <UtensilsCrossed size={36} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No partner kitchens matched your filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 flex flex-col justify-between hover:shadow-md transition">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-base text-gray-900 leading-tight">{p.kitchenName}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{p.address?.city}, {p.address?.state}</p>
                  </div>
                  <div className="flex items-center space-x-1 bg-saffron/20 px-2 py-0.5 rounded text-maroon text-xs font-bold">
                    <Star size={13} className="fill-saffron text-saffron" />
                    <span>{p.rating?.average || 4.9}</span>
                  </div>
                </div>

                <div className="p-3 bg-cream/70 rounded-xl space-y-1.5 text-[11px] text-gray-700 border border-saffron/20">
                  <div className="flex items-center space-x-1.5">
                    <Award size={13} className="text-maroon shrink-0" />
                    <span className="font-semibold">FSSAI Lic:</span>
                    <span className="font-mono text-gray-800">{p.fssaiLicense || '10023022001234'}</span>
                  </div>
                  <div className="flex items-start space-x-1.5">
                    <MapPin size={13} className="text-maroon shrink-0 mt-0.5" />
                    <span>{p.address?.street || 'Railway Station Platform Road'}</span>
                  </div>
                </div>

                {/* Stations Served */}
                <div>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">
                    Delivering at Stations:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {p.deliveryStations?.map((stn) => (
                      <span key={stn} className="px-2 py-0.5 bg-railBlue/10 text-railBlue rounded text-[10px] font-bold">
                        {stn}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Jain Declaration Tags */}
                <div className="pt-2 border-t border-gray-100 flex flex-wrap gap-1 text-[9px] font-semibold text-green-800">
                  <span className="px-1.5 py-0.5 bg-green-50 border border-green-200 rounded">Zero Onion</span>
                  <span className="px-1.5 py-0.5 bg-green-50 border border-green-200 rounded">Zero Garlic</span>
                  <span className="px-1.5 py-0.5 bg-green-50 border border-green-200 rounded">No Roots</span>
                  <span className="px-1.5 py-0.5 bg-green-50 border border-green-200 rounded">Dedicated Cookware</span>
                </div>
              </div>

              <Link
                to={`/explore?stationCode=${p.deliveryStations?.[0] || 'NDLS'}`}
                className="w-full py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow text-center hover:bg-maroon-dark transition flex items-center justify-center space-x-1 mt-4"
              >
                <span>View Station Menu</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Become a Partner Callout */}
      <div className="bg-gradient-to-r from-maroon to-maroon-dark text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2 text-center md:text-left">
          <h3 className="text-xl sm:text-2xl font-bold font-display">Run a Pure Jain Restaurant or Cloud Kitchen?</h3>
          <p className="text-xs sm:text-sm text-white/80 max-w-xl">
            Partner with Jain Rail Bhojan to deliver pure Satvik thalis to thousands of train passengers every day at your local railway station.
          </p>
        </div>
        <Link
          to="/become-vendor"
          className="px-6 py-3 bg-saffron hover:bg-saffron-dark text-maroon font-bold text-xs rounded-xl shadow transition whitespace-nowrap"
        >
          Register as Food Partner
        </Link>
      </div>
    </div>
  );
}

