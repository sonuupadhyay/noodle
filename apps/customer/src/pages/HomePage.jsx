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
  AlertCircle,
  Stethoscope,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Play,
  Check,
  FileText,
  Scale,
  Award,
  Bell,
  Plus,
  Calendar,
  Pill,
  FileUp,
  CreditCard,
  Home,
  BarChart2,
  Download,
  Eye
} from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  const [phoneSlide, setPhoneSlide] = useState(0); // 0 = Journey Overview, 1 = Cost Estimate & Part Payment
  const [searchMode, setSearchMode] = useState('pnr'); // 'pnr' or 'train'
  const [pnr, setPnr] = useState('');
  const [trainNumber, setTrainNumber] = useState('');
  const [specialtyInput, setSpecialtyInput] = useState('Any specialty');
  const [stationQuery, setStationQuery] = useState('Bhopal');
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
    if (e && e.preventDefault) e.preventDefault();
    setSearchLoading(true);
    setSearchError('');
    setJourneyData(null);

    try {
      if (searchMode === 'pnr' && pnr) {
        if (pnr.length !== 10) {
          throw new Error('Please enter a valid 10-digit Indian Railways PNR.');
        }
        const res = await api.post('/railway/verify-pnr', { pnr });
        if (res.success) {
          const scheduleRes = await api.get(`/railway/trains/${res.data.trainNumber}/schedule`);
          setJourneyData({
            ...res.data,
            schedule: scheduleRes.data?.route || []
          });
        }
      } else {
        const queryTrain = trainNumber || '12952';
        const scheduleRes = await api.get(`/railway/trains/${queryTrain}/schedule`);
        if (scheduleRes.success) {
          setJourneyData({
            trainNumber: queryTrain,
            trainName: scheduleRes.data?.trainName || `Train ${queryTrain}`,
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
    let url = `/explore?stationCode=${stationCode}&trainNumber=${journeyData?.trainNumber || trainNumber || '12952'}`;
    if (journeyData?.coach) url += `&coach=${journeyData.coach}`;
    if (journeyData?.seat) url += `&seat=${journeyData.seat}`;
    navigate(url);
  };

  return (
    <div className="bg-white">
      {/* 1. HERO SECTION - Exact 1:1 Copy of QUREO Light Airy Aesthetic with Dark Fading Gradient Edges */}
      <section className="relative pt-8 pb-16 overflow-hidden qureo-light-hero border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Copy (7 cols) */}
            <div className="lg:col-span-7 space-y-6 text-left">
              {/* Trust Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-sky-200/90 bg-white/95 shadow-2xs text-[11px] font-medium text-slate-700">
                <ShieldCheck size={14} className="text-[#0ea5e9]" />
                <span>India's First Patient Financial Readiness Platform</span>
              </div>

              {/* Exact Qureo Headline Layout */}
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.08] text-slate-950 font-display">
                <span className="whitespace-nowrap">Your Health | Your Budget |</span>
                <span className="block text-[#00b4d8] font-black mt-1">
                  No surprises
                </span>
              </h1>

              {/* Subheading & Paragraph */}
              <div className="space-y-2 pt-1">
                <p className="font-semibold text-slate-800 text-base sm:text-[17px] leading-snug">
                  Healthcare decisions are easier when you know the cost first.
                </p>
                <p className="text-xs sm:text-[13.5px] text-slate-500 leading-relaxed max-w-xl font-normal">
                  Get treatment cost estimates, compare trusted providers, access expert guidance, manage health records, and track your family's care — all from one platform.
                </p>
              </div>

              {/* Floating Search Bar (Identical to Qureo Search Widget with Cyan Glowing Halo) */}
              <div className="qureo-search-box rounded-3xl p-2.5 sm:p-3 max-w-2xl">
                {searchError && (
                  <div className="mb-2 p-2 bg-red-50 text-red-700 text-xs rounded-xl flex items-center space-x-2">
                    <AlertCircle size={14} />
                    <span>{searchError}</span>
                  </div>
                )}

                <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-center gap-2">
                  {/* Field 1: Specialty / Train PNR */}
                  <div className="flex-1 w-full flex items-center space-x-3 px-3 py-1.5">
                    <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#1d4ed8] shrink-0">
                      <Stethoscope size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                        SPECIALTY
                      </span>
                      <div className="flex items-center justify-between">
                        <input
                          type="text"
                          value={searchMode === 'pnr' && pnr ? `PNR: ${pnr}` : (trainNumber ? `Train: ${trainNumber}` : (specialtyInput || 'Any specialty'))}
                          onChange={(e) => {
                            const val = e.target.value.replace('PNR: ', '').replace('Train: ', '');
                            setSpecialtyInput(val);
                            if (/^\d{10}$/.test(val)) {
                              setSearchMode('pnr');
                              setPnr(val);
                            } else {
                              setTrainNumber(val);
                            }
                          }}
                          placeholder="Any specialty"
                          className="w-full text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none"
                        />
                        <ChevronDown size={14} className="text-slate-400 shrink-0" />
                      </div>
                    </div>
                  </div>

                  {/* Vertical Divider */}
                  <div className="hidden md:block w-px h-9 bg-slate-200" />

                  {/* Field 2: City / Delivery Station */}
                  <div className="flex-1 w-full flex items-center space-x-3 px-3 py-1.5">
                    <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#1d4ed8] shrink-0">
                      <MapPin size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                        CITY
                      </span>
                      <div className="flex items-center justify-between">
                        <input
                          type="text"
                          value={stationQuery || 'Bhopal'}
                          onChange={(e) => setStationQuery(e.target.value)}
                          placeholder="Bhopal"
                          className="w-full text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none"
                        />
                        <ChevronDown size={14} className="text-slate-400 shrink-0" />
                      </div>
                    </div>
                  </div>

                  {/* Search Button */}
                  <button
                    type="submit"
                    disabled={searchLoading}
                    className="w-full md:w-auto px-7 py-3.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                  >
                    <Search size={16} />
                    <span>{searchLoading ? 'Searching...' : 'Search'}</span>
                  </button>
                </form>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/explore"
                  className="px-6 py-3.5 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-xs sm:text-sm shadow-md hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-2"
                >
                  <span>Get My Pre-Estimated Cost</span>
                  <ArrowRight size={15} />
                </Link>

                <a
                  href="#how-it-works"
                  className="px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm border border-slate-200/90 shadow-2xs hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-2"
                >
                  <Play size={13} className="fill-[#1d4ed8] text-[#1d4ed8]" />
                  <span>See how it works</span>
                </a>
              </div>

              {/* 4 Trust Badges Row (Exact Qureo copy) */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#0fb5af]" strokeWidth={3} />
                  <span>Verified clinics</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#0fb5af]" strokeWidth={3} />
                  <span>Doctor reviewed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#0fb5af]" strokeWidth={3} />
                  <span>₹0 hidden charges</span>
                </div>
                <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                  <span>★ 4.9 rated</span>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols) - Smartphone Mockup Matching Qureo */}
            <div className="lg:col-span-5 relative flex justify-center py-4">
              {/* Background Watermark Illustrations */}
              {/* Blueprint hospital / station building watermark */}
              <div className="absolute -left-14 sm:-left-20 top-[32%] text-sky-400/35 pointer-events-none select-none">
                <svg width="105" height="95" viewBox="0 0 100 90" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="25" y="20" width="50" height="65" rx="3" strokeDasharray="3 2" />
                  <path d="M42 32 H58 M50 24 V40" strokeWidth="2" />
                  <rect x="33" y="46" width="12" height="10" rx="1.5" />
                  <rect x="55" y="46" width="12" height="10" rx="1.5" />
                  <rect x="33" y="62" width="12" height="10" rx="1.5" />
                  <rect x="55" y="62" width="12" height="10" rx="1.5" />
                  <rect x="10" y="45" width="15" height="40" rx="2" />
                  <rect x="75" y="45" width="15" height="40" rx="2" />
                  <line x1="5" y1="85" x2="95" y2="85" strokeWidth="2" />
                </svg>
              </div>

              {/* Pulse ECG / Route Waveform watermark */}
              <div className="absolute -left-20 top-[54%] text-sky-400/30 select-none pointer-events-none">
                <svg width="115" height="50" viewBox="0 0 120 50" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M0 25 H35 L45 5 L55 45 L65 15 L73 35 L80 25 H120" />
                </svg>
              </div>

              {/* Large Indian Rupee watermark */}
              <div className="absolute -right-8 top-[46%] text-sky-400/25 text-9xl font-sans font-bold select-none pointer-events-none">
                ₹
              </div>

              {/* Invoice document watermark on the right with PDF icon */}
              <div className="absolute -right-14 top-[32%] text-sky-400/35 pointer-events-none select-none">
                <svg width="85" height="85" viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="15" y="10" width="50" height="62" rx="4" strokeDasharray="3 2" />
                  <line x1="25" y1="22" x2="55" y2="22" strokeWidth="2" />
                  <line x1="25" y1="32" x2="45" y2="32" />
                  <line x1="25" y1="42" x2="50" y2="42" />
                  <line x1="25" y1="52" x2="40" y2="52" />
                  <circle cx="50" cy="52" r="5" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Calendar with clock watermark */}
              <div className="absolute -right-12 bottom-[14%] text-sky-400/30 pointer-events-none select-none">
                <svg width="75" height="75" viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="10" y="15" width="50" height="45" rx="4" />
                  <line x1="10" y1="26" x2="60" y2="26" strokeWidth="1.5" />
                  <line x1="20" y1="10" x2="20" y2="18" strokeWidth="2" />
                  <line x1="50" y1="10" x2="50" y2="18" strokeWidth="2" />
                  <circle cx="35" cy="42" r="10" strokeWidth="1.5" />
                  <polyline points="35,36 35,42 39,44" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Left Dark Frosted Carousel Navigation Arrow */}
              <button
                type="button"
                onClick={() => setPhoneSlide(phoneSlide === 0 ? 1 : 0)}
                className="absolute -left-5 sm:-left-9 lg:-left-12 top-1/2 -translate-y-1/2 w-11 h-11 bg-slate-700/60 hover:bg-slate-800 text-white rounded-full flex items-center justify-center shadow-lg backdrop-blur-md z-30 transition-all duration-150 hover:scale-105 active:scale-95"
                title="Previous slide"
                aria-label="Previous slide"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>

              {/* Right Dark Frosted Carousel Navigation Arrow */}
              <button
                type="button"
                onClick={() => setPhoneSlide(phoneSlide === 0 ? 1 : 0)}
                className="absolute -right-5 sm:-right-9 lg:-right-12 top-1/2 -translate-y-1/2 w-11 h-11 bg-slate-700/60 hover:bg-slate-800 text-white rounded-full flex items-center justify-center shadow-lg backdrop-blur-md z-30 transition-all duration-150 hover:scale-105 active:scale-95"
                title="Next slide"
                aria-label="Next slide"
              >
                <ChevronRight size={20} strokeWidth={2.5} />
              </button>

              {/* Floating Angled Ribbons (Report Analysis & Family Expenses) */}
              <div className="absolute -right-4 sm:-right-8 lg:-right-10 top-[72px] z-30">
                <div className="qureo-ribbon-badge">
                  <span>Report Analysis</span>
                </div>
              </div>

              <div className="absolute -right-5 sm:-right-9 lg:-right-12 top-[152px] z-30">
                <div className="qureo-ribbon-badge">
                  <span>Family Expenses</span>
                </div>
              </div>

              {/* The Realistic Smartphone Mockup */}
              <div className="w-full max-w-[325px] bg-slate-950 rounded-[48px] p-2.5 phone-mockup-frame relative z-10 shadow-[0_30px_70px_-15px_rgba(15,23,42,0.35)]">
                {/* Screen Container */}
                <div className="bg-slate-50 rounded-[40px] overflow-hidden p-3.5 space-y-2.5 text-[11px] text-slate-700 border border-slate-200/50 min-h-[520px] flex flex-col justify-between">
                  {/* Top Notch Area */}
                  <div>
                    {/* Dynamic Island Notch */}
                    <div className="w-20 h-4 bg-slate-950 rounded-full mx-auto mb-1 flex items-center justify-end px-2">
                      <div className="w-2 h-2 rounded-full bg-slate-800" />
                    </div>

                    {/* SLIDE 0: Family Journey & Health Overview (Exact Qureo Match) */}
                    {phoneSlide === 0 && (
                      <div className="space-y-2.5 animate-fadeIn">
                        {/* Header inside Phone */}
                        <div className="flex items-center justify-between pt-0.5">
                          <div className="text-left">
                            <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                              Hello, Rahul 👋
                            </h4>
                            <p className="text-[9px] text-slate-400 font-medium">
                              Here's your family health overview
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="relative p-1 rounded-full text-slate-600 hover:bg-slate-200/60 transition">
                              <Bell size={14} />
                              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-500 rounded-full" />
                            </div>
                            <div className="w-6 h-6 rounded-lg bg-[#7c3aed] text-white flex items-center justify-center shadow-xs">
                              <Plus size={13} />
                            </div>
                          </div>
                        </div>

                        {/* Avatars Row - Family Members */}
                        <div className="flex items-center justify-between text-center pt-1 px-1">
                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-blue-100 border border-blue-300 flex items-center justify-center font-bold text-xs text-blue-700 overflow-hidden shadow-2xs">
                              <img src="/images/zero-onion.jpg" alt="Rahul" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Rahul</span>
                            <span className="text-[7.5px] font-bold text-blue-600 bg-blue-50 px-1 rounded mt-0.5">You</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-rose-100 border border-rose-300 flex items-center justify-center font-bold text-xs text-rose-700 overflow-hidden shadow-2xs">
                              <img src="/images/zero-garlic.jpg" alt="Priya" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Priya</span>
                            <span className="text-[7.5px] text-slate-400 mt-0.5">Wife</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-xs text-emerald-700 overflow-hidden shadow-2xs">
                              <img src="/images/no-root-veg.jpg" alt="Harsh" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Harsh</span>
                            <span className="text-[7.5px] text-slate-400 mt-0.5">Son</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center font-bold text-xs text-amber-700 overflow-hidden shadow-2xs">
                              <img src="/images/train-delivery.jpg" alt="Anaya" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Anaya</span>
                            <span className="text-[7.5px] text-slate-400 mt-0.5">Daughter</span>
                          </div>

                          <div className="flex flex-col items-center cursor-pointer group" onClick={() => setPhoneSlide(1)}>
                            <div className="w-9 h-9 rounded-full border border-dashed border-slate-300 flex items-center justify-center text-slate-400 group-hover:border-blue-500 group-hover:text-blue-500 transition">
                              <Plus size={14} />
                            </div>
                            <span className="text-[8px] font-medium text-slate-400 mt-1 leading-none">+ Add Member</span>
                          </div>
                        </div>

                        {/* Health Summary (3 cards) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-slate-800">Health Summary</span>
                            <button onClick={() => setPhoneSlide(1)} className="text-[8.5px] font-bold text-[#1d4ed8] hover:underline">View All →</button>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div className="bg-white rounded-xl p-1.5 border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center justify-center text-blue-600 mb-0.5">
                                <Calendar size={11} />
                              </div>
                              <span className="text-xs font-black text-slate-900 block font-mono">2</span>
                              <span className="text-[7.5px] text-slate-700 font-bold block leading-tight">Upcoming</span>
                              <span className="text-[7px] text-slate-400">This Week</span>
                            </div>

                            <div className="bg-white rounded-xl p-1.5 border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center justify-center text-violet-600 mb-0.5">
                                <FileText size={11} />
                              </div>
                              <span className="text-xs font-black text-slate-900 block font-mono">3</span>
                              <span className="text-[7.5px] text-slate-700 font-bold block leading-tight">Pending</span>
                              <span className="text-[7px] text-slate-400">To Review</span>
                            </div>

                            <div className="bg-white rounded-xl p-1.5 border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center justify-center text-emerald-600 mb-0.5">
                                <Pill size={11} />
                              </div>
                              <span className="text-xs font-black text-slate-900 block font-mono">1</span>
                              <span className="text-[7.5px] text-slate-700 font-bold block leading-tight">Medications</span>
                              <span className="text-[7px] text-emerald-600 font-bold">Active</span>
                            </div>
                          </div>
                        </div>

                        {/* Total Family Expenses Card with 4-Color Donut Chart */}
                        <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[10px] text-slate-800">Total Family Expenses</span>
                            <span className="text-[8px] font-bold text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                              <span>This Month</span>
                              <ChevronDown size={10} />
                            </span>
                          </div>

                          <div className="grid grid-cols-12 gap-2 items-center">
                            {/* Left Amount & Donut Chart */}
                            <div className="col-span-5 text-left flex flex-col items-start justify-center">
                              <div className="flex items-baseline gap-1">
                                <span className="font-mono font-black text-sm text-slate-900">₹18,450</span>
                              </div>
                              <span className="text-[8px] text-slate-400 leading-tight">Total Spent</span>
                              <span className="text-[7px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded mt-0.5">
                                ↑ 12% vs last month
                              </span>

                              {/* SVG Donut Chart */}
                              <div className="mt-1.5">
                                <svg width="48" height="48" viewBox="0 0 40 40" className="transform -rotate-90">
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#e2e8f0" strokeWidth="5" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#8b5cf6" strokeWidth="5" strokeDasharray="30 58" strokeDashoffset="0" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#06b6d4" strokeWidth="5" strokeDasharray="25 63" strokeDashoffset="-30" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#f59e0b" strokeWidth="5" strokeDasharray="18 70" strokeDashoffset="-55" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#f43f5e" strokeWidth="5" strokeDasharray="15 73" strokeDashoffset="-73" />
                                </svg>
                              </div>
                            </div>

                            {/* Right Breakdown Legend */}
                            <div className="col-span-7 space-y-1 text-[8px] border-l border-slate-100 pl-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
                                  <span className="text-slate-600">Consultations</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹5,200</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                                  <span className="text-slate-600">Diagnostics</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹6,450</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  <span className="text-slate-600">Medications</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹4,200</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  <span className="text-slate-600">Procedures</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹2,600</span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-slate-100 text-center">
                            <button onClick={() => setPhoneSlide(1)} className="text-[8px] font-bold text-[#1d4ed8] hover:underline block w-full text-center">
                              View Expense History →
                            </button>
                          </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="space-y-1">
                          <span className="font-bold text-[9px] text-slate-700 block text-left">Quick Actions</span>
                          <div className="grid grid-cols-4 gap-1 text-center">
                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-0.5">
                                <Plus size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Add Expense</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-0.5">
                                <FileUp size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Upload Report</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-0.5">
                                <Calendar size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Book Appt</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-0.5">
                                <Pill size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Track Med</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SLIDE 1: Reference Cost Estimate & Part Payment (Exact Qureo Image 3 Match) */}
                    {phoneSlide === 1 && (
                      <div className="space-y-2 text-[10px] text-slate-700 animate-fadeIn text-left">
                        {/* Screen Top Nav inside Phone */}
                        <div className="flex items-center justify-between text-slate-800 pt-0.5">
                          <button onClick={() => setPhoneSlide(0)} className="p-0.5 hover:bg-slate-200/60 rounded">
                            <ChevronLeft size={14} />
                          </button>
                          <div className="flex items-center gap-1">
                            <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[8px] font-bold">
                              Q
                            </div>
                            <span className="font-bold text-[11px] text-slate-900 font-display">Qureo</span>
                          </div>
                          <Bell size={13} className="text-slate-600" />
                        </div>

                        {/* Estimate Header */}
                        <div className="bg-white rounded-2xl p-2 border border-slate-200/80 shadow-2xs">
                          <div className="flex items-start justify-between">
                            <div className="text-left">
                              <span className="text-[8px] font-bold text-emerald-600 flex items-center gap-0.5">
                                <CheckCircle2 size={9} />
                                <span>Verified Estimate</span>
                              </span>
                              <h4 className="font-extrabold text-[11px] text-slate-900 leading-tight mt-0.5">
                                Treatment Cost Estimate by Rao Eye Clinic
                              </h4>
                              <p className="text-[7.5px] text-slate-400 mt-0.5">
                                Treatment: Cataract • Procedure: Phacoemulsification (1 Eye)
                              </p>
                            </div>
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                              <img src="/logo.jpg" alt="Clinic" className="w-full h-full object-cover" />
                            </div>
                          </div>
                        </div>

                        {/* Floating QUOTATION PDF READY Card */}
                        <div className="bg-white rounded-2xl p-2 border border-blue-200 shadow-md space-y-1.5 -mt-1 relative z-20">
                          <div className="flex items-center gap-1.5 text-blue-700 font-bold text-[9px]">
                            <FileText size={12} className="text-blue-600" />
                            <span className="uppercase tracking-wider">QUOTATION PDF READY</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <Link
                              to="/explore"
                              className="py-1 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-[9px] rounded-lg text-center flex items-center justify-center gap-1 shadow-xs transition"
                            >
                              <Eye size={10} />
                              <span>View</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => alert('Downloading official Quotation PDF...')}
                              className="py-1 bg-white hover:bg-slate-50 text-[#1d4ed8] border border-blue-200 font-bold text-[9px] rounded-lg text-center flex items-center justify-center gap-1 shadow-2xs transition"
                            >
                              <Download size={10} />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>

                        {/* Cost Breakdown Table */}
                        <div className="bg-white rounded-2xl p-2 border border-slate-200/80 shadow-2xs space-y-1 text-[8.5px]">
                          <span className="font-bold text-[8px] uppercase tracking-wider text-slate-400 block text-left">
                            COST BREAKDOWN
                          </span>
                          <div className="flex justify-between text-slate-600">
                            <span>Consultation</span>
                            <span className="font-mono font-bold text-slate-900">₹2,000</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Laboratory</span>
                            <span className="font-mono font-bold text-slate-900">₹3,000</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Medication</span>
                            <span className="font-mono font-bold text-slate-900">₹2,000</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Artificial Lens</span>
                            <span className="font-mono font-bold text-slate-900">₹22,000</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Surgery Charges</span>
                            <span className="font-mono font-bold text-slate-900">₹5,000</span>
                          </div>
                          <div className="pt-0.5 border-t border-slate-100 flex justify-between font-bold text-slate-800">
                            <span>Subtotal</span>
                            <span className="font-mono">₹34,000</span>
                          </div>
                          <div className="flex justify-between text-emerald-600 font-bold">
                            <span>Discount</span>
                            <span className="font-mono">-₹5,000</span>
                          </div>
                          <div className="pt-0.5 border-t border-slate-200 flex justify-between font-extrabold text-slate-900">
                            <span>Total Estimate</span>
                            <span className="font-mono text-[9.5px]">₹29,000</span>
                          </div>
                        </div>

                        {/* You Save Banner */}
                        <div className="bg-emerald-50 rounded-xl px-2.5 py-1 border border-emerald-200 flex items-center justify-between text-emerald-700 font-bold text-[9px]">
                          <div className="flex items-center gap-1">
                            <CheckCircle2 size={12} className="text-emerald-600" />
                            <span>You Save</span>
                          </div>
                          <span className="font-mono font-black text-[10px]">₹5,000</span>
                        </div>

                        {/* Dark Fading Indigo Bar: Net Pay */}
                        <div className="bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1e3a8a] text-white px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold shadow-sm">
                          <span className="text-[9px] tracking-wide">Net Pay</span>
                          <span className="font-mono font-black text-xs text-white">₹29,000</span>
                        </div>

                        {/* Choose How Much To Pay & Part Payment */}
                        <div className="bg-white rounded-xl p-2 border border-slate-200/80 shadow-2xs space-y-1 relative">
                          <div className="flex items-center justify-between text-[8px] font-bold text-slate-700">
                            <span>CHOOSE HOW MUCH TO PAY</span>
                            <span className="text-slate-400">Less ∧</span>
                          </div>
                          <label className="flex items-center gap-1.5 text-[8px] text-slate-600 cursor-pointer">
                            <input type="radio" name="payOption" defaultChecked className="accent-blue-600" />
                            <span>₹29,000 (Pay full amount)</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-[8px] text-slate-600 cursor-pointer">
                            <input type="radio" name="payOption" className="accent-blue-600" />
                            <span>₹14,500 (Pay half now, half at treatment)</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-[8px] text-slate-600 cursor-pointer">
                            <input type="radio" name="payOption" className="accent-blue-600" />
                            <span>₹9,667 (Pay in 3 easy installments)</span>
                          </label>

                          {/* Floating Part Payment Badge */}
                          <div className="absolute -right-2 -bottom-2 bg-emerald-50 border border-emerald-300 text-emerald-700 text-[8px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                            Part Payment
                          </div>
                        </div>

                        {/* Proceed to Pay Green Button */}
                        <Link
                          to="/explore"
                          className="w-full py-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-[10px] rounded-xl text-center block shadow-xs transition"
                        >
                          Proceed to Pay ₹9,667
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Bottom Tab Bar & Dots Area */}
                  <div>
                    {/* Bottom Tab Bar inside Phone (Exact Qureo Match) */}
                    <div className="pt-1.5 border-t border-slate-200 flex items-center justify-around text-slate-400 text-[8px]">
                      <div className="flex flex-col items-center text-blue-600 font-bold">
                        <Home size={12} />
                        <span>Home</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <FileText size={12} />
                        <span>Records</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <CreditCard size={12} />
                        <span>Expenses</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <BarChart2 size={12} />
                        <span>Insights</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] leading-none">•••</span>
                        <span>More</span>
                      </div>
                    </div>

                    {/* Interactive Slider Indicator Dots */}
                    <div className="flex items-center justify-center gap-1.5 pt-1.5">
                      <button
                        type="button"
                        onClick={() => setPhoneSlide(0)}
                        className={`transition-all duration-200 ${phoneSlide === 0 ? 'w-5 h-1.5 bg-[#1d4ed8] rounded-full' : 'w-1.5 h-1.5 bg-sky-200 rounded-full hover:bg-sky-300'}`}
                        title="Slide 1: Overview"
                      />
                      <button
                        type="button"
                        onClick={() => setPhoneSlide(1)}
                        className={`transition-all duration-200 ${phoneSlide === 1 ? 'w-5 h-1.5 bg-[#1d4ed8] rounded-full' : 'w-1.5 h-1.5 bg-sky-200 rounded-full hover:bg-sky-300'}`}
                        title="Slide 2: Cost Estimate"
                      />
                      <button
                        type="button"
                        onClick={() => setPhoneSlide(0)}
                        className="w-1.5 h-1.5 bg-sky-200 rounded-full hover:bg-sky-300 transition-all duration-200"
                        title="Slide 3"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Route Schedule Timeline (When Searched) */}
          {journeyData && (
            <div className="mt-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-card space-y-4">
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
      </section>

      {/* 2. STATS ROW - Exact Match of 100+ / 25+ / 150+ / 90+ from Qureo Screenshot */}
      <section className="py-12 border-b border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {/* Stat 1 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                100+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Quotes
              </p>
            </div>

            {/* Stat 2 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                25+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Clinics
              </p>
            </div>

            {/* Stat 3 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                150+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Doctors
              </p>
            </div>

            {/* Stat 4 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                90+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Procedures
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION (Seamless 6-Step Delivery) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <span className="px-3.5 py-1 bg-sky-50 text-[#0284c7] border border-sky-200/80 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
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
            <div key={s.step} className="p-4 rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] hover:shadow-[0_20px_40px_-15px_rgba(34,94,223,0.12)] hover:border-sky-300 hover:-translate-y-1 relative text-center flex flex-col justify-between transition-all duration-200 group">
              <div>
                <div className="relative w-full h-28 rounded-2xl overflow-hidden mb-3.5 border border-slate-100 bg-slate-50 shadow-2xs">
                  <img
                    src={s.image}
                    alt={s.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2 left-2">
                    <span className="text-[10px] font-mono font-black text-white bg-[#1e45b2] px-2 py-0.5 rounded-full shadow-xs">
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

      {/* 4. FOOD CATEGORIES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-slate-900 tracking-tight">Pure Jain Food Categories</h2>
            <p className="text-xs text-slate-500">Every category strictly adheres to Jain Ahimsa principles</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[#0284c7] hover:underline flex items-center space-x-1 transition">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5 text-center text-xs">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] hover:border-sky-400 hover:shadow-[0_20px_40px_-15px_rgba(34,94,223,0.12)] hover:-translate-y-1 transition-all duration-200 group"
            >
              <div className="w-14 h-14 rounded-2xl bg-sky-50/80 border border-sky-100 flex items-center justify-center mx-auto mb-2.5 text-2xl group-hover:scale-105 transition">
                🍛
              </div>
              <p className="font-bold text-slate-800 group-hover:text-[#0284c7] transition">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SACRED JAIN FOOD PROMISE BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-gradient-to-br from-[#1e45b2] via-[#0284c7] to-[#0fb5af] text-white rounded-3xl p-8 sm:p-12 shadow-panel relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3.5 py-1 bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <span>🖐️</span>
              <span>Sacred Ahimsa Promise • अहिंसा परमो धर्मः</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black font-display text-white tracking-tight">
              Strictly Zero Onion, Zero Garlic & Zero Root Vegetables
            </h2>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-normal">
              We understand the sanctity of your dietary vows. Our partner kitchens undergo stringent inspection and sign sworn legal affidavits to guarantee separate cookware, pure Satvik spices, and complete absence of underground roots.
            </p>

            <div className="pt-2">
              <Link
                to="/jain-promise"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-white hover:bg-slate-50 text-[#1e45b2] font-bold text-xs rounded-full shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
              >
                <span>Read Full Satvik Declaration</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. POPULAR PASSENGER CHOICES (Food Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-slate-900 tracking-tight">Popular Passenger Choices</h2>
            <p className="text-xs text-slate-500">Most requested fresh Jain meals on major train routes</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[#0284c7] hover:underline flex items-center space-x-1 transition">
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
              <div key={food._id} className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col justify-between hover:shadow-[0_20px_50px_-20px_rgba(34,94,223,0.18)] hover:border-sky-300 hover:-translate-y-1.5 transition-all duration-200">
                <div>
                  <div className="h-48 relative bg-slate-100 overflow-hidden">
                    <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-xs">
                      🌿 Pure Satvik
                    </span>
                    {hasDiscount && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 bg-[#1e45b2] text-white text-[10px] font-mono font-bold rounded-full shadow-xs">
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
                    className="px-5 py-2 bg-[#1e45b2] hover:bg-[#16358c] text-white rounded-full text-xs font-bold shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all"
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
