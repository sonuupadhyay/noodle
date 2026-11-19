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
    <div className="space-y-14 pb-16 bg-[#F8FAFC]">
      {/* 1. HERO SECTION - Vibrant Sky Blue Gradient with Scenic Travel Background Image */}
      <section 
        className="relative pt-10 pb-20 border-b border-sky-300/50 overflow-hidden"
        style={{
          background: `linear-gradient(135deg, rgba(2, 132, 199, 0.88) 0%, rgba(14, 165, 233, 0.80) 32%, rgba(56, 189, 248, 0.74) 65%, rgba(125, 211, 252, 0.84) 100%), url('https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=1800&auto=format&fit=crop&q=80') center/cover no-repeat`
        }}
      >
        {/* Soft Ambient Sky Blue Radial Glow Accents */}
        <div className="absolute -top-32 -left-20 w-[450px] h-[450px] bg-sky-400/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 -right-20 w-[450px] h-[450px] bg-blue-400/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[500px] h-32 bg-gradient-to-t from-sky-200/30 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Trust Pill */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-white/80 text-xs font-bold text-gray-800 shadow-md">
                <span className="text-sm">🖐️</span>
                <span className="text-[#0284C7] font-black">100% Ahimsa Satvik Bhojan</span>
                <span className="text-gray-300">•</span>
                <span className="text-[#15803D] font-black">Delivered Hot at Train Berth</span>
              </div>

              {/* Headline with High Contrast on Gradient Sky Blue */}
              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black font-display tracking-tight leading-[1.15]">
                <span className="text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">Pavitra Pure Jain</span>{' '}
                <span className="text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">Satvik Bhojan</span>
                <span className="block text-white text-xl sm:text-3xl lg:text-4xl font-extrabold mt-2 tracking-tight font-sans drop-shadow-[0_2px_4px_rgba(0,0,0,0.30)]">
                  Delivered Right at Your Train Seat
                </span>
              </h1>

              <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-xl mx-auto lg:mx-0 font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.30)]">
                Ab train ke safar mein shuddh bhojan ki chinta nahi. Apne route ke kisi bhi railway station par mangwayein 100% Ahimsa parampara se bana fresh, hygienic aur shuddh Jain ghar ka bhojan directly to your coach & seat.
              </p>

              {/* The 4 Core Pillars with Real Photos (Zero Onion, Zero Garlic, No Root Veg, Seat Delivery) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                {/* Zero Onion */}
                <div className="p-3 bg-white rounded-2xl border border-white shadow-md hover:shadow-xl hover:scale-105 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-gray-200 bg-sky-50">
                    <img 
                      src="/images/zero-onion.jpg" 
                      alt="Zero Onion" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-extrabold tracking-wider text-white bg-[#0284C7] px-1.5 py-0.2 rounded">
                        NO ONION
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-[#0284C7] block text-xs">Zero Onion</span>
                  <span className="text-[10px] text-gray-500 font-medium">Ahimsa Certified</span>
                </div>

                {/* Zero Garlic */}
                <div className="p-3 bg-white rounded-2xl border border-white shadow-md hover:shadow-xl hover:scale-105 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-gray-200 bg-emerald-50">
                    <img 
                      src="/images/zero-garlic.jpg" 
                      alt="Zero Garlic" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-extrabold tracking-wider text-white bg-[#15803D] px-1.5 py-0.2 rounded">
                        NO GARLIC
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-[#15803D] block text-xs">Zero Garlic</span>
                  <span className="text-[10px] text-gray-500 font-medium">Pure Satvik Vow</span>
                </div>

                {/* No Root Veg */}
                <div className="p-3 bg-white rounded-2xl border border-white shadow-md hover:shadow-xl hover:scale-105 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-gray-200 bg-amber-50">
                    <img 
                      src="/images/no-root-veg.jpg" 
                      alt="No Root Vegetables" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-extrabold tracking-wider text-white bg-amber-600 px-1.5 py-0.2 rounded">
                        ZERO ROOTS
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-amber-900 block text-xs">No Root Veg</span>
                  <span className="text-[10px] text-gray-500 font-medium">Zero Potato/Carrot</span>
                </div>

                {/* Seat Delivery */}
                <div className="p-3 bg-white rounded-2xl border border-white shadow-md hover:shadow-xl hover:scale-105 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-gray-200 bg-blue-50">
                    <img 
                      src="/images/train-delivery.jpg" 
                      alt="Seat Delivery at Train" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-extrabold tracking-wider text-white bg-blue-600 px-1.5 py-0.2 rounded">
                        TRAIN SEAT
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-blue-900 block text-xs">Seat Delivery</span>
                  <span className="text-[10px] text-gray-500 font-medium">At Train Coach</span>
                </div>
              </div>
            </div>

            {/* Right Hero Image Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border-2 border-white/90 overflow-hidden shadow-2xl bg-white ring-4 ring-white/30">
                <div className="relative h-80 sm:h-96">
                  <img
                    src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80"
                    alt="Pure Jain Thali with Paneer, Rotis and Satvik Dal"
                    className="w-full h-full object-cover"
                  />
                  {/* Top Badges */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5 p-1 bg-white/95 rounded-xl border border-gray-200 shadow-sm">
                      <span className="px-2.5 py-1 rounded-lg bg-[#0284C7] text-white font-extrabold text-xs">
                        Pavitra
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#15803D] text-white font-extrabold text-xs">
                        Special Thali
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white text-[#15803D] font-extrabold text-[11px] shadow-sm border border-emerald-200 flex items-center gap-1">
                      <span>🌿</span>
                      <span>Fresh On Order</span>
                    </span>
                  </div>

                  {/* Bottom Content Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                    <div className="flex items-center space-x-1.5 text-amber-300 text-[11px] font-bold mb-1">
                      <span>🚆</span>
                      <span>Vande Bharat & Express Platform Delivery</span>
                      <span className="text-white/50">•</span>
                      <span className="text-emerald-300 font-extrabold">⭐ 4.9 Rating</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold font-display text-white">
                      Royal Jain Special Thali Box
                    </h3>
                    <p className="text-xs text-white/90 mt-1 leading-relaxed">
                      Cooked fresh near upcoming station in pure Satvik spices. Delivered warm, sealed and tamper-evident directly to your train coach & berth.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. PROMINENT TRAIN JOURNEY SEARCH WIDGET */}
          <div className="mt-10 bg-white rounded-2xl p-6 sm:p-8 shadow-2xl border border-white/90 relative">
            <div className="flex flex-col sm:flex-row items-center justify-between border-b border-gray-100 pb-5 mb-6 gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center font-bold text-xl border border-sky-200">
                  🚆
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 font-display">
                    Find Pure Jain Food on Your Train Route
                  </h2>
                  <p className="text-xs text-gray-500">
                    Enter your PNR or Train number to discover verified kitchens at upcoming stations
                  </p>
                </div>
              </div>

              {/* Mode Toggle */}
              <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSearchMode('pnr')}
                  className={`px-4 py-2 rounded-lg transition ${
                    searchMode === 'pnr'
                      ? 'bg-[#0284C7] text-white shadow-xs font-black'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Search by 10-Digit PNR
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('train')}
                  className={`px-4 py-2 rounded-lg transition ${
                    searchMode === 'train'
                      ? 'bg-[#15803D] text-white shadow-xs font-black'
                      : 'text-gray-600 hover:text-gray-900'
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
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">10-Digit Indian Railways PNR</label>
                  <div className="relative">
                    <Train size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
                    <input
                      type="text"
                      maxLength={10}
                      required
                      value={pnr}
                      onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 2415896321"
                      className="w-full pl-11 pr-4 py-3 text-sm font-mono font-bold tracking-wider bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-[#0284C7] focus:bg-white text-gray-900 transition"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Train Number or Name</label>
                    <div className="relative">
                      <Train size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
                      <input
                        type="text"
                        required
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        placeholder="e.g. 12952 (Rajdhani Express)"
                        className="w-full pl-11 pr-4 py-3 text-sm font-bold bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-[#0284C7] focus:bg-white text-gray-900 transition"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Journey Date</label>
                    <input
                      type="date"
                      required
                      value={journeyDate}
                      onChange={(e) => setJourneyDate(e.target.value)}
                      className="w-full px-3 py-3 text-sm font-semibold bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-[#0284C7] focus:bg-white text-gray-900 transition"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-4 flex items-end">
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="w-full py-3 px-6 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-sm rounded-xl shadow-xs hover:shadow-md transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Search size={16} />
                  <span>{searchLoading ? 'Locating Route...' : 'Find Food on My Route'}</span>
                </button>
              </div>
            </form>

            {/* Popular Route Shortcuts */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span className="font-bold text-gray-700">Popular Trains:</span>
              {[
                { num: '12952', name: 'Mumbai Rajdhani' },
                { num: '22436', name: 'Vande Bharat' },
                { num: '12002', name: 'Shatabdi Exp' },
                { num: '12954', name: 'August Kranti' }
              ].map((t) => (
                <button
                  key={t.num}
                  type="button"
                  onClick={() => {
                    setSearchMode('train');
                    setTrainNumber(t.num);
                  }}
                  className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1"
                >
                  <span>🚆 {t.num}</span>
                  <span className="text-gray-400 font-normal">({t.name})</span>
                </button>
              ))}
            </div>

            {/* ROUTE TIMELINE PREVIEW (When Searched) */}
            {journeyData && (
              <div className="mt-8 pt-6 border-t border-gray-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <div>
                    <span className="text-[10px] font-bold text-[#0284C7] px-2.5 py-0.5 bg-sky-100 rounded uppercase">
                      Journey Verified
                    </span>
                    <h3 className="font-extrabold text-base text-gray-900 mt-1">
                      {journeyData.trainNumber} - {journeyData.trainName}
                    </h3>
                    <p className="text-xs text-gray-600">
                       Route: {journeyData.boardingStation} → {journeyData.destinationStation} • Coach: {journeyData.coach || 'B2'}, Berth: {journeyData.seat || '24'}
                    </p>
                  </div>
                  <div className="text-xs text-[#15803D] font-bold mt-2 sm:mt-0">
                    Select an upcoming station to see kitchen menus:
                  </div>
                </div>

                {/* Stations Timeline */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {journeyData.schedule?.map((stn, index) => (
                    <button
                      key={stn.stationCode}
                      onClick={() => handleSelectStation(stn.stationCode)}
                      className="p-3 rounded-xl border border-gray-200 bg-white hover:border-[#0284C7] hover:shadow-xs text-left transition group"
                    >
                      <div className="flex justify-between items-center text-[10px] text-gray-400">
                        <span>Stop #{index + 1}</span>
                        <span className="font-bold text-[#0284C7]">{stn.scheduledArrival}</span>
                      </div>
                      <p className="font-bold text-sm text-gray-900 mt-1 group-hover:text-[#0284C7] transition">
                        {stn.stationCode}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{stn.stationName}</p>
                      <span className="mt-2 block text-[10px] font-bold text-white bg-[#15803D] px-1.5 py-0.5 rounded text-center">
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

      {/* 3. HOW IT WORKS SECTION - Clean Light Theme Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <span className="px-3.5 py-1 bg-sky-50 text-[#0284C7] border border-sky-200 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
            Simple & Seamless 6-Step Delivery
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-display text-gray-900">
            How Train Delivery Works
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 font-normal">
            Enjoy fresh, warm, pure Jain Satvik food delivered right at your seat without leaving the train
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { step: '01', title: 'Enter PNR / Train', desc: 'Provide your 10-digit PNR or select train number & date.', image: '/images/steps/step-pnr.jpg' },
            { step: '02', title: 'Select Station', desc: 'Choose an upcoming railway station along your journey route.', image: '/images/steps/step-station.jpg' },
            { step: '03', title: 'Pick Pure Food', desc: 'Choose from certified Jain kitchens (Zero Onion, Garlic, Roots).', image: '/images/steps/step-food.jpg' },
            { step: '04', title: 'Pay Securely', desc: 'Instant confirmation via UPI, Cards or Netbanking with live receipt.', image: '/images/steps/step-payment.jpg' },
            { step: '05', title: 'Cooked Fresh', desc: 'Prepared in pure Satvik cookware strictly timed with train ETA.', image: '/images/steps/step-cooking.jpg' },
            { step: '06', title: 'Delivered at Seat', desc: 'Sealed & tamper-evident meal handed directly to your berth.', image: '/images/steps/step-delivery.jpg' }
          ].map((s) => (
            <div key={s.step} className="p-3.5 rounded-2xl border border-gray-200 bg-white shadow-xs hover:shadow-md hover:border-[#0284C7] relative text-center flex flex-col justify-between transition-all duration-200 group">
              <div>
                <div className="relative w-full h-28 rounded-xl overflow-hidden mb-3 border border-gray-100 bg-gray-50 shadow-2xs">
                  <img
                    src={s.image}
                    alt={s.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2 left-2">
                    <span className="text-[10px] font-black text-white bg-[#0284C7] px-2 py-0.5 rounded shadow-xs">
                      STEP {s.step}
                    </span>
                  </div>
                </div>
                <h3 className="font-bold text-sm text-gray-900 mb-1">{s.title}</h3>
                <p className="text-[11px] text-gray-500 leading-relaxed font-normal">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FOOD CATEGORIES GRID - Swiggy Style Round Icons */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-gray-900">Pure Jain Food Categories</h2>
            <p className="text-xs text-gray-500">Every category strictly adheres to Jain Ahimsa principles</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[#0284C7] hover:underline flex items-center space-x-1">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-center text-xs">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="p-3 bg-white rounded-2xl border border-gray-200 shadow-xs hover:border-[#0284C7] hover:shadow-sm transition group"
            >
              <div className="w-14 h-14 rounded-full bg-gray-50 border border-gray-200 flex items-center justify-center mx-auto mb-2 text-2xl group-hover:scale-105 transition">
                🍛
              </div>
              <p className="font-bold text-gray-800 group-hover:text-[#0284C7] transition">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SACRED JAIN FOOD PROMISE BANNER - Gradient Sky Blue */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-[#0C4A6E] via-[#0284C7] to-[#0EA5E9] text-white rounded-2xl p-8 sm:p-10 shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3.5 py-1 bg-white text-[#0284C7] text-xs font-black rounded-full uppercase tracking-wider shadow-xs inline-flex items-center gap-1.5">
              <span>🖐️</span>
              <span>Sacred Ahimsa Promise • अहिंसा परमो धर्मः</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black font-display text-white">
              Strictly Zero Onion, Zero Garlic & Zero Root Vegetables
            </h2>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-normal">
              We understand the sanctity of your dietary vows. Our partner kitchens undergo stringent inspection and sign sworn legal affidavits to guarantee separate cookware, pure Satvik spices, and complete absence of underground roots.
            </p>

            <div className="pt-2">
              <Link
                to="/jain-promise"
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-white hover:bg-gray-100 text-[#0284C7] font-bold text-xs rounded-xl shadow-xs transition"
              >
                <span>Read Full Satvik Declaration</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FEATURED PURE JAIN FOOD ITEMS - Zomato / Swiggy Style Food Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-gray-900">Popular Passenger Choices</h2>
            <p className="text-xs text-gray-500">Most requested fresh Jain meals on major train routes</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[#0284C7] hover:underline flex items-center space-x-1">
            <span>Explore Full Menu</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredFoods.map((food) => {
            const hasDiscount = food.discountPricePaise && food.discountPricePaise < food.pricePaise;
            const savingsPaise = hasDiscount ? food.pricePaise - food.discountPricePaise : 0;
            const discountPercent = hasDiscount ? Math.round((savingsPaise / food.pricePaise) * 100) : 0;

            return (
              <div key={food._id} className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden flex flex-col justify-between hover:border-gray-300 hover:shadow-md transition">
                <div>
                  <div className="h-48 relative bg-gray-100 overflow-hidden">
                    <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#15803D] text-white text-[10px] font-bold rounded shadow-xs">
                      🌿 Pure Satvik
                    </span>
                    {hasDiscount && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-[#0284C7] text-white text-[10px] font-black rounded shadow-xs">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-bold text-sm text-gray-900 leading-snug">{food.name}</h3>
                      <div className="flex items-baseline space-x-1.5 shrink-0 ml-2">
                        <span className="text-base font-black text-gray-900">
                          ₹{((hasDiscount ? food.discountPricePaise : food.pricePaise) / 100).toFixed(2)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-gray-400 line-through">
                            ₹{(food.pricePaise / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 line-clamp-2">{food.description}</p>
                    <p className="text-[10px] text-gray-600 font-medium">Kitchen: <span className="font-bold text-gray-800">{food.vendor?.kitchenName}</span></p>

                    {hasDiscount && (
                      <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-[#15803D] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <span>Save ₹{(savingsPaise / 100).toFixed(2)} ({discountPercent}% OFF)</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1 pt-1">
                      {food.jainTags?.slice(0, 3).map((tag) => (
                        <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-700 text-[9px] font-semibold rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-2 border-t border-gray-100 flex items-center justify-between bg-gray-50/60">
                  <span className="text-[11px] text-gray-500 font-medium">⏱️ {food.prepTimeMinutes} mins prep</span>
                  <Link
                    to={`/explore?foodId=${food._id}`}
                    className="px-4 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl text-xs font-bold shadow-xs hover:shadow-sm transition"
                  >
                    Order Now
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

