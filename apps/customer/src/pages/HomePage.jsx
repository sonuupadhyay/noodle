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
    <div className="space-y-16 pb-16 bg-sky-50/30">
      {/* 1. HERO SECTION - Styled with clean Sky Blue background and Logo's signature Crimson & Emerald tones */}
      <section className="relative overflow-hidden bg-gradient-to-b from-sky-100/90 via-sky-50/60 to-white pt-8 pb-20 border-b-2 border-sky-200">
        {/* Subtle ambient lighting mirroring train sky and emerald landscape */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-sky-200/50 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-cyan-200/40 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Headline with Logo's signature Crimson & Emerald tones */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display leading-[1.12] tracking-tight text-gray-900">
                <span className="text-[#8B0000] drop-shadow-xs">Pavitra Pure Jain </span>
                <span className="text-[#0A5C2C] bg-gradient-to-r from-[#0A5C2C] via-[#0F6B38] to-[#147A3F] bg-clip-text text-transparent">
                  Satvik Bhojan
                </span>
                <span className="block text-gray-900 mt-1 sm:mt-2 text-2xl sm:text-4xl lg:text-5xl font-extrabold">
                  Delivered Right at Your Train Seat
                </span>
              </h1>

              <p className="text-sm sm:text-base text-gray-700 leading-relaxed max-w-xl mx-auto lg:mx-0 font-medium">
                Ab train ke safar mein shuddh bhojan ki chinta nahi. Apne route ke kisi bhi railway station par mangwayein 100% Ahimsa parampara se bana fresh, hygienic aur shuddh Jain ghar ka bhojan directly to your coach & seat.
              </p>

              {/* The 4 Core Pillars with Real Photos (Zero Onion, Zero Garlic, No Root Veg, Seat Delivery) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                <div className="p-3 bg-white/95 rounded-2xl border-2 border-sky-200 shadow-sm text-center hover:border-sky-400 hover:shadow-md transition group">
                  <div className="relative w-12 h-12 mx-auto mb-1.5 rounded-full overflow-hidden border-2 border-red-500 shadow-xs">
                    <img 
                      src="/images/zero-onion.jpg" 
                      alt="Zero Onion" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <span className="absolute inset-0 bg-red-950/20 flex items-center justify-center">
                      <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-black shadow border border-white">
                        ✕
                      </span>
                    </span>
                  </div>
                  <span className="font-extrabold text-[#8B0000] block text-xs">Zero Onion</span>
                  <span className="text-[10px] text-gray-500 font-semibold">Ahimsa Certified</span>
                </div>

                <div className="p-3 bg-white/95 rounded-2xl border-2 border-emerald-400/60 shadow-sm text-center hover:border-emerald-500 hover:shadow-md transition group">
                  <div className="relative w-12 h-12 mx-auto mb-1.5 rounded-full overflow-hidden border-2 border-emerald-600 shadow-xs">
                    <img 
                      src="/images/zero-garlic.jpg" 
                      alt="Zero Garlic" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <span className="absolute inset-0 bg-emerald-950/20 flex items-center justify-center">
                      <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-black shadow border border-white">
                        ✕
                      </span>
                    </span>
                  </div>
                  <span className="font-extrabold text-[#0A5C2C] block text-xs">Zero Garlic</span>
                  <span className="text-[10px] text-gray-500 font-semibold">Pure Satvik Vow</span>
                </div>

                <div className="p-3 bg-white/95 rounded-2xl border-2 border-sky-200 shadow-sm text-center hover:border-sky-400 hover:shadow-md transition group">
                  <div className="relative w-12 h-12 mx-auto mb-1.5 rounded-full overflow-hidden border-2 border-amber-600 shadow-xs">
                    <img 
                      src="/images/no-root-veg.jpg" 
                      alt="No Root Vegetables" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <span className="absolute inset-0 bg-amber-950/20 flex items-center justify-center">
                      <span className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-black shadow border border-white">
                        ✕
                      </span>
                    </span>
                  </div>
                  <span className="font-extrabold text-sky-950 block text-xs">No Root Veg</span>
                  <span className="text-[10px] text-gray-500 font-semibold">Zero Potato/Carrot</span>
                </div>

                <div className="p-3 bg-white/95 rounded-2xl border-2 border-blue-400/60 shadow-sm text-center hover:border-blue-500 hover:shadow-md transition group">
                  <div className="relative w-12 h-12 mx-auto mb-1.5 rounded-full overflow-hidden border-2 border-blue-600 shadow-xs">
                    <img 
                      src="/images/train-delivery.jpg" 
                      alt="Seat Delivery at Train" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <span className="absolute inset-0 bg-blue-950/15 flex items-center justify-center">
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[9px] font-black shadow border border-white">
                        ✓
                      </span>
                    </span>
                  </div>
                  <span className="font-extrabold text-blue-900 block text-xs">Seat Delivery</span>
                  <span className="text-[10px] text-gray-500 font-semibold">At Train Coach</span>
                </div>
              </div>
            </div>

            {/* Right Hero Image Card - Framed in the Logo's Ornate Gold & Dual Ribbon */}
            <div className="lg:col-span-5 relative">
              <div className="relative p-1.5 rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 shadow-2xl shadow-amber-900/20">
                <div className="rounded-2xl overflow-hidden relative bg-sky-50">
                  <img
                    src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80"
                    alt="Pure Jain Thali with Paneer, Rotis and Satvik Dal"
                    className="w-full h-80 sm:h-96 object-cover transform hover:scale-105 transition duration-500"
                  />
                  {/* Top Floating Logo-style Ribbon */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 p-1 bg-black/60 backdrop-blur-md rounded-xl border border-amber-400/60 shadow-md">
                      <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#7B0813] to-[#9E0D1C] text-white font-display font-extrabold text-xs border border-amber-300">
                        Pavitra
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#0A5326] to-[#0F6B38] text-amber-200 font-display font-extrabold text-xs border border-amber-300">
                        Special Thali
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-400 text-red-950 font-extrabold text-[10px] shadow-md border border-amber-200">
                      Fresh On Order
                    </span>
                  </div>

                  {/* Bottom Content Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                    <div className="flex items-center space-x-1.5 text-amber-300 text-[11px] font-bold mb-1">
                      <span>🚆</span>
                      <span>Vande Bharat & Express Platform Delivery</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold font-display text-white">
                      Royal Jain Special Thali Box
                    </h3>
                    <p className="text-xs text-white/90 mt-1 leading-relaxed">
                      Cooked fresh near the station in pure Satvik spices. Delivered warm, sealed and tamper-evident directly to your train coach & berth.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. PROMINENT TRAIN JOURNEY SEARCH WIDGET - Styled with Golden Trim and Dual Ribbons */}
          <div className="mt-12 bg-white/95 rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-sky-300 relative">
            <div className="flex flex-col sm:flex-row items-center justify-between border-b border-sky-100 pb-5 mb-6 gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-[#8B0000] flex items-center justify-center font-bold text-lg border border-sky-300">
                  🚆
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#8B0000] font-display">
                    Find Pure Jain Food on Your Train Route
                  </h2>
                  <p className="text-xs text-gray-500">
                    Enter your PNR or Train number to discover verified kitchens at upcoming stations
                  </p>
                </div>
              </div>

              {/* Mode Toggle - Matching the Logo's Red & Green Ribbon */}
              <div className="flex bg-sky-50 p-1 rounded-2xl border-2 border-sky-200 text-xs font-extrabold shadow-inner">
                <button
                  type="button"
                  onClick={() => setSearchMode('pnr')}
                  className={`px-4 py-2 rounded-xl transition ${
                    searchMode === 'pnr'
                      ? 'bg-gradient-to-r from-[#8B0000] to-[#700000] text-white shadow-md border border-amber-300'
                      : 'text-gray-600 hover:text-[#8B0000]'
                  }`}
                >
                  Search by 10-Digit PNR
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('train')}
                  className={`px-4 py-2 rounded-xl transition ${
                    searchMode === 'train'
                      ? 'bg-gradient-to-r from-[#0A5C2C] to-[#063819] text-amber-200 shadow-md border border-amber-300'
                      : 'text-gray-600 hover:text-[#0A5C2C]'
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
                    <Train size={18} className="absolute left-3.5 top-3 text-amber-600" />
                    <input
                      type="text"
                      maxLength={10}
                      required
                      value={pnr}
                      onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 2415896321"
                      className="w-full pl-11 pr-4 py-2.5 text-sm font-mono font-bold tracking-wider border-2 border-gray-300 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Train Number or Name</label>
                    <div className="relative">
                      <Train size={18} className="absolute left-3.5 top-3 text-amber-600" />
                      <input
                        type="text"
                        required
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        placeholder="e.g. 12952 (Rajdhani Express)"
                        className="w-full pl-11 pr-4 py-2.5 text-sm font-bold border-2 border-gray-300 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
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
                      className="w-full px-3 py-2.5 text-sm border-2 border-gray-300 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-4 flex items-end">
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="w-full py-2.5 px-6 bg-gradient-to-r from-[#8B0000] via-[#9E0D1C] to-[#7B0813] hover:from-[#9E0D1C] hover:to-[#8B0000] text-white font-extrabold text-sm rounded-xl shadow-lg border-2 border-amber-400/80 transition flex items-center justify-center space-x-2 disabled:opacity-50 hover:scale-[1.01]"
                >
                  <Search size={16} />
                  <span>{searchLoading ? 'Locating Route...' : 'Find Food on My Route'}</span>
                </button>
              </div>
            </form>

            {/* ROUTE TIMELINE PREVIEW (When Searched) */}
            {journeyData && (
              <div className="mt-8 pt-6 border-t border-sky-200/80 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-sky-50 p-4 rounded-2xl border-2 border-sky-200">
                  <div>
                    <span className="text-[10px] font-extrabold text-[#8B0000] px-2.5 py-0.5 bg-sky-100 rounded uppercase border border-sky-300">
                      Journey Verified
                    </span>
                    <h3 className="font-extrabold text-base text-gray-900 mt-1">
                      {journeyData.trainNumber} - {journeyData.trainName}
                    </h3>
                    <p className="text-xs text-gray-600">
                      Route: {journeyData.boardingStation} → {journeyData.destinationStation} • Coach: {journeyData.coach || 'B2'}, Berth: {journeyData.seat || '24'}
                    </p>
                  </div>
                  <div className="text-xs text-[#0A5C2C] font-extrabold mt-2 sm:mt-0">
                    Select an upcoming station to see kitchen menus:
                  </div>
                </div>

                {/* Stations Timeline */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {journeyData.schedule?.map((stn, index) => (
                    <button
                      key={stn.stationCode}
                      onClick={() => handleSelectStation(stn.stationCode)}
                      className="p-3 rounded-2xl border-2 border-sky-200 bg-white hover:border-[#8B0000] hover:bg-sky-50 text-left transition shadow-xs group"
                    >
                      <div className="flex justify-between items-center text-[10px] text-gray-400">
                        <span>Stop #{index + 1}</span>
                        <span className="font-bold text-[#8B0000]">{stn.scheduledArrival}</span>
                      </div>
                      <p className="font-extrabold text-sm text-gray-900 mt-1 group-hover:text-[#8B0000] transition">
                        {stn.stationCode}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{stn.stationName}</p>
                      <span className="mt-2 block text-[10px] font-extrabold text-[#0A5C2C] bg-emerald-50 px-1.5 py-0.5 rounded text-center border border-emerald-200">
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

      {/* 3. HOW IT WORKS SECTION (6 Steps with Ahimsa Medallions) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <span className="px-3 py-1 bg-sky-100 text-sky-950 border border-sky-300 rounded-full text-xs font-extrabold uppercase tracking-widest inline-block">
            Simple & Reliable
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#8B0000]">
            How Train Delivery Works
          </h2>
          <p className="text-xs text-gray-600 font-medium">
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
            <div key={s.step} className="bg-white p-5 rounded-2xl border-2 border-sky-100 hover:border-sky-300 shadow-sm relative text-center flex flex-col justify-between transition">
              <div>
                <span className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-sky-600 text-white font-black text-sm shadow-sm border border-sky-300 flex items-center justify-center mx-auto mb-2">
                  {s.step}
                </span>
                <h3 className="font-extrabold text-sm text-gray-900 mb-1">{s.title}</h3>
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
            <h2 className="text-2xl font-extrabold font-display text-[#8B0000]">Pure Jain Food Categories</h2>
            <p className="text-xs text-gray-500">Every category strictly adheres to Jain Ahimsa principles</p>
          </div>
          <Link to="/explore" className="text-xs font-extrabold text-[#8B0000] hover:underline flex items-center space-x-1">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-center text-xs">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="p-3 bg-white rounded-2xl border-2 border-sky-100 shadow-xs hover:border-[#8B0000] hover:shadow-md transition group"
            >
              <div className="w-12 h-12 rounded-xl bg-sky-50 text-[#8B0000] border border-sky-200 flex items-center justify-center mx-auto mb-2 text-xl font-bold group-hover:scale-110 transition">
                🍛
              </div>
              <p className="font-bold text-gray-800 group-hover:text-[#8B0000] transition">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SACRED JAIN FOOD PROMISE BANNER - Dual Ribbon Crimson-to-Emerald Gradient with Ornate Gold Frame */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#6B040D] via-[#8B0000] to-[#0A4D27] text-white rounded-3xl p-8 sm:p-10 shadow-2xl border-2 border-amber-400/80 relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3.5 py-1 bg-amber-400 text-red-950 text-xs font-black rounded-full uppercase tracking-wider border border-amber-200 shadow-sm inline-flex items-center gap-1.5">
              <span>🖐️</span>
              <span>Sacred Ahimsa Promise • अहिंसा परमो धर्मः</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-amber-200">
              Strictly Zero Onion, Zero Garlic & Zero Root Vegetables
            </h2>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-medium">
              We understand the sanctity of your dietary vows. Our partner kitchens undergo stringent inspection and sign sworn legal affidavits to guarantee separate cookware, pure Satvik spices, and complete absence of underground roots.
            </p>

            <div className="pt-2">
              <Link
                to="/jain-promise"
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-red-950 font-extrabold text-xs rounded-xl shadow-lg border border-amber-200 transition"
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
            <h2 className="text-2xl font-extrabold font-display text-[#8B0000]">Popular Passenger Choices</h2>
            <p className="text-xs text-gray-500">Most requested fresh Jain meals on major train routes</p>
          </div>
          <Link to="/explore" className="text-xs font-extrabold text-[#8B0000] hover:underline flex items-center space-x-1">
            <span>Explore Full Menu</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredFoods.map((food) => (
            <div key={food._id} className="bg-white rounded-3xl border-2 border-sky-200 shadow-md overflow-hidden flex flex-col justify-between hover:border-sky-400 hover:shadow-xl transition">
              <div>
                <div className="h-44 relative bg-sky-50">
                  <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2.5 py-0.5 bg-gradient-to-r from-[#0A5326] to-[#0F6B38] text-amber-200 text-[10px] font-extrabold rounded-md shadow border border-amber-300/60">
                    🌿 Pure Satvik
                  </span>
                  <span className="absolute bottom-2 right-2 px-3 py-1 bg-gradient-to-r from-[#8B0000] to-[#700000] text-amber-200 font-black text-xs rounded-lg shadow-md border border-amber-400/60">
                    ₹{(food.discountPricePaise ? food.discountPricePaise / 100 : food.pricePaise / 100).toFixed(2)}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <h3 className="font-extrabold text-sm text-gray-900 leading-snug">{food.name}</h3>
                  <p className="text-[11px] text-gray-500 line-clamp-2">{food.description}</p>
                  <p className="text-[10px] text-[#8B0000] font-bold">Kitchen: {food.vendor?.kitchenName}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {food.jainTags?.slice(0, 3).map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-emerald-50 text-[#0A5C2C] text-[9px] font-bold rounded border border-emerald-300">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 border-t border-sky-100 flex items-center justify-between bg-sky-50/50">
                <span className="text-[11px] text-gray-500 font-medium">Prep: {food.prepTimeMinutes} mins</span>
                <Link
                  to={`/explore?foodId=${food._id}`}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-[#8B0000] to-[#7B0813] hover:from-[#9E0D1C] hover:to-[#8B0000] text-white rounded-xl text-xs font-extrabold shadow hover:shadow-md border border-sky-300 transition"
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

