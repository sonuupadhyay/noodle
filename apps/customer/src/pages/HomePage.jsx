import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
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
  ChefHat,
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
  CreditCard,
  Home,
  BarChart2,
  Download,
  Eye
} from 'lucide-react';

const POPULAR_EXPLORE_STATIONS = [
  { code: 'BPL', name: 'Bhopal Jn' },
  { code: 'NDLS', name: 'New Delhi' },
  { code: 'KOTA', name: 'Kota Jn' },
  { code: 'ADI', name: 'Ahmedabad Jn' },
  { code: 'BRC', name: 'Vadodara Jn' },
  { code: 'ST', name: 'Surat' },
  { code: 'MMCT', name: 'Mumbai Central' },
  { code: 'ET', name: 'Itarsi Jn' },
  { code: 'NGP', name: 'Nagpur' },
  { code: 'CNB', name: 'Kanpur Central' },
  { code: 'PRYJ', name: 'Prayagraj Jn' }
];

export default function HomePage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const [phoneSlide, setPhoneSlide] = useState(0); // 0 = Journey Overview, 1 = Cost Estimate & Part Payment
  const [searchMode, setSearchMode] = useState('pnr'); // 'pnr' or 'train'
  const [pnr, setPnr] = useState('');
  const [trainNumber, setTrainNumber] = useState('');
  const [specialtyInput, setSpecialtyInput] = useState('Pure Satvik (Zero Onion, Garlic & Root Veg)');
  const [stationQuery, setStationQuery] = useState('Bhopal Jn (BPL)');
  const [showDietaryDropdown, setShowDietaryDropdown] = useState(false);
  const [showStationDropdown, setShowStationDropdown] = useState(false);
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
      } else if (trainNumber) {
        const queryTrain = trainNumber;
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
      } else {
        // Direct station exploration fallback
        let targetCode = 'BPL';
        const rawStation = (stationQuery || '').trim();
        const matched = POPULAR_EXPLORE_STATIONS.find(
          (s) => s.code.toLowerCase() === rawStation.toLowerCase() || rawStation.toLowerCase().includes(s.name.toLowerCase())
        );
        if (matched) {
          targetCode = matched.code;
        } else if (rawStation.length === 3 || rawStation.length === 4) {
          targetCode = rawStation.toUpperCase();
        }
        navigate(`/explore?stationCode=${targetCode}`);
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
                <span>{t("India's 1st Certified Pure Jain & Satvik Train Bhojan Platform")}</span>
              </div>

              {/* Exact Qureo Headline Layout */}
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.08] text-slate-950 font-display">
                <span className="whitespace-nowrap">{t('Pure Jain Food | At Your Seat |')}</span>
                <span className="block text-[#00b4d8] font-black mt-1">
                  {t('100% Satvik Bhojan')}
                </span>
              </h1>

              {/* Subheading & Paragraph */}
              <div className="space-y-2 pt-1">
                <p className="font-semibold text-slate-800 text-base sm:text-[17px] leading-snug">
                  {t('Train journey meal decisions are peaceful when you know the purity first.')}
                </p>
                <p className="text-xs sm:text-[13.5px] text-slate-500 leading-relaxed max-w-xl font-normal">
                  {t('Get certified Pure Satvik meal pricing, compare trusted Jain kitchens at upcoming stations, access sworn Ahimsa menus, and receive sealed tamper-proof meals right at your train berth — all from one platform.')}
                </p>
              </div>

              {/* Floating Search Bar (Identical to Qureo Search Widget with Cyan Glowing Halo) */}
              <div className="qureo-search-box rounded-3xl p-2.5 sm:p-3 max-w-2xl relative">
                {searchError && (
                  <div className="mb-2 p-2 bg-red-50 text-red-700 text-xs rounded-xl flex items-center space-x-2">
                    <AlertCircle size={14} />
                    <span>{searchError}</span>
                  </div>
                )}

                <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-center gap-2">
                  {/* Field 1: Jain Dietary / Train PNR */}
                  <div className="flex-1 w-full relative">
                    <div 
                      className="flex items-center space-x-3 px-3 py-1.5 cursor-pointer rounded-2xl hover:bg-slate-50/70 transition"
                      onClick={() => {
                        setShowDietaryDropdown(!showDietaryDropdown);
                        setShowStationDropdown(false);
                      }}
                    >
                      <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#1d4ed8] shrink-0">
                        <UtensilsCrossed size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                          {t('JAIN DIETARY / PNR')}
                        </span>
                        <div className="flex items-center justify-between">
                          <input
                            type="text"
                            value={
                              searchMode === 'pnr' && pnr 
                                ? `PNR: ${pnr}` 
                                : trainNumber 
                                ? `Train: ${trainNumber}` 
                                : specialtyInput === 'Any specialty' || !specialtyInput || specialtyInput === 'Pure Satvik (Zero Onion, Garlic & Root Veg)'
                                ? t('Pure Satvik (Zero Onion, Garlic & Root Veg)')
                                : t(specialtyInput)
                            }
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
                            placeholder={t('Pure Satvik (Zero Onion, Garlic & Root Veg)')}
                            className="w-full text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                          />
                          <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform duration-200 ${showDietaryDropdown ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </div>

                    {/* Dietary Dropdown Menu */}
                    {showDietaryDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-fadeIn">
                        {[
                          'Pure Satvik (Zero Onion, Garlic & Root Veg)',
                          'Pure Satvik (Zero Onion & Garlic)',
                          'Swamivatsalya Special Thali',
                          'Jain Pure Veg',
                          'Search by 10-Digit PNR',
                          'Search by Train Number'
                        ].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              if (opt === 'Search by 10-Digit PNR') {
                                setSearchMode('pnr');
                                setPnr('');
                                setTrainNumber('');
                              } else if (opt === 'Search by Train Number') {
                                setSearchMode('train');
                                setTrainNumber('');
                                setPnr('');
                              } else {
                                setSearchMode('pnr');
                                setPnr('');
                                setTrainNumber('');
                                setSpecialtyInput(opt);
                              }
                              setShowDietaryDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-sky-50 hover:text-[#1d4ed8] font-semibold flex items-center justify-between transition"
                          >
                            <span>{t(opt)}</span>
                            {specialtyInput === opt && <Check size={14} className="text-[#1d4ed8]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Vertical Divider */}
                  <div className="hidden md:block w-px h-9 bg-slate-200" />

                  {/* Field 2: Delivery Station / Junction */}
                  <div className="flex-1 w-full relative">
                    <div 
                      className="flex items-center space-x-3 px-3 py-1.5 cursor-pointer rounded-2xl hover:bg-slate-50/70 transition"
                      onClick={() => {
                        setShowStationDropdown(!showStationDropdown);
                        setShowDietaryDropdown(false);
                      }}
                    >
                      <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#1d4ed8] shrink-0">
                        <MapPin size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                          {t('STATION / JUNCTION')}
                        </span>
                        <div className="flex items-center justify-between">
                          <input
                            type="text"
                            value={
                              stationQuery === 'Bhopal Jn (BPL)' || stationQuery === 'Bhopal' || stationQuery === 'BPL' || !stationQuery
                                ? t('Bhopal Jn (BPL)')
                                : (POPULAR_EXPLORE_STATIONS.find(s => s.code === stationQuery)
                                    ? t(`${POPULAR_EXPLORE_STATIONS.find(s => s.code === stationQuery).name} (${stationQuery})`)
                                    : t(stationQuery))
                            }
                            onChange={(e) => setStationQuery(e.target.value)}
                            placeholder={t('Bhopal Jn (BPL)')}
                            className="w-full text-xs sm:text-sm font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                          />
                          <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform duration-200 ${showStationDropdown ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </div>

                    {/* Station Dropdown Menu */}
                    {showStationDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 max-h-60 overflow-y-auto animate-fadeIn">
                        {POPULAR_EXPLORE_STATIONS.map((stn) => (
                          <button
                            key={stn.code}
                            type="button"
                            onClick={() => {
                              setStationQuery(stn.code);
                              setShowStationDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-sky-50 hover:text-[#1d4ed8] font-semibold flex items-center justify-between transition"
                          >
                            <span>{t(`${stn.name} (${stn.code})`)}</span>
                            {stationQuery === stn.code && <Check size={14} className="text-[#1d4ed8]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Search Button */}
                  <button
                    type="submit"
                    disabled={searchLoading}
                    className="w-full md:w-auto px-7 py-3.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                  >
                    <Search size={16} />
                    <span>{searchLoading ? t('Searching...') : t('Search Pure Meals')}</span>
                  </button>
                </form>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/explore"
                  className="px-6 py-3.5 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-xs sm:text-sm shadow-md hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-2"
                >
                  <span>{t('Explore Pure Jain Meals')}</span>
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

              {/* 4 Trust Badges Row */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#0fb5af]" strokeWidth={3} />
                  <span>Verified Jain kitchens</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#0fb5af]" strokeWidth={3} />
                  <span>100% Satvik certified</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#0fb5af]" strokeWidth={3} />
                  <span>₹0 hidden charges</span>
                </div>
                <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                  <span>★ 4.9 rated (50k+ Yatris)</span>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols) - Smartphone Mockup Matching Qureo with Pure Jain Food & Railway Symbols */}
            <div className="lg:col-span-5 relative flex justify-center py-4">
              {/* Background Watermark Illustrations */}
              {/* Heritage Indian Railways Express Locomotive / Station Watermark */}
              <div className="absolute -left-14 sm:-left-20 top-[30%] text-sky-400/35 pointer-events-none select-none">
                <svg width="110" height="95" viewBox="0 0 100 90" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="15" y="26" width="70" height="46" rx="6" strokeDasharray="3 2" />
                  <rect x="23" y="32" width="22" height="15" rx="2" />
                  <rect x="55" y="32" width="22" height="15" rx="2" />
                  <circle cx="50" cy="56" r="6" strokeWidth="1.8" />
                  <circle cx="50" cy="56" r="2" fill="currentColor" />
                  <line x1="20" y1="72" x2="80" y2="72" strokeWidth="2" />
                  <polygon points="25,72 35,84 65,84 75,72" strokeWidth="1.5" />
                  <path d="M42 26 L42 16 L58 16 L58 26" strokeWidth="1.5" />
                  <line x1="36" y1="16" x2="64" y2="16" strokeWidth="2" />
                  <line x1="5" y1="88" x2="95" y2="88" strokeWidth="2" />
                  <line x1="15" y1="85" x2="15" y2="90" strokeWidth="1.5" />
                  <line x1="35" y1="85" x2="35" y2="90" strokeWidth="1.5" />
                  <line x1="55" y1="85" x2="55" y2="90" strokeWidth="1.5" />
                  <line x1="75" y1="85" x2="75" y2="90" strokeWidth="1.5" />
                  <line x1="90" y1="85" x2="90" y2="90" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Railway Track & Journey Route Waveform watermark */}
              <div className="absolute -left-20 top-[54%] text-sky-400/30 select-none pointer-events-none">
                <svg width="120" height="50" viewBox="0 0 120 50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M0 22 C30 22, 45 10, 60 25 C75 40, 90 22, 120 22" />
                  <path d="M0 28 C30 28, 45 16, 60 31 C75 46, 90 28, 120 28" strokeDasharray="4 4" />
                  <circle cx="20" cy="22" r="3" fill="currentColor" />
                  <circle cx="60" cy="25" r="4" fill="currentColor" />
                  <circle cx="100" cy="22" r="3" fill="currentColor" />
                </svg>
              </div>

              {/* Large Indian Rupee watermark */}
              <div className="absolute -right-8 top-[46%] text-sky-400/25 text-9xl font-sans font-bold select-none pointer-events-none">
                ₹
              </div>

              {/* Pure Satvik Thali Cloche & Tamper-Proof Seal / Meal E-Receipt watermark */}
              <div className="absolute -right-14 top-[32%] text-sky-400/35 pointer-events-none select-none">
                <svg width="85" height="85" viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M15 48 C15 30, 65 30, 65 48 Z" strokeDasharray="3 2" />
                  <line x1="10" y1="50" x2="70" y2="50" strokeWidth="2" />
                  <circle cx="40" cy="28" r="3.5" strokeWidth="1.5" />
                  <path d="M32 22 C30 16, 35 13, 33 8" strokeLinecap="round" />
                  <path d="M40 21 C38 15, 43 12, 41 6" strokeLinecap="round" />
                  <path d="M48 22 C46 16, 51 13, 49 8" strokeLinecap="round" />
                  <circle cx="40" cy="62" r="9" strokeWidth="1.5" />
                  <path d="M37 62 L39 64 L44 59" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* Train Route Timetable & On-Time Station Delivery Watermark */}
              <div className="absolute -right-12 bottom-[14%] text-sky-400/30 pointer-events-none select-none">
                <svg width="75" height="75" viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="12" y="16" width="46" height="44" rx="4" />
                  <line x1="12" y1="26" x2="58" y2="26" strokeWidth="1.5" />
                  <line x1="22" y1="12" x2="22" y2="18" strokeWidth="2" />
                  <line x1="48" y1="12" x2="48" y2="18" strokeWidth="2" />
                  <circle cx="35" cy="42" r="9" strokeWidth="1.5" />
                  <polyline points="35,37 35,42 40,42" strokeWidth="1.5" strokeLinecap="round" />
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

              {/* Floating Angled Ribbons (100% Purity Certified & Berth Delivery Receipt) */}
              <div className="absolute -right-4 sm:-right-8 lg:-right-10 top-[72px] z-30">
                <div className="qureo-ribbon-badge">
                  <span>100% Purity Certified</span>
                </div>
              </div>

              <div className="absolute -right-5 sm:-right-9 lg:-right-12 top-[152px] z-30">
                <div className="qureo-ribbon-badge">
                  <span>Berth Delivery Receipt</span>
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

                    {/* SLIDE 0: Family Journey & Meal Overview (Pure Jain Food & Railway) */}
                    {phoneSlide === 0 && (
                      <div className="space-y-2.5 animate-fadeIn">
                        {/* Header inside Phone */}
                        <div className="flex items-center justify-between pt-0.5">
                          <div className="text-left">
                            <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                              Hello, Rahul 👋
                            </h4>
                            <p className="text-[9px] text-slate-400 font-medium">
                              Train 12952 • Family Meal Overview
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="relative p-1 rounded-full text-slate-600 hover:bg-slate-200/60 transition">
                              <Bell size={14} />
                              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-500 rounded-full" />
                            </div>
                            <div className="w-6 h-6 rounded-lg bg-[#1d4ed8] text-white flex items-center justify-center shadow-xs">
                              <Plus size={13} />
                            </div>
                          </div>
                        </div>

                        {/* Avatars Row - Family Passengers at Seats */}
                        <div className="flex items-center justify-between text-center pt-1 px-1">
                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-blue-100 border border-blue-300 flex items-center justify-center font-bold text-xs text-blue-700 overflow-hidden shadow-2xs">
                              <img src="/images/zero-onion.jpg" alt="Rahul" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Rahul</span>
                            <span className="text-[7.5px] font-bold text-blue-600 bg-blue-50 px-1 rounded mt-0.5">Seat 34</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-rose-100 border border-rose-300 flex items-center justify-center font-bold text-xs text-rose-700 overflow-hidden shadow-2xs">
                              <img src="/images/zero-garlic.jpg" alt="Priya" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Priya</span>
                            <span className="text-[7.5px] text-slate-500 mt-0.5">Seat 35</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-xs text-emerald-700 overflow-hidden shadow-2xs">
                              <img src="/images/no-root-veg.jpg" alt="Harsh" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Harsh</span>
                            <span className="text-[7.5px] text-slate-500 mt-0.5">Seat 36</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center font-bold text-xs text-amber-700 overflow-hidden shadow-2xs">
                              <img src="/images/train-delivery.jpg" alt="Anaya" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-slate-800 mt-1 leading-none">Anaya</span>
                            <span className="text-[7.5px] text-slate-500 mt-0.5">Seat 37</span>
                          </div>

                          <div className="flex flex-col items-center cursor-pointer group" onClick={() => setPhoneSlide(1)}>
                            <div className="w-9 h-9 rounded-full border border-dashed border-slate-300 flex items-center justify-center text-slate-400 group-hover:border-blue-500 group-hover:text-blue-500 transition">
                              <Plus size={14} />
                            </div>
                            <span className="text-[8px] font-medium text-slate-400 mt-1 leading-none">+ Add Seat</span>
                          </div>
                        </div>

                        {/* Journey Meal Summary (3 cards) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-slate-800">Journey Meal Summary</span>
                            <button onClick={() => setPhoneSlide(1)} className="text-[8.5px] font-bold text-[#1d4ed8] hover:underline">View All →</button>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div className="bg-white rounded-xl p-1.5 border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center justify-center text-blue-600 mb-0.5">
                                <Train size={11} />
                              </div>
                              <span className="text-xs font-black text-slate-900 block font-mono">2</span>
                              <span className="text-[7.5px] text-slate-700 font-bold block leading-tight">Upcoming</span>
                              <span className="text-[7px] text-slate-400">Bhopal, Itarsi</span>
                            </div>

                            <div className="bg-white rounded-xl p-1.5 border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center justify-center text-violet-600 mb-0.5">
                                <UtensilsCrossed size={11} />
                              </div>
                              <span className="text-xs font-black text-slate-900 block font-mono">3</span>
                              <span className="text-[7.5px] text-slate-700 font-bold block leading-tight">Pure Thalis</span>
                              <span className="text-[7px] text-slate-400">Cooking Fresh</span>
                            </div>

                            <div className="bg-white rounded-xl p-1.5 border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center justify-center text-emerald-600 mb-0.5">
                                <ShieldCheck size={11} />
                              </div>
                              <span className="text-xs font-black text-slate-900 block font-mono">100%</span>
                              <span className="text-[7.5px] text-slate-700 font-bold block leading-tight">Satvik Diet</span>
                              <span className="text-[7px] text-emerald-600 font-bold">Zero Roots</span>
                            </div>
                          </div>
                        </div>

                        {/* Total Family Expenses Card with 4-Color Donut Chart */}
                        <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[10px] text-slate-800">Total Family Meal Expenses</span>
                            <span className="text-[8px] font-bold text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                              <span>This Journey</span>
                              <ChevronDown size={10} />
                            </span>
                          </div>

                          <div className="grid grid-cols-12 gap-2 items-center">
                            {/* Left Amount & Donut Chart */}
                            <div className="col-span-5 text-left flex flex-col items-start justify-center">
                              <div className="flex items-baseline gap-1">
                                <span className="font-mono font-black text-sm text-slate-900">₹1,450</span>
                              </div>
                              <span className="text-[8px] text-slate-400 leading-tight">Total Spent</span>
                              <span className="text-[7px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded mt-0.5">
                                ✓ Sealed at Berth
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
                                  <span className="text-slate-600">Royal Jain Thalis</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹650</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                                  <span className="text-slate-600">Satvik Combos</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹450</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  <span className="text-slate-600">Travel Snacks</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹200</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  <span className="text-slate-600">Pure Sweets</span>
                                </div>
                                <span className="font-mono font-bold text-slate-800">₹150</span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-slate-100 text-center">
                            <button onClick={() => setPhoneSlide(1)} className="text-[8px] font-bold text-[#1d4ed8] hover:underline block w-full text-center">
                              View Meal & Purity Receipt →
                            </button>
                          </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="space-y-1">
                          <span className="font-bold text-[9px] text-slate-700 block text-left">Quick Actions</span>
                          <div className="grid grid-cols-4 gap-1 text-center">
                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-0.5">
                                <UtensilsCrossed size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Add Meal</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-0.5">
                                <Train size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Track Train</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-0.5">
                                <MapPin size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Seat Berth</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-slate-200/70 shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-0.5">
                                <ShieldCheck size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-slate-700 leading-tight">Purity Live</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SLIDE 1: Pavitra Jain Meal Cost Estimate & Part Payment */}
                    {phoneSlide === 1 && (
                      <div className="space-y-2 text-[10px] text-slate-700 animate-fadeIn text-left">
                        {/* Screen Top Nav inside Phone */}
                        <div className="flex items-center justify-between text-slate-800 pt-0.5">
                          <button onClick={() => setPhoneSlide(0)} className="p-0.5 hover:bg-slate-200/60 rounded">
                            <ChevronLeft size={14} />
                          </button>
                          <div className="flex items-center gap-1">
                            <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[8px] font-bold">
                              P
                            </div>
                            <span className="font-bold text-[11px] text-slate-900 font-display">Pavitra Jain Meals</span>
                          </div>
                          <Bell size={13} className="text-slate-600" />
                        </div>

                        {/* Estimate Header */}
                        <div className="bg-white rounded-2xl p-2 border border-slate-200/80 shadow-2xs">
                          <div className="flex items-start justify-between">
                            <div className="text-left">
                              <span className="text-[8px] font-bold text-emerald-600 flex items-center gap-0.5">
                                <CheckCircle2 size={9} />
                                <span>Verified Satvik Kitchen</span>
                              </span>
                              <h4 className="font-extrabold text-[11px] text-slate-900 leading-tight mt-0.5">
                                Royal Jain Thali Box (Vande Bharat & Exp)
                              </h4>
                              <p className="text-[7.5px] text-slate-400 mt-0.5">
                                Kitchen: Rao Jain Rasoi • FSSAI: Satvik Certified
                              </p>
                            </div>
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                              <img src="/logo.jpg" alt="Kitchen" className="w-full h-full object-cover" />
                            </div>
                          </div>
                        </div>

                        {/* Floating QUOTATION PDF READY Card */}
                        <div className="bg-white rounded-2xl p-2 border border-blue-200 shadow-md space-y-1.5 -mt-1 relative z-20">
                          <div className="flex items-center gap-1.5 text-blue-700 font-bold text-[9px]">
                            <FileText size={12} className="text-blue-600" />
                            <span className="uppercase tracking-wider">OFFICIAL JAIN MEAL QUOTATION</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <Link
                              to="/explore"
                              className="py-1 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-[9px] rounded-lg text-center flex items-center justify-center gap-1 shadow-xs transition"
                            >
                              <Eye size={10} />
                              <span>View Menu</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => alert('Downloading official Jain Meal Quotation & Purity Certificate...')}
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
                            SATVIK MEAL BREAKDOWN
                          </span>
                          <div className="flex justify-between text-slate-600">
                            <span>Royal Shuddh Jain Thali (2)</span>
                            <span className="font-mono font-bold text-slate-900">₹560</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Satvik Paneer Masala & Rotis</span>
                            <span className="font-mono font-bold text-slate-900">₹240</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Steamed Basmati Rice & Dal Fry</span>
                            <span className="font-mono font-bold text-slate-900">₹180</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Pure Ghee Jalebi (4 pcs)</span>
                            <span className="font-mono font-bold text-slate-900">₹120</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Eco Packaging & Berth Delivery</span>
                            <span className="font-mono font-bold text-slate-900">₹40</span>
                          </div>
                          <div className="pt-0.5 border-t border-slate-100 flex justify-between font-bold text-slate-800">
                            <span>Subtotal</span>
                            <span className="font-mono">₹1,140</span>
                          </div>
                          <div className="flex justify-between text-emerald-600 font-bold">
                            <span>Yatri Discount</span>
                            <span className="font-mono">-₹140</span>
                          </div>
                          <div className="pt-0.5 border-t border-slate-200 flex justify-between font-extrabold text-slate-900">
                            <span>Total Estimate</span>
                            <span className="font-mono text-[9.5px]">₹1,000</span>
                          </div>
                        </div>

                        {/* You Save Banner */}
                        <div className="bg-emerald-50 rounded-xl px-2.5 py-1 border border-emerald-200 flex items-center justify-between text-emerald-700 font-bold text-[9px]">
                          <div className="flex items-center gap-1">
                            <CheckCircle2 size={12} className="text-emerald-600" />
                            <span>You Save</span>
                          </div>
                          <span className="font-mono font-black text-[10px]">₹140</span>
                        </div>

                        {/* Dark Fading Indigo Bar: Net Pay */}
                        <div className="bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1e3a8a] text-white px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold shadow-sm">
                          <span className="text-[9px] tracking-wide">Net Pay</span>
                          <span className="font-mono font-black text-xs text-white">₹1,000</span>
                        </div>

                        {/* Choose How Much To Pay & Part Payment */}
                        <div className="bg-white rounded-xl p-2 border border-slate-200/80 shadow-2xs space-y-1 relative">
                          <div className="flex items-center justify-between text-[8px] font-bold text-slate-700">
                            <span>CHOOSE HOW MUCH TO PAY</span>
                            <span className="text-slate-400">Less ∧</span>
                          </div>
                          <label className="flex items-center gap-1.5 text-[8px] text-slate-600 cursor-pointer">
                            <input type="radio" name="payOption" defaultChecked className="accent-blue-600" />
                            <span>₹1,000 (Pay full amount online)</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-[8px] text-slate-600 cursor-pointer">
                            <input type="radio" name="payOption" className="accent-blue-600" />
                            <span>₹500 (Pay half now, balance at berth)</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-[8px] text-slate-600 cursor-pointer">
                            <input type="radio" name="payOption" className="accent-blue-600" />
                            <span>Cash on Delivery (Pay to delivery runner)</span>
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
                          Proceed to Order Meal ₹1,000
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Bottom Tab Bar & Dots Area */}
                  <div>
                    {/* Bottom Tab Bar inside Phone (Pure Jain Food & Railway Tabs) */}
                    <div className="pt-1.5 border-t border-slate-200 flex items-center justify-around text-slate-400 text-[8px]">
                      <div className="flex flex-col items-center text-blue-600 font-bold">
                        <Home size={12} />
                        <span>Home</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <UtensilsCrossed size={12} />
                        <span>Menu</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <ShoppingBag size={12} />
                        <span>Orders</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <Train size={12} />
                        <span>Track</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <ShieldCheck size={12} />
                        <span>Purity</span>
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

      {/* 2. STATS ROW - High-Fidelity Stats with Pure Jain Train Catering Numbers */}
      <section className="py-12 border-b border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {/* Stat 1 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                100+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Stations Covered
              </p>
            </div>

            {/* Stat 2 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                25+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Pure Jain Kitchens
              </p>
            </div>

            {/* Stat 3 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                150+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Satvik Dishes
              </p>
            </div>

            {/* Stat 4 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display text-[#00b4d8] tracking-tight">
                50k+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                Happy Yatris Served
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
