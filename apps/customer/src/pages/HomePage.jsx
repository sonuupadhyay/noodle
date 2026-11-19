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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Trust Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-sky-200 shadow-xs text-xs font-bold text-gray-700">
                <span className="text-sm">🖐️</span>
                <span className="text-[#8B0000]">100% Ahimsa Satvik Bhojan</span>
                <span className="text-gray-300">•</span>
                <span className="text-emerald-700">Delivered Hot at Train Berth</span>
              </div>

              {/* Headline with Balanced Typography */}
              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black font-display text-gray-900 tracking-tight leading-[1.15]">
                <span className="text-[#8B0000]">Pavitra Pure Jain</span>{' '}
                <span className="text-[#0A5C2C] bg-gradient-to-r from-[#0A5C2C] via-[#0F6B38] to-[#147A3F] bg-clip-text text-transparent">
                  Satvik Bhojan
                </span>
                <span className="block text-gray-900 text-xl sm:text-3xl lg:text-4xl font-extrabold mt-2.5 tracking-tight font-sans">
                  Delivered Right at Your Train Seat
                </span>
              </h1>

              <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-xl mx-auto lg:mx-0 font-medium">
                Ab train ke safar mein shuddh bhojan ki chinta nahi. Apne route ke kisi bhi railway station par mangwayein 100% Ahimsa parampara se bana fresh, hygienic aur shuddh Jain ghar ka bhojan directly to your coach & seat.
              </p>

              {/* The 4 Core Pillars with Real Photos (Zero Onion, Zero Garlic, No Root Veg, Seat Delivery) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                {/* Zero Onion */}
                <div className="p-3 bg-gradient-to-b from-white via-red-50/25 to-white rounded-2xl border-2 border-red-200/90 shadow-xs hover:shadow-lg hover:border-[#8B0000] hover:-translate-y-1 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-2xl overflow-hidden shadow-xs border-2 border-red-500/80 bg-red-50">
                    <img 
                      src="/images/zero-onion.jpg" 
                      alt="Zero Onion" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-red-950/75 via-red-950/20 to-transparent flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-black tracking-wider text-white bg-red-600 px-1.5 py-0.2 rounded-full shadow-2xs">
                        NO ONION
                      </span>
                    </div>
                  </div>
                  <span className="font-black text-[#8B0000] block text-xs tracking-tight">Zero Onion</span>
                  <span className="text-[10px] text-gray-500 font-medium">Ahimsa Certified</span>
                </div>

                {/* Zero Garlic */}
                <div className="p-3 bg-gradient-to-b from-white via-emerald-50/25 to-white rounded-2xl border-2 border-emerald-200/90 shadow-xs hover:shadow-lg hover:border-[#0A5C2C] hover:-translate-y-1 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-2xl overflow-hidden shadow-xs border-2 border-emerald-500/80 bg-emerald-50">
                    <img 
                      src="/images/zero-garlic.jpg" 
                      alt="Zero Garlic" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-emerald-950/20 to-transparent flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-black tracking-wider text-white bg-emerald-700 px-1.5 py-0.2 rounded-full shadow-2xs">
                        NO GARLIC
                      </span>
                    </div>
                  </div>
                  <span className="font-black text-[#0A5C2C] block text-xs tracking-tight">Zero Garlic</span>
                  <span className="text-[10px] text-gray-500 font-semibold">Pure Satvik Vow</span>
                </div>

                {/* No Root Veg */}
                <div className="p-3 bg-gradient-to-b from-white via-amber-50/25 to-white rounded-2xl border-2 border-amber-200/90 shadow-xs hover:shadow-lg hover:border-amber-500 hover:-translate-y-1 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-2xl overflow-hidden shadow-xs border-2 border-amber-500/80 bg-amber-50">
                    <img 
                      src="/images/no-root-veg.jpg" 
                      alt="No Root Vegetables" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-amber-950/75 via-amber-950/20 to-transparent flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-black tracking-wider text-white bg-amber-600 px-1.5 py-0.2 rounded-full shadow-2xs">
                        ZERO ROOTS
                      </span>
                    </div>
                  </div>
                  <span className="font-black text-amber-900 block text-xs tracking-tight">No Root Veg</span>
                  <span className="text-[10px] text-gray-500 font-medium">Zero Potato/Carrot</span>
                </div>

                {/* Seat Delivery */}
                <div className="p-3 bg-gradient-to-b from-white via-sky-50/25 to-white rounded-2xl border-2 border-sky-200/90 shadow-xs hover:shadow-lg hover:border-sky-600 hover:-translate-y-1 transition-all duration-200 text-center group">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-2xl overflow-hidden shadow-xs border-2 border-blue-500/80 bg-blue-50">
                    <img 
                      src="/images/train-delivery.jpg" 
                      alt="Seat Delivery at Train" 
                      className="w-full h-full object-cover group-hover:scale-110 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-blue-950/75 via-blue-950/20 to-transparent flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-black tracking-wider text-white bg-blue-600 px-1.5 py-0.2 rounded-full shadow-2xs">
                        TRAIN SEAT
                      </span>
                    </div>
                  </div>
                  <span className="font-black text-sky-950 block text-xs tracking-tight">Seat Delivery</span>
                  <span className="text-[10px] text-gray-500 font-medium">At Train Coach</span>
                </div>
              </div>
            </div>

            {/* Right Hero Image Card - Framed in Subtle Warm Gold & Sky Accent */}
            <div className="lg:col-span-5 relative">
              <div className="relative p-1.5 rounded-3xl bg-gradient-to-br from-amber-300 via-sky-200 to-amber-400 shadow-xl shadow-sky-900/10">
                <div className="rounded-2xl overflow-hidden relative bg-sky-50 shadow-inner">
                  <img
                    src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80"
                    alt="Pure Jain Thali with Paneer, Rotis and Satvik Dal"
                    className="w-full h-80 sm:h-96 object-cover transform hover:scale-105 transition duration-500"
                  />
                  {/* Top Floating Badges */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 p-1 bg-black/60 backdrop-blur-md rounded-xl border border-white/20 shadow-md">
                      <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#7B0813] to-[#9E0D1C] text-white font-display font-extrabold text-xs border border-amber-300">
                        Pavitra
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#0A5326] to-[#0F6B38] text-amber-200 font-display font-extrabold text-xs border border-amber-300">
                        Special Thali
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#0A5C2C] font-extrabold text-[11px] shadow-md border border-emerald-300 flex items-center gap-1">
                      <span>🌿</span>
                      <span>Fresh On Order</span>
                    </span>
                  </div>

                  {/* Bottom Content Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent flex flex-col justify-end p-6 text-white">
                    <div className="flex items-center space-x-1.5 text-amber-300 text-[11px] font-bold mb-1">
                      <span>🚆</span>
                      <span>Vande Bharat & Express Platform Delivery</span>
                      <span className="text-white/40">•</span>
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
          <div className="mt-12 bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-xl shadow-sky-900/10 border-2 border-amber-300/60 relative">
            <div className="flex flex-col sm:flex-row items-center justify-between border-b border-sky-100 pb-5 mb-6 gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 via-amber-300 to-amber-500 text-red-950 flex items-center justify-center font-bold text-xl border-2 border-amber-300 shadow-md">
                  🚆
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#8B0000] font-display">
                    Find Pure Jain Food on Your Train Route
                  </h2>
                  <p className="text-xs text-gray-500">
                    Enter your PNR or Train number to discover verified kitchens at upcoming stations
                  </p>
                </div>
              </div>

              {/* Mode Toggle */}
              <div className="flex bg-sky-50 p-1 rounded-2xl border border-sky-200 text-xs font-extrabold shadow-inner">
                <button
                  type="button"
                  onClick={() => setSearchMode('pnr')}
                  className={`px-4 py-2 rounded-xl transition ${
                    searchMode === 'pnr'
                      ? 'bg-gradient-to-r from-[#8B0000] via-[#9E0D1C] to-[#7B0813] text-white shadow-md border border-amber-400/60'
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
                      ? 'bg-gradient-to-r from-[#0A5C2C] via-[#0F6B38] to-[#063819] text-amber-200 shadow-md border border-amber-400/60'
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
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">10-Digit Indian Railways PNR</label>
                  <div className="relative">
                    <Train size={18} className="absolute left-3.5 top-3.5 text-sky-600" />
                    <input
                      type="text"
                      maxLength={10}
                      required
                      value={pnr}
                      onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 2415896321"
                      className="w-full pl-11 pr-4 py-3 text-sm font-mono font-bold tracking-wider bg-sky-50/40 border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B0000] focus:ring-2 focus:ring-[#8B0000]/20 transition"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Train Number or Name</label>
                    <div className="relative">
                      <Train size={18} className="absolute left-3.5 top-3.5 text-sky-600" />
                      <input
                        type="text"
                        required
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        placeholder="e.g. 12952 (Rajdhani Express)"
                        className="w-full pl-11 pr-4 py-3 text-sm font-bold bg-sky-50/40 border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B0000] focus:ring-2 focus:ring-[#8B0000]/20 transition"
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
                      className="w-full px-3 py-3 text-sm font-semibold bg-sky-50/40 border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B0000] focus:ring-2 focus:ring-[#8B0000]/20 transition"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-4 flex items-end">
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="w-full py-3 px-6 bg-gradient-to-r from-[#8B0000] via-[#9E0D1C] to-[#7B0813] hover:from-[#9E0D1C] hover:to-[#8B0000] text-white font-extrabold text-sm rounded-xl shadow-md hover:shadow-xl transition flex items-center justify-center space-x-2 disabled:opacity-50 hover:scale-[1.01] border border-amber-400/80"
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
                  className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 rounded-lg text-[11px] font-bold transition flex items-center space-x-1"
                >
                  <span>🚆 {t.num}</span>
                  <span className="text-gray-400 font-normal">({t.name})</span>
                </button>
              ))}
            </div>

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

      {/* 3. HOW IT WORKS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <span className="px-3.5 py-1 bg-sky-100 text-sky-950 border border-sky-300 rounded-full text-xs font-extrabold uppercase tracking-widest inline-block shadow-2xs">
            Simple & Seamless 6-Step Delivery
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#8B0000]">
            How Train Delivery Works
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 font-medium">
            Enjoy fresh, warm, pure Jain Satvik food delivered right at your seat without leaving the train
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { step: '01', title: 'Enter PNR / Train', desc: 'Provide your 10-digit PNR or select train number & date.', icon: '🎫', color: 'red' },
            { step: '02', title: 'Select Station', desc: 'Choose an upcoming railway station along your journey route.', icon: '📍', color: 'emerald' },
            { step: '03', title: 'Pick Pure Food', desc: 'Choose from certified Jain kitchens (Zero Onion, Garlic, Roots).', icon: '🍛', color: 'amber' },
            { step: '04', title: 'Pay Securely', desc: 'Instant confirmation via UPI, Cards or Netbanking with live receipt.', icon: '💳', color: 'blue' },
            { step: '05', title: 'Cooked Fresh', desc: 'Prepared in pure Satvik cookware strictly timed with train ETA.', icon: '🍳', color: 'emerald' },
            { step: '06', title: 'Delivered at Seat', desc: 'Sealed & tamper-evident meal handed directly to your berth.', icon: '🚆', color: 'red' }
          ].map((s) => {
            const colorMap = {
              red: {
                border: 'border-red-200 hover:border-[#8B0000]',
                bg: 'bg-gradient-to-b from-white via-red-50/20 to-white',
                badge: 'text-[#8B0000] bg-red-100/90 font-bold',
                iconBg: 'bg-red-50 border-red-200 text-[#8B0000]'
              },
              emerald: {
                border: 'border-emerald-200 hover:border-[#0A5C2C]',
                bg: 'bg-gradient-to-b from-white via-emerald-50/20 to-white',
                badge: 'text-[#0A5C2C] bg-emerald-100/90 font-bold',
                iconBg: 'bg-emerald-50 border-emerald-200 text-[#0A5C2C]'
              },
              amber: {
                border: 'border-amber-200 hover:border-amber-500',
                bg: 'bg-gradient-to-b from-white via-amber-50/20 to-white',
                badge: 'text-amber-800 bg-amber-100/90 font-bold',
                iconBg: 'bg-amber-50 border-amber-200 text-amber-800'
              },
              blue: {
                border: 'border-sky-200 hover:border-sky-600',
                bg: 'bg-gradient-to-b from-white via-sky-50/20 to-white',
                badge: 'text-sky-900 bg-sky-100/90 font-bold',
                iconBg: 'bg-sky-50 border-sky-200 text-sky-900'
              }
            };
            const c = colorMap[s.color];
            return (
              <div key={s.step} className={`p-5 rounded-3xl border-2 ${c.border} ${c.bg} shadow-xs hover:shadow-lg hover:-translate-y-1 relative text-center flex flex-col justify-between transition-all duration-200 group`}>
                <div>
                  <div className={`w-12 h-12 rounded-2xl ${c.iconBg} border font-black text-lg shadow-2xs flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition duration-200`}>
                    <span>{s.icon}</span>
                  </div>
                  <div className={`text-[10px] ${c.badge} px-2.5 py-0.5 rounded-full inline-block tracking-widest uppercase mb-1.5`}>
                    Step {s.step}
                  </div>
                  <h3 className="font-extrabold text-sm text-gray-900 mb-1.5">{s.title}</h3>
                  <p className="text-[11px] text-gray-500 leading-relaxed font-normal">{s.desc}</p>
                </div>
              </div>
            );
          })}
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
          {featuredFoods.map((food) => {
            const hasDiscount = food.discountPricePaise && food.discountPricePaise < food.pricePaise;
            const savingsPaise = hasDiscount ? food.pricePaise - food.discountPricePaise : 0;
            const discountPercent = hasDiscount ? Math.round((savingsPaise / food.pricePaise) * 100) : 0;

            return (
            <div key={food._id} className="bg-white rounded-3xl border-2 border-sky-200 shadow-md overflow-hidden flex flex-col justify-between hover:border-sky-400 hover:shadow-xl transition">
              <div>
                <div className="h-44 relative bg-sky-50">
                  <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2.5 py-0.5 bg-gradient-to-r from-[#0A5326] to-[#0F6B38] text-amber-200 text-[10px] font-extrabold rounded-md shadow border border-amber-300/60">
                    🌿 Pure Satvik
                  </span>
                  {hasDiscount && (
                    <span className="absolute top-2 right-2 px-2.5 py-0.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white text-[10px] font-black rounded-md shadow-md border border-emerald-300">
                      {discountPercent}% OFF
                    </span>
                  )}
                  <div className="absolute bottom-2 right-2 px-3 py-1 bg-gradient-to-r from-[#8B0000] to-[#700000] text-amber-200 font-black text-xs rounded-lg shadow-md border border-amber-400/60 flex items-baseline space-x-1.5">
                    <span>₹{((hasDiscount ? food.discountPricePaise : food.pricePaise) / 100).toFixed(2)}</span>
                    {hasDiscount && (
                      <span className="text-[10px] text-amber-100/70 line-through font-normal">
                        ₹{(food.pricePaise / 100).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <h3 className="font-extrabold text-sm text-gray-900 leading-snug">{food.name}</h3>
                  <p className="text-[11px] text-gray-500 line-clamp-2">{food.description}</p>
                  <p className="text-[10px] text-[#8B0000] font-bold">Kitchen: {food.vendor?.kitchenName}</p>

                  {hasDiscount && (
                    <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <span>Save ₹{(savingsPaise / 100).toFixed(2)} ({discountPercent}% OFF)</span>
                    </div>
                  )}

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
          );
        })}
        </div>
      </section>
    </div>
  );
}

