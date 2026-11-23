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
    <div className="space-y-16 pb-20 bg-slate-50/70">
      {/* 1. HERO SECTION - QUREO Signature Deep Midnight to Electric Blue Gradient */}
      <section className="relative pt-12 pb-24 border-b border-slate-200/60 overflow-hidden bg-[linear-gradient(165deg,#081426_0%,#1e45b2_62%,#0fb5af_170%)] text-white">
        {/* Soft Ambient Radial Accents */}
        <div className="absolute -top-32 -left-20 w-[550px] h-[550px] bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/4 -right-20 w-[500px] h-[500px] bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-[600px] h-36 bg-gradient-to-t from-[#081426]/50 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Trust Pill */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold uppercase tracking-[0.18em] text-cyan-200 shadow-md">
                <span className="text-sm">🖐️</span>
                <span className="font-extrabold text-white">100% Ahimsa Satvik Bhojan</span>
                <span className="text-white/40">•</span>
                <span className="text-cyan-300 font-extrabold">Hot at Train Berth</span>
              </div>

              {/* Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-black font-display tracking-tight leading-[1.12]">
                <span className="text-white">Pavitra Pure Jain</span>{' '}
                <span className="bg-gradient-to-r from-amber-300 via-amber-200 to-cyan-300 bg-clip-text text-transparent">
                  Satvik Bhojan
                </span>
                <span className="block text-white text-xl sm:text-3xl lg:text-4xl font-extrabold mt-3 tracking-tight font-sans text-slate-100">
                  Delivered Right at Your Train Seat
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl mx-auto lg:mx-0 font-medium">
                Ab train ke safar mein shuddh bhojan ki chinta nahi. Apne route ke kisi bhi railway station par mangwayein 100% Ahimsa parampara se bana fresh, hygienic aur shuddh Jain ghar ka bhojan directly to your coach & seat.
              </p>

              {/* The 4 Core Ahimsa Pillars with QUREO Frosted Glass Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                {/* Zero Onion */}
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-center hover:bg-white/15 hover:border-white/30 hover:-translate-y-1 transition-all duration-200 group shadow-sm">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-white/30 bg-slate-900/30">
                    <img 
                      src="/images/zero-onion.jpg" 
                      alt="Zero Onion" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-slate-950/40 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-mono font-bold tracking-wider text-white bg-brand-600 px-1.5 py-0.2 rounded">
                        NO ONION
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-white block text-xs">Zero Onion</span>
                  <span className="text-[10px] text-slate-300 font-medium">Ahimsa Certified</span>
                </div>

                {/* Zero Garlic */}
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-center hover:bg-white/15 hover:border-white/30 hover:-translate-y-1 transition-all duration-200 group shadow-sm">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-white/30 bg-slate-900/30">
                    <img 
                      src="/images/zero-garlic.jpg" 
                      alt="Zero Garlic" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-slate-950/40 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-mono font-bold tracking-wider text-white bg-emerald-600 px-1.5 py-0.2 rounded">
                        NO GARLIC
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-emerald-300 block text-xs">Zero Garlic</span>
                  <span className="text-[10px] text-slate-300 font-medium">Pure Satvik Vow</span>
                </div>

                {/* No Root Veg */}
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-center hover:bg-white/15 hover:border-white/30 hover:-translate-y-1 transition-all duration-200 group shadow-sm">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-white/30 bg-slate-900/30">
                    <img 
                      src="/images/no-root-veg.jpg" 
                      alt="No Root Vegetables" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-slate-950/40 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-mono font-bold tracking-wider text-white bg-amber-600 px-1.5 py-0.2 rounded">
                        ZERO ROOTS
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-amber-300 block text-xs">No Root Veg</span>
                  <span className="text-[10px] text-slate-300 font-medium">Zero Potato/Carrot</span>
                </div>

                {/* Seat Delivery */}
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-center hover:bg-white/15 hover:border-white/30 hover:-translate-y-1 transition-all duration-200 group shadow-sm">
                  <div className="relative w-14 h-14 mx-auto mb-2 rounded-xl overflow-hidden border border-white/30 bg-slate-900/30">
                    <img 
                      src="/images/train-delivery.jpg" 
                      alt="Seat Delivery at Train" 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                    <div className="absolute inset-0 bg-slate-950/40 flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-mono font-bold tracking-wider text-white bg-cyan-600 px-1.5 py-0.2 rounded">
                        TRAIN SEAT
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-cyan-300 block text-xs">Seat Delivery</span>
                  <span className="text-[10px] text-slate-300 font-medium">At Train Coach</span>
                </div>
              </div>
            </div>

            {/* Right Hero Image Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/20 overflow-hidden shadow-[0_30px_70px_-20px_rgba(0,0,0,0.5)] bg-slate-900/50 backdrop-blur-xl ring-1 ring-white/10">
                <div className="relative h-80 sm:h-96">
                  <img
                    src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80"
                    alt="Pure Jain Thali with Paneer, Rotis and Satvik Dal"
                    className="w-full h-full object-cover"
                  />
                  {/* Top Badges */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5 p-1 bg-white/95 backdrop-blur-md rounded-full border border-white/80 shadow-xs">
                      <span className="px-3 py-1 rounded-full bg-brand-600 text-white font-extrabold text-xs">
                        Pavitra
                      </span>
                      <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-extrabold text-xs">
                        Special Thali
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-emerald-700 font-extrabold text-[11px] shadow-xs border border-emerald-200 flex items-center gap-1">
                      <span>🌿</span>
                      <span>Fresh On Order</span>
                    </span>
                  </div>

                  {/* Bottom Content Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex flex-col justify-end p-6 text-white">
                    <div className="flex items-center space-x-1.5 text-amber-300 text-[11px] font-bold mb-1">
                      <span>🚆</span>
                      <span>Vande Bharat & Express Platform Delivery</span>
                      <span className="text-white/40">•</span>
                      <span className="text-emerald-300 font-extrabold">⭐ 4.9 Rating</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold font-display text-white">
                      Royal Jain Special Thali Box
                    </h3>
                    <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                      Cooked fresh near upcoming station in pure Satvik spices. Delivered warm, sealed and tamper-evident directly to your train coach & berth.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. PROMINENT TRAIN JOURNEY SEARCH WIDGET (QUREO High-Elevation Floating Card) */}
          <div className="mt-12 bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-[0_40px_80px_-30px_rgba(8,20,38,0.45)] border border-white/80 ring-1 ring-slate-900/5 text-slate-900 relative">
            <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-100 pb-5 mb-6 gap-3">
              <div className="flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xl border border-brand-200/60 shadow-2xs">
                  🚆
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 font-display tracking-tight">
                    Find Pure Jain Food on Your Train Route
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Enter your PNR or Train number to discover verified kitchens at upcoming stations
                  </p>
                </div>
              </div>

              {/* Mode Toggle - Qureo Pill Switcher */}
              <div className="flex bg-slate-100 p-1 rounded-full border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSearchMode('pnr')}
                  className={`px-4 py-2 rounded-full transition duration-150 ${
                    searchMode === 'pnr'
                      ? 'bg-brand-600 text-white shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Search by 10-Digit PNR
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('train')}
                  className={`px-4 py-2 rounded-full transition duration-150 ${
                    searchMode === 'train'
                      ? 'bg-brand-600 text-white shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Search by Train Number
                </button>
              </div>
            </div>

            {searchError && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200 flex items-center space-x-2">
                <AlertCircle size={16} />
                <span>{searchError}</span>
              </div>
            )}

            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {searchMode === 'pnr' ? (
                <div className="md:col-span-8">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">10-Digit Indian Railways PNR</label>
                  <div className="relative">
                    <Train size={18} className="absolute left-4 top-4 text-slate-400" />
                    <input
                      type="text"
                      maxLength={10}
                      required
                      value={pnr}
                      onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 2415896321"
                      className="w-full pl-11 pr-4 py-3.5 text-sm font-mono font-bold tracking-wider bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10 text-slate-900 transition"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Train Number or Name</label>
                    <div className="relative">
                      <Train size={18} className="absolute left-4 top-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        placeholder="e.g. 12952 (Rajdhani Express)"
                        className="w-full pl-11 pr-4 py-3.5 text-sm font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10 text-slate-900 transition"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Journey Date</label>
                    <input
                      type="date"
                      required
                      value={journeyDate}
                      onChange={(e) => setJourneyDate(e.target.value)}
                      className="w-full px-4 py-3.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10 text-slate-900 transition"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-4 flex items-end">
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="w-full py-3.5 px-6 bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm rounded-2xl shadow-[0_10px_25px_-5px_rgba(34,94,223,0.4)] hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Search size={16} />
                  <span>{searchLoading ? 'Locating Route...' : 'Find Food on My Route'}</span>
                </button>
              </div>
            </form>

            {/* Popular Route Shortcuts */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-bold text-slate-700">Popular Trains:</span>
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
                  className="px-3 py-1 bg-slate-50 hover:bg-brand-50 hover:text-brand-700 text-slate-700 border border-slate-200 rounded-full text-[11px] font-semibold transition flex items-center space-x-1"
                >
                  <span className="font-mono font-bold">🚆 {t.num}</span>
                  <span className="text-slate-400 font-normal">({t.name})</span>
                </button>
              ))}
            </div>

            {/* ROUTE TIMELINE PREVIEW (When Searched) */}
            {journeyData && (
              <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-brand-700 px-2.5 py-0.5 bg-brand-100 rounded-full uppercase">
                      Journey Verified
                    </span>
                    <h3 className="font-extrabold text-base text-slate-900 mt-1">
                      {journeyData.trainNumber} - {journeyData.trainName}
                    </h3>
                    <p className="text-xs text-slate-600 font-medium">
                       Route: {journeyData.boardingStation} → {journeyData.destinationStation} • Coach: {journeyData.coach || 'B2'}, Berth: {journeyData.seat || '24'}
                    </p>
                  </div>
                  <div className="text-xs text-emerald-700 font-bold mt-2 sm:mt-0">
                    Select an upcoming station to see kitchen menus:
                  </div>
                </div>

                {/* Stations Timeline */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {journeyData.schedule?.map((stn, index) => (
                    <button
                      key={stn.stationCode}
                      onClick={() => handleSelectStation(stn.stationCode)}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-brand-500 hover:shadow-card text-left transition duration-150 group"
                    >
                      <div className="flex justify-between items-center text-[10px] text-slate-400">
                        <span>Stop #{index + 1}</span>
                        <span className="font-mono font-bold text-brand-600">{stn.scheduledArrival}</span>
                      </div>
                      <p className="font-mono font-bold text-sm text-slate-900 mt-1 group-hover:text-brand-600 transition">
                        {stn.stationCode}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{stn.stationName}</p>
                      <span className="mt-2.5 block text-[10px] font-bold text-white bg-emerald-600 group-hover:bg-emerald-700 px-2 py-1 rounded-lg text-center transition">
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

      {/* 3. HOW IT WORKS SECTION - Qureo Style Clean Light Theme Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
            Simple & Seamless 6-Step Delivery
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-display text-slate-900 tracking-tight">
            How Train Delivery Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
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
            <div key={s.step} className="p-4 rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] hover:shadow-[0_20px_40px_-15px_rgba(34,94,223,0.12)] hover:border-brand-200 hover:-translate-y-1 relative text-center flex flex-col justify-between transition-all duration-200 group">
              <div>
                <div className="relative w-full h-28 rounded-2xl overflow-hidden mb-3.5 border border-slate-100 bg-slate-50 shadow-2xs">
                  <img
                    src={s.image}
                    alt={s.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2 left-2">
                    <span className="text-[10px] font-mono font-black text-white bg-brand-600 px-2 py-0.5 rounded-full shadow-xs">
                      STEP {s.step}
                    </span>
                  </div>
                </div>
                <h3 className="font-bold text-sm text-slate-900 mb-1">{s.title}</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed font-normal">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FOOD CATEGORIES GRID - QUREO Clean Icon Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-slate-900 tracking-tight">Pure Jain Food Categories</h2>
            <p className="text-xs text-slate-500">Every category strictly adheres to Jain Ahimsa principles</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1 transition">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5 text-center text-xs">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] hover:border-brand-400 hover:shadow-[0_20px_40px_-15px_rgba(34,94,223,0.12)] hover:-translate-y-1 transition-all duration-200 group"
            >
              <div className="w-14 h-14 rounded-2xl bg-brand-50/80 border border-brand-100 flex items-center justify-center mx-auto mb-2.5 text-2xl group-hover:scale-105 transition">
                🍛
              </div>
              <p className="font-bold text-slate-800 group-hover:text-brand-600 transition">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SACRED JAIN FOOD PROMISE BANNER - QUREO Midnight Promotion Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-[#1e45b2] text-white rounded-3xl p-8 sm:p-12 shadow-panel relative overflow-hidden border border-white/10">
          {/* Subtle Ambient Radial Light */}
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3.5 py-1 bg-white/10 backdrop-blur-md border border-white/20 text-cyan-300 text-xs font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <span>🖐️</span>
              <span>Sacred Ahimsa Promise • अहिंसा परमो धर्मः</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black font-display text-white tracking-tight">
              Strictly Zero Onion, Zero Garlic & Zero Root Vegetables
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
              We understand the sanctity of your dietary vows. Our partner kitchens undergo stringent inspection and sign sworn legal affidavits to guarantee separate cookware, pure Satvik spices, and complete absence of underground roots.
            </p>

            <div className="pt-2">
              <Link
                to="/jain-promise"
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs rounded-full shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
              >
                <span>Read Full Satvik Declaration</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. POPULAR PASSENGER CHOICES (Food Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-slate-900 tracking-tight">Popular Passenger Choices</h2>
            <p className="text-xs text-slate-500">Most requested fresh Jain meals on major train routes</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1 transition">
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
              <div key={food._id} className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col justify-between hover:shadow-[0_20px_50px_-20px_rgba(34,94,223,0.18)] hover:border-brand-200 hover:-translate-y-1.5 transition-all duration-200">
                <div>
                  <div className="h-48 relative bg-slate-100 overflow-hidden">
                    <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-xs">
                      🌿 Pure Satvik
                    </span>
                    {hasDiscount && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 bg-brand-600 text-white text-[10px] font-mono font-bold rounded-full shadow-xs">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-bold text-sm text-slate-900 leading-snug">{food.name}</h3>
                      <div className="flex items-baseline space-x-1.5 shrink-0 ml-2">
                        <span className="text-base font-mono font-black text-slate-900">
                          ₹{((hasDiscount ? food.discountPricePaise : food.pricePaise) / 100).toFixed(2)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs font-mono text-slate-400 line-through">
                            ₹{(food.pricePaise / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{food.description}</p>
                    <p className="text-[10px] text-slate-600 font-medium">Kitchen: <span className="font-bold text-slate-800">{food.vendor?.kitchenName}</span></p>

                    {hasDiscount && (
                      <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60 font-mono">
                        <span>Save ₹{(savingsPaise / 100).toFixed(2)} ({discountPercent}% OFF)</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {food.jainTags?.slice(0, 3).map((tag) => (
                        <span key={tag} className="px-2.5 py-0.5 bg-slate-100 text-slate-700 text-[9px] font-semibold rounded-full border border-slate-200/60">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/60">
                  <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                    <span>⏱️</span>
                    <span>{food.prepTimeMinutes} mins prep</span>
                  </span>
                  <Link
                    to={`/explore?foodId=${food._id}`}
                    className="px-4.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-full text-xs font-bold shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all"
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
