import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import {
  Train,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Star,
  ShoppingBag,
  ArrowRight,
  MapPin,
  UtensilsCrossed,
  HeartHandshake,
  Sparkles,
  AlertCircle
} from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('pnr'); // 'pnr' or 'train'
  const [pnr, setPnr] = useState('');
  const [trainNumber, setTrainNumber] = useState('');
  const [journeyDate, setJourneyDate] = useState(new Date().toISOString().slice(0, 10));
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [journeyData, setJourneyData] = useState(null);
  const [featuredFoods, setFeaturedFoods] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    // Fetch featured foods & categories
    const loadHomeData = async () => {
      try {
        const [foodRes, catRes] = await Promise.all([
          api.get('/food/items?featured=true'),
          api.get('/food/categories')
        ]);
        if (foodRes.success) setFeaturedFoods(foodRes.data || []);
        if (catRes.success) setCategories(catRes.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    loadHomeData();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchLoading(true);
    setSearchError('');
    setJourneyData(null);

    try {
      if (searchMode === 'pnr') {
        if (!pnr || pnr.length !== 10) {
          throw new Error('Please enter a valid 10-digit Indian Railways PNR.');
        }
        const res = await api.post('/railway/verify-pnr', { pnr });
        if (res.success) {
          // Fetch route schedule
          const scheduleRes = await api.get(`/railway/trains/${res.data.trainNumber}/schedule`);
          setJourneyData({
            ...res.data,
            schedule: scheduleRes.data?.route || []
          });
        }
      } else {
        const scheduleRes = await api.get(`/railway/trains/${trainNumber}/schedule`);
        if (scheduleRes.success) {
          setJourneyData({
            trainNumber,
            trainName: scheduleRes.data?.trainName || `Train ${trainNumber}`,
            boardingStation: scheduleRes.data?.source || '',
            destinationStation: scheduleRes.data?.destination || '',
            coach: '',
            seat: '',
            passengerName: '',
            schedule: scheduleRes.data?.route || []
          });
        }
      }
    } catch (err) {
      setSearchError(err.message || 'Could not retrieve train schedule');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSelectStation = (stationCode) => {
    let url = `/explore?stationCode=${stationCode}&trainNumber=${journeyData?.trainNumber || trainNumber}`;
    if (journeyData?.coach) url += `&coach=${journeyData.coach}`;
    if (journeyData?.seat) url += `&seat=${journeyData.seat}`;
    navigate(url);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-cream via-cream/80 to-white pt-10 pb-20 border-b border-saffron/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <img 
                  src="/logo.jpg" 
                  alt="Pavitra Jain Meals Official Logo" 
                  className="h-20 sm:h-24 w-auto object-contain rounded-2xl bg-white p-1.5 shadow-xl border-2 border-saffron/40 hover:scale-105 transition duration-300" 
                />
                <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-saffron/20 border border-saffron/40 text-maroon text-xs font-bold shadow-sm">
                  <span>卐</span>
                  <span>100% Guaranteed Pure Jain Food in Train</span>
                </div>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-maroon leading-tight">
                Pure Jain Satvik Food During Your Train Journey
              </h1>

              <p className="text-sm sm:text-base text-gray-700 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Ab train ke safar mein bhojan ki chinta nahi. Apne route ke kisi bhi selected railway station par mangwayein fresh, hygienic aur shuddh Jain ghar ka bana bhojan directly to your coach & seat.
              </p>

              {/* Key Trust Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
                <div className="p-2.5 bg-white rounded-xl border border-saffron/30 shadow-sm text-center">
                  <span className="font-bold text-green-800 block text-sm">Zero Onion</span>
                  <span className="text-[10px] text-gray-500">Pure Satvik</span>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-saffron/30 shadow-sm text-center">
                  <span className="font-bold text-green-800 block text-sm">Zero Garlic</span>
                  <span className="text-[10px] text-gray-500">Ahimsa Certified</span>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-saffron/30 shadow-sm text-center">
                  <span className="font-bold text-green-800 block text-sm">No Root Veg</span>
                  <span className="text-[10px] text-gray-500">Zero Potato/Carrot</span>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-saffron/30 shadow-sm text-center">
                  <span className="font-bold text-maroon block text-sm">Seat Delivery</span>
                  <span className="text-[10px] text-gray-500">Station Platform</span>
                </div>
              </div>
            </div>

            {/* Right Hero Image Card */}
            <div className="lg:col-span-5 relative">
              <div className="rounded-3xl overflow-hidden shadow-2xl border-4 border-white relative bg-cream">
                <img
                  src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80"
                  alt="Pure Jain Thali with Paneer, Rotis and Satvik Dal"
                  className="w-full h-80 sm:h-96 object-cover transform hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-6 text-white">
                  <span className="px-3 py-1 bg-saffron text-maroon font-bold text-xs rounded-full w-fit mb-2 shadow">
                    Freshly Prepared on Order
                  </span>
                  <h3 className="text-xl font-bold font-display">Royal Jain Special Thali Box</h3>
                  <p className="text-xs text-white/80 mt-1">Delivered warm and sealed directly to your coach berth.</p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. PROMINENT TRAIN JOURNEY SEARCH WIDGET */}
          <div className="mt-12 bg-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-saffron/30 relative">
            <div className="flex flex-col sm:flex-row items-center justify-between border-b pb-4 mb-6 gap-3">
              <div>
                <h2 className="text-lg font-bold text-maroon font-display">Find Pure Jain Food on Your Train Route</h2>
                <p className="text-xs text-gray-500">Enter your PNR or Train number to discover verified kitchens at upcoming stations</p>
              </div>

              {/* Mode Toggle */}
              <div className="flex bg-cream p-1 rounded-xl border border-saffron/30 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSearchMode('pnr')}
                  className={`px-4 py-2 rounded-lg transition ${
                    searchMode === 'pnr' ? 'bg-maroon text-white shadow-sm' : 'text-gray-600 hover:text-maroon'
                  }`}
                >
                  Search by 10-Digit PNR
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('train')}
                  className={`px-4 py-2 rounded-lg transition ${
                    searchMode === 'train' ? 'bg-maroon text-white shadow-sm' : 'text-gray-600 hover:text-maroon'
                  }`}
                >
                  Search by Train Number
                </button>
              </div>
            </div>

            {searchError && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2">
                <AlertCircle size={16} />
                <span>{searchError}</span>
              </div>
            )}

            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {searchMode === 'pnr' ? (
                <div className="md:col-span-8">
                  <label className="block text-xs font-bold text-gray-700 mb-1">10-Digit Indian Railways PNR</label>
                  <div className="relative">
                    <Train size={18} className="absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type="text"
                      maxLength={10}
                      required
                      value={pnr}
                      onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 2415896321"
                      className="w-full pl-11 pr-4 py-2.5 text-sm font-mono font-bold tracking-wider border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Train Number or Name</label>
                    <div className="relative">
                      <Train size={18} className="absolute left-3.5 top-3 text-gray-400" />
                      <input
                        type="text"
                        required
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        placeholder="e.g. 12952 (Rajdhani Express)"
                        className="w-full pl-11 pr-4 py-2.5 text-sm font-bold border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Journey Date</label>
                    <input
                      type="date"
                      required
                      value={journeyDate}
                      onChange={(e) => setJourneyDate(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-4 flex items-end">
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="w-full py-2.5 px-6 bg-maroon hover:bg-maroon-dark text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Search size={16} />
                  <span>{searchLoading ? 'Locating Route...' : 'Find Food on My Route'}</span>
                </button>
              </div>
            </form>

            {/* ROUTE TIMELINE PREVIEW (When Searched) */}
            {journeyData && (
              <div className="mt-8 pt-6 border-t border-gray-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-cream p-4 rounded-2xl border border-saffron/30">
                  <div>
                    <span className="text-[10px] font-bold text-maroon px-2 py-0.5 bg-saffron/30 rounded uppercase">
                      Journey Verified
                    </span>
                    <h3 className="font-bold text-base text-gray-900 mt-1">
                      {journeyData.trainNumber} - {journeyData.trainName}
                    </h3>
                    <p className="text-xs text-gray-600">
                      Route: {journeyData.boardingStation} → {journeyData.destinationStation} • Coach: {journeyData.coach || 'B2'}, Berth: {journeyData.seat || '24'}
                    </p>
                  </div>
                  <div className="text-xs text-green-800 font-bold mt-2 sm:mt-0">
                    Select an upcoming station to see kitchen menus:
                  </div>
                </div>

                {/* Stations Timeline */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {journeyData.schedule?.map((stn, index) => (
                    <button
                      key={stn.stationCode}
                      onClick={() => handleSelectStation(stn.stationCode)}
                      className="p-3 rounded-xl border border-gray-200 bg-white hover:border-maroon hover:bg-cream/40 text-left transition shadow-sm group"
                    >
                      <div className="flex justify-between items-center text-[10px] text-gray-400">
                        <span>Stop #{index + 1}</span>
                        <span className="font-bold text-maroon">{stn.scheduledArrival}</span>
                      </div>
                      <p className="font-bold text-sm text-gray-900 mt-1 group-hover:text-maroon transition">
                        {stn.stationCode}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{stn.stationName}</p>
                      <span className="mt-2 block text-[10px] font-bold text-green-700 bg-green-50 px-1.5 py-0.5 rounded text-center">
                        Order Food →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION (6 Steps) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <span className="text-xs font-bold text-saffron uppercase tracking-widest">Simple & Reliable</span>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-maroon">
            How Train Delivery Works
          </h2>
          <p className="text-xs text-gray-600">
            Enjoy fresh, warm, pure Jain Satvik food delivered right at your seat without leaving the train
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { step: '01', title: 'Enter PNR / Train', desc: 'Provide your 10-digit PNR or select your train number & date.' },
            { step: '02', title: 'Select Delivery Station', desc: 'Choose an upcoming railway station along your journey route.' },
            { step: '03', title: 'Pick Pure Jain Dishes', desc: 'Choose from certified Jain kitchens (Zero Onion, Garlic, Root Veg).' },
            { step: '04', title: 'Pay Securely Online', desc: 'Complete payment via UPI, Card or Netbanking with instant receipt.' },
            { step: '05', title: 'Kitchen Cooks Fresh', desc: 'Local Jain kitchen cooks your meal fresh according to train live ETA.' },
            { step: '06', title: 'Seat Delivery with OTP', desc: 'Delivery partner arrives at your coach with your sealed meal.' }
          ].map((s) => (
            <div key={s.step} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm relative text-center flex flex-col justify-between">
              <div>
                <span className="text-2xl font-black font-display text-saffron/40 block mb-1">{s.step}</span>
                <h3 className="font-bold text-sm text-gray-900 mb-1">{s.title}</h3>
                <p className="text-[11px] text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FOOD CATEGORIES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold font-display text-maroon">Pure Jain Food Categories</h2>
            <p className="text-xs text-gray-500">Every category strictly adheres to Jain Ahimsa principles</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-maroon hover:underline flex items-center space-x-1">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-center text-xs">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="p-3 bg-white rounded-2xl border border-gray-200 shadow-sm hover:border-maroon hover:shadow-md transition group"
            >
              <div className="w-12 h-12 rounded-xl bg-cream text-maroon flex items-center justify-center mx-auto mb-2 text-xl font-bold group-hover:scale-110 transition">
                🍛
              </div>
              <p className="font-bold text-gray-800 group-hover:text-maroon transition">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SACRED JAIN FOOD PROMISE BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-maroon via-maroon-dark to-maroon text-white rounded-3xl p-8 sm:p-10 shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3 py-1 bg-saffron text-maroon text-xs font-bold rounded-full uppercase tracking-wider">
              Sacred Ahimsa Promise
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">
              Strictly Zero Onion, Zero Garlic & Zero Root Vegetables
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              We understand the sanctity of your dietary vows. Our partner kitchens undergo stringent inspection and sign sworn legal affidavits to guarantee separate cookware, pure Satvik spices, and complete absence of underground roots.
            </p>

            <div className="pt-2">
              <Link
                to="/jain-promise"
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-saffron hover:bg-saffron-dark text-maroon font-bold text-xs rounded-xl shadow transition"
              >
                <span>Read Full Satvik Declaration</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FEATURED PURE JAIN FOOD ITEMS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold font-display text-maroon">Popular Passenger Choices</h2>
            <p className="text-xs text-gray-500">Most requested fresh Jain meals on major train routes</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-maroon hover:underline flex items-center space-x-1">
            <span>Explore Full Menu</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredFoods.map((food) => (
            <div key={food._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div className="h-44 relative bg-cream">
                  <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 bg-green-700 text-white text-[10px] font-bold rounded shadow">
                    Pure Satvik
                  </span>
                  <span className="absolute bottom-2 right-2 px-2.5 py-1 bg-maroon text-white font-bold text-xs rounded-lg shadow">
                    ₹{(food.discountPricePaise ? food.discountPricePaise / 100 : food.pricePaise / 100).toFixed(2)}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-sm text-gray-900 leading-snug">{food.name}</h3>
                  <p className="text-[11px] text-gray-500 line-clamp-2">{food.description}</p>
                  <p className="text-[10px] text-maroon font-bold">Kitchen: {food.vendor?.kitchenName}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {food.jainTags?.slice(0, 3).map((tag) => (
                      <span key={tag} className="px-1.5 py-0.5 bg-green-50 text-green-800 text-[9px] font-semibold rounded border border-green-200">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] text-gray-500 font-medium">Prep: {food.prepTimeMinutes} mins</span>
                <Link
                  to={`/explore?foodId=${food._id}`}
                  className="px-3 py-1.5 bg-maroon text-white rounded-xl text-xs font-bold shadow hover:bg-maroon-dark transition"
                >
                  Order for Train
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

