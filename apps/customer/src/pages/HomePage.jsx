import React, { useState, useEffect, useRef } from 'react';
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
  AlertTriangle,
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
  Eye,
  Ticket,
  User,
  RotateCcw,
  Compass,
  X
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
  const [phoneSlide, setPhoneSlide] = useState(0);

  // Search Modes: 'pnr' | 'train' | 'station'
  const [searchMode, setSearchMode] = useState('pnr');

  // PNR Search State
  const [pnr, setPnr] = useState('');

  // Train Search State
  const [trainQuery, setTrainQuery] = useState('');
  const [trainSuggestions, setTrainSuggestions] = useState([]);
  const [showTrainSuggestions, setShowTrainSuggestions] = useState(false);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [journeyDate, setJourneyDate] = useState(new Date().toISOString().slice(0, 10));
  const [trainRoute, setTrainRoute] = useState([]);
  const [boardingStation, setBoardingStation] = useState('');
  const [destinationStation, setDestinationStation] = useState('');

  // Station Search State
  const [stationQuery, setStationQuery] = useState('Bhopal Jn (BPL)');
  const [stationSuggestions, setStationSuggestions] = useState([]);
  const [showStationDropdown, setShowStationDropdown] = useState(false);
  const [selectedStation, setSelectedStation] = useState({ code: 'BPL', name: 'Bhopal Jn' });

  // Dietary Filter
  const [dietaryFilter, setDietaryFilter] = useState('PURE_SATVIK'); // 'PURE_SATVIK' | 'NO_ONION_GARLIC' | 'ALL_SATVIK'

  // Loading & Error States
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchErrorCode, setSearchErrorCode] = useState('');

  // Journey Confirmation Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [journeyCandidate, setJourneyCandidate] = useState(null);
  const [selectedPassengerIndex, setSelectedPassengerIndex] = useState(0);
  const [editableCoach, setEditableCoach] = useState('B2');
  const [editableSeat, setEditableSeat] = useState('34');
  const [editablePassengerName, setEditablePassengerName] = useState('');

  // Confirmed Journey & Eligible Delivery Stations State
  const [confirmedJourney, setConfirmedJourney] = useState(() => {
    try {
      const saved = localStorage.getItem('pjm_journey_session');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [eligibleStations, setEligibleStations] = useState(() => {
    try {
      const saved = localStorage.getItem('pjm_journey_session');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed?.eligibleStations || [];
    } catch (e) {
      return [];
    }
  });
  const [isDiscoveringStations, setIsDiscoveringStations] = useState(false);

  const [featuredFoods, setFeaturedFoods] = useState([]);
  const [categories, setCategories] = useState([]);

  const trainSearchTimer = useRef(null);
  const stationSearchTimer = useRef(null);
  const scheduleCacheRef = useRef({});
  const trainSearchCacheRef = useRef({});
  const stationSearchCacheRef = useRef({});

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

    // If journey session already exists without cached stations, discover once
    if (confirmedJourney && confirmedJourney.trainNumber && (!eligibleStations || eligibleStations.length === 0)) {
      runEligibleStationsDiscovery(confirmedJourney);
    }
  }, []);

  // Train autocomplete handler - debounced with DB-first search & in-memory cache
  const handleTrainInputChange = (val) => {
    setTrainQuery(val);
    setSelectedTrain(null);
    setTrainRoute([]);
    setBoardingStation('');
    setDestinationStation('');

    if (trainSearchTimer.current) clearTimeout(trainSearchTimer.current);

    if (!val || val.trim().length < 2) {
      setTrainSuggestions([]);
      setShowTrainSuggestions(false);
      return;
    }

    const trimmed = val.trim();
    if (trainSearchCacheRef.current[trimmed]) {
      setTrainSuggestions(trainSearchCacheRef.current[trimmed]);
      setShowTrainSuggestions(trainSearchCacheRef.current[trimmed].length > 0);
      return;
    }

    trainSearchTimer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/railway/trains/search?q=${encodeURIComponent(trimmed)}`);
        if (res.success && res.data) {
          const list = res.data.trains || (Array.isArray(res.data) ? res.data : []);
          trainSearchCacheRef.current[trimmed] = list;
          setTrainSuggestions(list);
          setShowTrainSuggestions(list.length > 0);
        }
      } catch (e) {
        setTrainSuggestions([]);
      }
    }, 350);
  };

  // Select train suggestion without firing premature schedule requests
  const handleSelectTrainSuggestion = (train) => {
    const tNum = train.trainNumber || train.train_no;
    const tName = train.trainName || train.train_name;
    setSelectedTrain({
      trainNumber: tNum,
      trainName: tName,
      source: train.sourceStation || train.from_stn_code,
      destination: train.destinationStation || train.to_stn_code
    });
    setTrainQuery(`${tNum} - ${tName}`);
    setShowTrainSuggestions(false);
  };

  // Station autocomplete handler - debounced with DB-first search & in-memory cache
  const handleStationInputChange = (val) => {
    setStationQuery(val);
    setSelectedStation(null);

    if (stationSearchTimer.current) clearTimeout(stationSearchTimer.current);

    if (!val || val.trim().length < 2) {
      setStationSuggestions([]);
      return;
    }

    const trimmed = val.trim();
    if (stationSearchCacheRef.current[trimmed]) {
      setStationSuggestions(stationSearchCacheRef.current[trimmed]);
      return;
    }

    stationSearchTimer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/railway/stations/search?q=${encodeURIComponent(trimmed)}`);
        if (res.success && res.data) {
          const list = res.data.stations || (Array.isArray(res.data) ? res.data : []);
          stationSearchCacheRef.current[trimmed] = list;
          setStationSuggestions(list);
        }
      } catch (e) {
        setStationSuggestions([]);
      }
    }, 350);
  };

  const handleSelectStationSuggestion = (stn) => {
    const sCode = stn.stationCode || stn.code;
    const sName = stn.stationName || stn.name || sCode;
    setSelectedStation({ code: sCode, name: sName });
    setStationQuery(`${sName} (${sCode})`);
    setShowStationDropdown(false);
  };

  // Run eligible delivery stations discovery backend service
  const runEligibleStationsDiscovery = async (journey) => {
    setIsDiscoveringStations(true);
    try {
      const res = await api.post('/railway/journey/plan', {
        trainNumber: journey.trainNumber,
        journeyDate: journey.journeyDate,
        boardingStation: journey.boardingStation,
        destinationStation: journey.destinationStation,
        pnr: journey.pnr || null
      });

      if (res.success && res.data) {
        const list = res.data.eligibleDeliveryStations || [];
        setEligibleStations(list);
        try {
          const saved = localStorage.getItem('pjm_journey_session');
          if (saved) {
            const parsed = JSON.parse(saved);
            parsed.eligibleStations = list;
            localStorage.setItem('pjm_journey_session', JSON.stringify(parsed));
          }
        } catch (e) {}
      } else {
        setEligibleStations([]);
      }
    } catch (err) {
      console.error('Failed to discover eligible stations:', err);
      setEligibleStations([]);
    } finally {
      setIsDiscoveringStations(false);
    }
  };

  // Main Search Submission Handler
  const handleSearch = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSearchLoading(true);
    setSearchError('');
    setSearchErrorCode('');

    try {
      // 1. PNR MODE
      if (searchMode === 'pnr') {
        const cleanPnr = (pnr || '').trim();
        if (cleanPnr.length !== 10 || !/^\d{10}$/.test(cleanPnr)) {
          throw new Error('Please enter a valid 10-digit Indian Railways PNR number.');
        }

        const res = await api.post('/railway/verify-pnr', { pnr: cleanPnr });
        if (!res.success || !res.data) {
          throw new Error(res.error || 'Flushed PNR or booking details not yet generated by Indian Railways.');
        }

        const pData = res.data;
        const passengers = Array.isArray(pData.passengers) && pData.passengers.length > 0
          ? pData.passengers
          : [{ passengerNumber: 1, currentStatus: pData.currentStatus || 'CONFIRMED', coach: pData.coach || 'B2', berth: pData.seat || '34' }];

        const firstPassenger = passengers[0];
        const defaultCoach = firstPassenger.coach || pData.coach || 'B2';
        const defaultSeat = firstPassenger.berth || pData.seat || '34';
        const defaultPassengerName = firstPassenger.name || `Passenger ${firstPassenger.passengerNumber || 1}`;

        setEditableCoach(defaultCoach);
        setEditableSeat(defaultSeat);
        setEditablePassengerName(defaultPassengerName);
        setSelectedPassengerIndex(0);

        const candidate = {
          trainNumber: pData.trainNumber,
          trainName: pData.trainName,
          journeyDate: pData.journeyDate,
          boardingStation: pData.boardingStation,
          destinationStation: pData.destinationStation,
          pnr: cleanPnr,
          chartStatus: pData.chartStatus || 'CHART_NOT_PREPARED',
          passengers,
          coach: defaultCoach,
          seat: defaultSeat,
          passengerName: defaultPassengerName,
          source: 'RAILKIT_PNR'
        };

        setJourneyCandidate(candidate);
        setShowConfirmModal(true);

      // 2. TRAIN MODE
      } else if (searchMode === 'train') {
        const cleanQuery = (trainQuery || '').trim();
        let tNum = selectedTrain?.trainNumber ? String(selectedTrain.trainNumber).trim() : null;
        if (!tNum) {
          const match = cleanQuery.match(/\b\d{2,5}\b/);
          if (match) tNum = match[0];
          else if (/^\d{2,5}$/.test(cleanQuery)) tNum = cleanQuery;
        }

        if (!tNum) {
          throw new Error('Please enter a valid 2 to 5-digit Indian Railways train number (e.g. 22181, 20172, 12952, 01447).');
        }

        let scheduleData = scheduleCacheRef.current[tNum];
        if (!scheduleData) {
          const scheduleRes = await api.get(`/railway/trains/${tNum}/schedule`);
          if (!scheduleRes.success || !scheduleRes.data) {
            throw new Error(scheduleRes.error || `Train ${tNum} schedule not found.`);
          }
          scheduleData = scheduleRes.data;
          scheduleCacheRef.current[tNum] = scheduleData;
        }

        const tInfo = scheduleData.trainInfo || {};
        const route = scheduleData.route || scheduleData.schedule || [];
        const tName = scheduleData.trainName || tInfo.train_name || `Train ${tNum}`;
        const bStn = boardingStation || (route[0]?.stnCode || route[0]?.stationCode || '');
        const dStn = destinationStation || (route[route.length - 1]?.stnCode || route[route.length - 1]?.stationCode || '');

        setEditableCoach('B2');
        setEditableSeat('34');
        setEditablePassengerName('Primary Passenger');

        const candidate = {
          trainNumber: tNum,
          trainName: tName,
          journeyDate,
          boardingStation: bStn,
          destinationStation: dStn,
          pnr: '',
          chartStatus: 'SCHEDULED',
          passengers: [{ passengerNumber: 1, name: 'Primary Passenger', currentStatus: 'CONFIRMED', coach: 'B2', berth: '34' }],
          coach: 'B2',
          seat: '34',
          passengerName: 'Primary Passenger',
          source: 'RAILKIT_TRAIN',
          isCached: Boolean(scheduleData.isCached || scheduleData.isQuotaExhausted),
          cachedAt: scheduleData.cachedAt || null
        };

        setJourneyCandidate(candidate);
        setShowConfirmModal(true);

      // 3. STATION MODE
      } else {
        const targetCode = selectedStation?.code || 'BPL';
        navigate(`/explore?stationCode=${targetCode}`);
      }
    } catch (err) {
      const errMsg = err?.response?.data?.message || err?.response?.data?.error || err?.message || err?.error || 'Unable to retrieve railway journey information.';
      const errCode = err?.response?.data?.code || err?.code || '';
      setSearchError(errMsg);
      setSearchErrorCode(errCode);
    } finally {
      setSearchLoading(false);
    }
  };

  // Confirm Journey in Modal and Activate Session
  const handleConfirmJourney = async () => {
    if (!journeyCandidate) return;

    const confirmed = {
      ...journeyCandidate,
      coach: editableCoach.trim().toUpperCase(),
      seat: editableSeat.trim(),
      passengerName: editablePassengerName.trim() || 'Passenger',
      confirmedAt: new Date().toISOString()
    };

    setConfirmedJourney(confirmed);
    localStorage.setItem('pjm_journey_session', JSON.stringify(confirmed));
    setShowConfirmModal(false);

    // Run automatic delivery station discovery
    await runEligibleStationsDiscovery(confirmed);

    // Scroll to eligible stations section
    const el = document.getElementById('eligible-delivery-stations');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Select a discovered delivery station and proceed to Explore Menu
  const handleSelectDeliveryStation = (station) => {
    if (!station || !station.stationCode) return;
    const j = confirmedJourney || journeyCandidate || {};
    let url = `/explore?stationCode=${station.stationCode}`;
    if (j.trainNumber) url += `&trainNumber=${j.trainNumber}`;
    if (j.coach) url += `&coach=${j.coach}`;
    if (j.seat) url += `&seat=${j.seat}`;
    if (j.journeyDate) url += `&journeyDate=${j.journeyDate}`;
    if (dietaryFilter) url += `&jainDietary=${dietaryFilter}`;

    navigate(url);
  };

  // Clear / Change Journey
  const handleResetJourney = () => {
    localStorage.removeItem('pjm_journey_session');
    setConfirmedJourney(null);
    setEligibleStations([]);
    setPnr('');
    setTrainQuery('');
    setSelectedTrain(null);
  };

  return (
    <div className="bg-[#FFFAFA] overflow-x-hidden w-full max-w-full">
      {/* 1. HERO SECTION - Warm-White-to-Light-Rose Luxury Aesthetic */}
      <section className="relative pt-6 sm:pt-8 pb-12 sm:pb-16 overflow-hidden qureo-light-hero border-b border-[#F1D9DC] w-full max-w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Copy (7 cols) */}
            <div className="lg:col-span-7 space-y-6 text-left">
              {/* Trust Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#F1D9DC] bg-white/95 shadow-2xs text-[11px] font-medium text-[#66565A]">
                <ShieldCheck size={14} className="text-[#8F2638]" />
                <span>{t("India's 1st Certified Pure Jain & Satvik Train Bhojan Platform")}</span>
              </div>

              {/* Hero Headline */}
              <h1 className="text-3xl xs:text-4xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-tight sm:leading-[1.08] text-[#24151A] font-display break-words">
                <span className="block leading-tight">{t('Pure Jain Food | At Your Seat |')}</span>
                <span className="block bg-gradient-to-r from-[#8F2638] via-[#C94C5A] to-[#D9727E] bg-clip-text text-transparent font-black mt-1 leading-tight">
                  {t('100% Satvik Bhojan')}
                </span>
              </h1>

              {/* Subheading & Paragraph */}
              <div className="space-y-2 pt-1">
                <p className="font-semibold text-[#24151A] text-base sm:text-[17px] leading-snug">
                  {t('Train journey meal decisions are peaceful when you know the purity first.')}
                </p>
                <p className="text-xs sm:text-[13.5px] text-[#66565A] leading-relaxed max-w-xl font-normal">
                  {t('Get certified Pure Satvik meal pricing, compare trusted Jain kitchens at upcoming stations, access sworn Ahimsa menus, and receive sealed tamper-proof meals right at your train berth — all from one platform.')}
                </p>
              </div>

              {/* Dynamic 3-Mode Railway Journey Search Widget */}
              <div className="qureo-search-box rounded-2xl sm:rounded-[20px] p-3 sm:p-4 max-w-2xl relative bg-white/95 backdrop-blur-md border border-[#F1D9DC]">
                
                {/* Mode Selector Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#FFF3F3] rounded-xl mb-3 text-[11px] sm:text-xs font-bold text-[#66565A]">
                  <button
                    type="button"
                    onClick={() => { setSearchMode('pnr'); setSearchError(''); setSearchErrorCode(''); }}
                    className={`py-2 px-1 sm:px-2.5 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all duration-200 text-center leading-tight min-h-[44px] ${
                      searchMode === 'pnr'
                        ? 'bg-white text-[#8F2638] shadow-xs font-bold border border-[#F1D9DC]/80'
                        : 'hover:text-[#24151A] text-[#66565A]'
                    }`}
                  >
                    <Ticket size={14} className="shrink-0" />
                    <span className="whitespace-normal leading-tight text-center break-words">{t('Search by PNR')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setSearchMode('train'); setSearchError(''); setSearchErrorCode(''); }}
                    className={`py-2 px-1 sm:px-2.5 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all duration-200 text-center leading-tight min-h-[44px] ${
                      searchMode === 'train'
                        ? 'bg-white text-[#8F2638] shadow-xs font-bold border border-[#F1D9DC]/80'
                        : 'hover:text-[#24151A] text-[#66565A]'
                    }`}
                  >
                    <Train size={14} className="shrink-0" />
                    <span className="whitespace-normal leading-tight text-center break-words">{t('Search by Train')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setSearchMode('station'); setSearchError(''); setSearchErrorCode(''); }}
                    className={`py-2 px-1 sm:px-2.5 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all duration-200 text-center leading-tight min-h-[44px] ${
                      searchMode === 'station'
                        ? 'bg-white text-[#8F2638] shadow-xs font-bold border border-[#F1D9DC]/80'
                        : 'hover:text-[#24151A] text-[#66565A]'
                    }`}
                  >
                    <MapPin size={14} className="shrink-0" />
                    <span className="whitespace-normal leading-tight text-center break-words">{t('Search by Station')}</span>
                  </button>
                </div>

                {(() => {
                  const isQuotaExhausted = searchErrorCode === 'QUOTA_EXHAUSTED' ||
                    (searchError && (
                      searchError.toLowerCase().includes('usage limit') ||
                      searchError.toLowerCase().includes('billing cycle') ||
                      searchError.toLowerCase().includes('quota')
                    ));

                  if (isQuotaExhausted) {
                    return (
                      <div className="mb-3 p-3.5 bg-amber-50 text-amber-900 text-xs rounded-2xl border border-amber-200/90 shadow-2xs space-y-2.5 animate-fadeIn">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-amber-950 text-xs">
                              {t('Live Railway API Quota Limit Reached')}
                            </p>
                            <p className="text-[11px] text-amber-800/90 mt-0.5 leading-relaxed">
                              {t('The RailKit upstream API billing cycle limit (50/50 requests) is temporarily reached. Live-data verification is pending API quota renewal. You can explore pure Jain kitchens by station directly, or use cached train journeys.')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => { setSearchError(''); setSearchErrorCode(''); }}
                            className="text-amber-600 hover:text-amber-900 text-xs font-bold"
                          >
                            ✕
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200/60">
                          <button
                            type="button"
                            onClick={() => {
                              setSearchMode('station');
                              setSearchError('');
                              setSearchErrorCode('');
                            }}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-[11px] flex items-center gap-1 transition-all shadow-xs"
                          >
                            <MapPin size={12} />
                            <span>{t('Explore Meals by Station')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTrainQuery('22181');
                              setSelectedTrain({ trainNumber: '22181', trainName: 'GONDWANA EXP' });
                              setSearchError('');
                              setSearchErrorCode('');
                            }}
                            className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-xl font-bold text-[11px] transition-all"
                          >
                            22181 (Gondwana SF)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTrainQuery('20172');
                              setSelectedTrain({ trainNumber: '20172', trainName: 'VANDE BHARAT EXP' });
                              setSearchError('');
                              setSearchErrorCode('');
                            }}
                            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-semibold text-[11px] transition-all"
                          >
                            20172 (Vande Bharat)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTrainQuery('12952');
                              setSelectedTrain({ trainNumber: '12952', trainName: 'MMCT TEJAS RAJ' });
                              setSearchError('');
                              setSearchErrorCode('');
                            }}
                            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-semibold text-[11px] transition-all"
                          >
                            12952 (Tejas Raj)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTrainQuery('01447');
                              setSelectedTrain({ trainNumber: '01447', trainName: 'JBP NZM SPECIAL' });
                              setSearchError('');
                              setSearchErrorCode('');
                            }}
                            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-semibold text-[11px] transition-all"
                          >
                            01447 (JBP Special)
                          </button>
                          <button
                            type="button"
                            onClick={handleSearch}
                            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-semibold text-[11px] ml-auto flex items-center gap-1 transition-all"
                          >
                            <RotateCcw size={11} />
                            <span>{t('Retry')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (searchError) {
                    return (
                      <div className="mb-3 p-2.5 bg-red-50 text-red-700 text-xs rounded-xl flex items-center justify-between border border-red-200/80 animate-fadeIn">
                        <div className="flex items-center space-x-2">
                          <AlertCircle size={15} className="shrink-0" />
                          <span>{searchError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setSearchError(''); setSearchErrorCode(''); }}
                          className="text-red-500 hover:text-red-800 text-xs font-bold ml-2"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  }

                  return null;
                })()}

                {/* Form Inputs based on Selected Mode */}
                <form onSubmit={handleSearch} className="space-y-3">
                  
                  {/* A. PNR SEARCH MODE */}
                  {searchMode === 'pnr' && (
                    <div className="flex flex-col sm:flex-row items-center gap-2">
                      <div className="flex-1 w-full relative bg-[#FFFAFA] border border-[#EBD0D4] focus-within:border-[#C94C5A] rounded-xl p-2 sm:p-2.5 flex items-center gap-2.5 min-w-0 transition">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FCE8E8] border border-[#F1D9DC] flex items-center justify-center text-[#8F2638] shrink-0">
                          <Ticket size={17} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-[#94858A] block truncate">
                              {t('10-DIGIT RAILWAY PNR')}
                            </span>
                            <span className={`text-[10px] font-mono font-bold shrink-0 ml-1.5 ${pnr.length === 10 ? 'text-emerald-600' : 'text-[#94858A]'}`}>
                              {pnr.length}/10
                            </span>
                          </div>
                          <input
                            type="text"
                            maxLength={10}
                            value={pnr}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                              setPnr(val);
                            }}
                            placeholder={t('Enter 10-digit PNR (e.g. 24158421)')}
                            className="w-full text-xs sm:text-sm font-bold text-[#171219] bg-transparent focus:outline-none tracking-normal placeholder:text-[#94858A] placeholder:font-normal placeholder:text-[11.5px] xs:placeholder:text-xs sm:placeholder:text-sm"
                          />
                        </div>
                        {pnr.length === 10 && (
                          <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                            <Check size={12} strokeWidth={3} />
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={searchLoading || pnr.length !== 10}
                        className="w-full sm:w-auto px-5 sm:px-6 py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs sm:text-sm rounded-xl shadow-card hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 shrink-0 disabled:opacity-50 min-h-[46px] whitespace-normal text-center leading-snug"
                      >
                        {searchLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                            <span className="whitespace-normal leading-snug">{t('Verifying PNR...')}</span>
                          </>
                        ) : (
                          <>
                            <Search size={16} className="shrink-0" />
                            <span className="whitespace-normal leading-snug">{t('Verify PNR & Find Meals')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* B. TRAIN SEARCH MODE */}
                  {searchMode === 'train' && (
                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row items-center gap-2">
                        {/* Train Input with Autocomplete */}
                        <div className="flex-1 w-full relative min-w-0">
                          <div className="bg-[#FFFAFA] border border-[#EBD0D4] focus-within:border-[#C94C5A] rounded-xl p-2 sm:p-2.5 flex items-center gap-2.5 min-w-0 transition">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FCE8E8] border border-[#F1D9DC] flex items-center justify-center text-[#8F2638] shrink-0">
                              <Train size={17} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-[#94858A] block truncate">
                                {t('TRAIN NUMBER OR NAME')}
                              </span>
                              <input
                                type="text"
                                value={trainQuery}
                                onChange={(e) => handleTrainInputChange(e.target.value)}
                                onFocus={() => trainSuggestions.length > 0 && setShowTrainSuggestions(true)}
                                placeholder={t('Search train (e.g. 12952, Tejas Rajdhani)')}
                                className="w-full text-xs sm:text-sm font-bold text-[#171219] bg-transparent focus:outline-none placeholder:font-normal placeholder:text-[#94858A] placeholder:text-[11.5px] xs:placeholder:text-xs sm:placeholder:text-sm"
                              />
                            </div>
                          </div>

                          {/* Autocomplete Suggestions Dropdown */}
                          {showTrainSuggestions && trainSuggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-2xl shadow-card border border-[#F1D9DC] py-1.5 z-50 max-h-56 overflow-y-auto">
                              {trainSuggestions.map((tItem) => {
                                const num = tItem.trainNumber || tItem.train_no;
                                const name = tItem.trainName || tItem.train_name;
                                const from = tItem.sourceStation || tItem.from_stn_code || '';
                                const to = tItem.destinationStation || tItem.to_stn_code || '';
                                return (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => handleSelectTrainSuggestion(tItem)}
                                    className="w-full text-left px-3.5 py-2 hover:bg-[#FFF3F3] text-xs text-[#24151A] flex items-center justify-between transition"
                                  >
                                    <div>
                                      <span className="font-bold text-[#8F2638]">{num}</span>
                                      <span className="ml-2 font-semibold">{name}</span>
                                      {from && to && (
                                        <span className="block text-[10px] text-[#94858A] font-mono mt-0.5">
                                          {from} &rarr; {to}
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] font-bold text-[#8F2638] bg-[#FCE8E8] px-2 py-0.5 rounded-md">
                                      Select
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Journey Date Input */}
                        <div className="w-full sm:w-44 bg-[#FFFAFA] border border-[#EBD0D4] focus-within:border-[#C94C5A] rounded-xl p-2 sm:p-2.5 flex items-center gap-2 sm:gap-2.5 min-w-0 transition">
                          <Calendar size={17} className="text-[#8F2638] shrink-0" />
                          <div className="flex-1 min-w-0">
                            <span className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-[#94858A] block truncate">
                              {t('JOURNEY DATE')}
                            </span>
                            <input
                              type="date"
                              value={journeyDate}
                              onChange={(e) => setJourneyDate(e.target.value)}
                              className="w-full text-xs font-bold text-[#171219] bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={searchLoading || !trainQuery.trim()}
                          className="w-full sm:w-auto px-5 sm:px-6 py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs sm:text-sm rounded-xl shadow-card hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 shrink-0 disabled:opacity-50 min-h-[46px] whitespace-normal text-center leading-snug"
                        >
                          {searchLoading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                              <span className="whitespace-normal leading-snug">{t('Fetching Schedule...')}</span>
                            </>
                          ) : (
                            <>
                              <Search size={16} className="shrink-0" />
                              <span className="whitespace-normal leading-snug">{t('Find Meals')}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Route Station Selectors if route is loaded */}
                      {trainRoute.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 animate-fadeIn">
                          <div className="bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl px-3 py-1.5 flex items-center justify-between text-xs">
                            <span className="text-[10px] font-bold text-[#66565A] uppercase">{t('Boarding')}:</span>
                            <select
                              value={boardingStation}
                              onChange={(e) => setBoardingStation(e.target.value)}
                              className="bg-transparent font-bold text-[#24151A] text-xs focus:outline-none max-w-[200px]"
                            >
                              {trainRoute.map((stn, idx) => {
                                const code = stn.stnCode || stn.stationCode;
                                const name = stn.stnName || stn.stationName || code;
                                return <option key={code + idx} value={code}>{code} - {name}</option>;
                              })}
                            </select>
                          </div>

                          <div className="bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl px-3 py-1.5 flex items-center justify-between text-xs">
                            <span className="text-[10px] font-bold text-[#66565A] uppercase">{t('Destination')}:</span>
                            <select
                              value={destinationStation}
                              onChange={(e) => setDestinationStation(e.target.value)}
                              className="bg-transparent font-bold text-[#24151A] text-xs focus:outline-none max-w-[200px]"
                            >
                              {trainRoute.map((stn, idx) => {
                                const code = stn.stnCode || stn.stationCode;
                                const name = stn.stnName || stn.stationName || code;
                                return <option key={code + idx} value={code}>{code} - {name}</option>;
                              })}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* C. STATION SEARCH MODE */}
                  {searchMode === 'station' && (
                    <div className="flex flex-col sm:flex-row items-center gap-2">
                      <div className="flex-1 w-full relative min-w-0">
                        <div className="bg-[#FFFAFA] border border-[#EBD0D4] focus-within:border-[#C94C5A] rounded-xl p-2 sm:p-2.5 flex items-center gap-2.5 min-w-0 transition">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FCE8E8] border border-[#F1D9DC] flex items-center justify-center text-[#8F2638] shrink-0">
                            <MapPin size={17} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-[#94858A] block truncate">
                              {t('DELIVERY STATION / JUNCTION')}
                            </span>
                            <input
                              type="text"
                              value={stationQuery}
                              onChange={(e) => handleStationInputChange(e.target.value)}
                              onFocus={() => setShowStationDropdown(true)}
                              placeholder={t('Search station (e.g. Bhopal, NDLS, Kota)')}
                              className="w-full text-xs sm:text-sm font-bold text-[#171219] bg-transparent focus:outline-none placeholder:font-normal placeholder:text-[#94858A] placeholder:text-[11.5px] xs:placeholder:text-xs sm:placeholder:text-sm"
                            />
                          </div>
                          <ChevronDown size={14} className="text-[#94858A] shrink-0" />
                        </div>

                        {/* Station Dropdown Menu */}
                        {showStationDropdown && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-2xl shadow-card border border-[#F1D9DC] py-1.5 z-50 max-h-56 overflow-y-auto">
                            {(stationSuggestions.length > 0 ? stationSuggestions : POPULAR_EXPLORE_STATIONS).map((stn) => {
                              const sCode = stn.stationCode || stn.code;
                              const sName = stn.stationName || stn.name || sCode;
                              return (
                                <button
                                  key={sCode}
                                  type="button"
                                  onClick={() => handleSelectStationSuggestion(stn)}
                                  className="w-full text-left px-3.5 py-2 hover:bg-[#FFF3F3] text-xs text-[#24151A] flex items-center justify-between transition"
                                >
                                  <div>
                                    <span className="font-bold text-[#8F2638]">{sCode}</span>
                                    <span className="ml-2 font-semibold">{sName}</span>
                                  </div>
                                  {selectedStation?.code === sCode && <Check size={14} className="text-[#C94C5A]" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={searchLoading}
                        className="w-full sm:w-auto px-5 sm:px-6 py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs sm:text-sm rounded-xl shadow-card hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 shrink-0 min-h-[46px] whitespace-normal text-center leading-snug"
                      >
                        <Search size={16} className="shrink-0" />
                        <span className="whitespace-normal leading-snug">{t('Explore Station Kitchens')}</span>
                      </button>
                    </div>
                  )}

                  {/* Optional Dietary Filter Pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F1D9DC]">
                    <span className="text-[11px] font-bold text-[#94858A] uppercase tracking-wider mr-1 shrink-0">
                      {t('Dietary Preference')}:
                    </span>
                    {[
                      { id: 'PURE_SATVIK', label: '100% Pure Satvik (Zero Root Veg)' },
                      { id: 'NO_ONION_GARLIC', label: 'No Onion & Garlic' },
                      { id: 'ALL_SATVIK', label: 'All Ahimsa Certified' }
                    ].map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDietaryFilter(d.id)}
                        className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition duration-200 flex items-center gap-1.5 leading-snug whitespace-normal text-left border ${
                          dietaryFilter === d.id
                            ? 'bg-[#8F2638] text-white border-[#8F2638] shadow-2xs'
                            : 'bg-[#FCE8E8]/70 text-[#8F2638] border-[#F1D9DC] hover:bg-[#F8D7DA]'
                        }`}
                      >
                        {dietaryFilter === d.id && <Check size={11} strokeWidth={3} className="shrink-0" />}
                        <span className="whitespace-normal leading-snug">{t(d.label)}</span>
                      </button>
                    ))}
                  </div>
                </form>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-2.5 sm:gap-3 pt-2 w-full">
                <Link
                  to="/explore"
                  className="w-full xs:w-auto justify-center px-6 py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs sm:text-sm shadow-card hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center gap-2"
                >
                  <span>{t('Explore Pure Jain Meals')}</span>
                  <ArrowRight size={15} />
                </Link>

                <a
                  href="#how-it-works"
                  className="w-full xs:w-auto justify-center px-6 py-3.5 rounded-xl bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] font-semibold text-xs sm:text-sm border border-[#F1D9DC] shadow-2xs hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center gap-2"
                >
                  <Play size={13} className="fill-[#8F2638] text-[#8F2638]" />
                  <span>See how it works</span>
                </a>
              </div>

              {/* 4 Trust Badges Row */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-[#66565A]">
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#C94C5A]" strokeWidth={3} />
                  <span>Verified Jain kitchens</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#C94C5A]" strokeWidth={3} />
                  <span>100% Satvik certified</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check size={14} className="text-[#C94C5A]" strokeWidth={3} />
                  <span>₹0 hidden charges</span>
                </div>
                <div className="flex items-center gap-1.5 text-amber-600 font-bold">
                  <span>★ 4.9 rated (50k+ Yatris)</span>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols) - Smartphone Mockup with Pure Jain Food & Railway Symbols */}
            <div className="lg:col-span-5 relative flex justify-center py-4 w-full max-w-full overflow-hidden sm:overflow-visible">
              {/* Background Watermark Illustrations (Subtle Rose) */}
              {/* Heritage Indian Railways Express Locomotive / Station Watermark */}
              <div className="hidden lg:block absolute -left-14 sm:-left-20 top-[30%] text-[#E8A0A8]/45 pointer-events-none select-none">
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
              <div className="hidden lg:block absolute -left-20 top-[54%] text-[#E8A0A8]/40 select-none pointer-events-none">
                <svg width="120" height="50" viewBox="0 0 120 50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M0 22 C30 22, 45 10, 60 25 C75 40, 90 22, 120 22" />
                  <path d="M0 28 C30 28, 45 16, 60 31 C75 46, 90 28, 120 28" strokeDasharray="4 4" />
                  <circle cx="20" cy="22" r="3" fill="currentColor" />
                  <circle cx="60" cy="25" r="4" fill="currentColor" />
                  <circle cx="100" cy="22" r="3" fill="currentColor" />
                </svg>
              </div>

              {/* Large Indian Rupee watermark */}
              <div className="hidden lg:block absolute -right-8 top-[46%] text-[#E8A0A8]/35 text-9xl font-sans font-bold select-none pointer-events-none">
                ₹
              </div>

              {/* Pure Satvik Thali Cloche & Tamper-Proof Seal / Meal E-Receipt watermark */}
              <div className="hidden lg:block absolute -right-14 top-[32%] text-[#E8A0A8]/45 pointer-events-none select-none">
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
              <div className="hidden lg:block absolute -right-12 bottom-[14%] text-[#E8A0A8]/40 pointer-events-none select-none">
                <svg width="75" height="75" viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="12" y="16" width="46" height="44" rx="4" />
                  <line x1="12" y1="26" x2="58" y2="26" strokeWidth="1.5" />
                  <line x1="22" y1="12" x2="22" y2="18" strokeWidth="2" />
                  <line x1="48" y1="12" x2="48" y2="18" strokeWidth="2" />
                  <circle cx="35" cy="42" r="9" strokeWidth="1.5" />
                  <polyline points="35,37 35,42 40,42" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>

              {/* Left Frosted Carousel Navigation Arrow */}
              <button
                type="button"
                onClick={() => setPhoneSlide(phoneSlide === 0 ? 1 : 0)}
                className="absolute left-1 sm:-left-9 lg:-left-12 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-11 sm:h-11 bg-[#651B2B]/65 hover:bg-[#8F2638] text-white rounded-full flex items-center justify-center shadow-lg backdrop-blur-md z-30 transition-all duration-200 hover:scale-105 active:scale-95"
                title="Previous slide"
                aria-label="Previous slide"
              >
                <ChevronLeft size={18} strokeWidth={2.5} />
              </button>

              {/* Right Frosted Carousel Navigation Arrow */}
              <button
                type="button"
                onClick={() => setPhoneSlide(phoneSlide === 0 ? 1 : 0)}
                className="absolute right-1 sm:-right-9 lg:-right-12 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-11 sm:h-11 bg-[#651B2B]/65 hover:bg-[#8F2638] text-white rounded-full flex items-center justify-center shadow-lg backdrop-blur-md z-30 transition-all duration-200 hover:scale-105 active:scale-95"
                title="Next slide"
                aria-label="Next slide"
              >
                <ChevronRight size={18} strokeWidth={2.5} />
              </button>

              {/* Floating Angled Ribbons (100% Purity Certified & Berth Delivery Receipt) */}
              <div className="hidden sm:block absolute -right-4 sm:-right-8 lg:-right-10 top-[72px] z-30">
                <div className="qureo-ribbon-badge">
                  <span>100% Purity Certified</span>
                </div>
              </div>

              <div className="hidden sm:block absolute -right-5 sm:-right-9 lg:-right-12 top-[152px] z-30">
                <div className="qureo-ribbon-badge">
                  <span>Berth Delivery Receipt</span>
                </div>
              </div>

              {/* The Realistic Smartphone Mockup */}
              <div className="w-full max-w-[270px] xs:max-w-[295px] sm:max-w-[325px] bg-[#171219] rounded-[40px] sm:rounded-[48px] p-2 sm:p-2.5 phone-mockup-frame relative z-10 shadow-[0_30px_70px_-15px_rgba(101,27,43,0.28)]">
                {/* Screen Container */}
                <div className="bg-[#FFFAFA] rounded-[40px] overflow-hidden p-3.5 space-y-2.5 text-[11px] text-[#66565A] border border-[#F1D9DC] min-h-[520px] flex flex-col justify-between">
                  {/* Top Notch Area */}
                  <div>
                    {/* Dynamic Island Notch */}
                    <div className="w-20 h-4 bg-[#171219] rounded-full mx-auto mb-1 flex items-center justify-end px-2">
                      <div className="w-2 h-2 rounded-full bg-[#24151A]" />
                    </div>

                    {/* SLIDE 0: Family Journey & Meal Overview (Pure Jain Food & Railway) */}
                    {phoneSlide === 0 && (
                      <div className="space-y-2.5 animate-fadeIn">
                        {/* Header inside Phone */}
                        <div className="flex items-center justify-between pt-0.5">
                          <div className="text-left">
                            <h4 className="font-extrabold text-xs text-[#24151A] leading-tight">
                              Hello, Rahul 👋
                            </h4>
                            <p className="text-[9px] text-[#94858A] font-medium">
                              Train 12952 • Family Meal Overview
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="relative p-1 rounded-full text-[#66565A] hover:bg-[#FCE8E8]/60 transition">
                              <Bell size={14} />
                              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#C94C5A] rounded-full" />
                            </div>
                            <div className="w-6 h-6 rounded-lg bg-[#C94C5A] text-white flex items-center justify-center shadow-xs">
                              <Plus size={13} />
                            </div>
                          </div>
                        </div>

                        {/* Avatars Row - Family Passengers at Seats */}
                        <div className="flex items-center justify-between text-center pt-1 px-1">
                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-[#FCE8E8] border border-[#E8A0A8] flex items-center justify-center font-bold text-xs text-[#8F2638] overflow-hidden shadow-2xs">
                              <img src="/images/zero-onion.jpg" alt="Rahul" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-[#24151A] mt-1 leading-none">Rahul</span>
                            <span className="text-[7.5px] font-bold text-[#8F2638] bg-[#FCE8E8] px-1 rounded mt-0.5">Seat 34</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-[#F8D7DA] border border-[#E8A0A8] flex items-center justify-center font-bold text-xs text-[#8F2638] overflow-hidden shadow-2xs">
                              <img src="/images/zero-garlic.jpg" alt="Priya" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-[#24151A] mt-1 leading-none">Priya</span>
                            <span className="text-[7.5px] text-[#94858A] mt-0.5">Seat 35</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-xs text-emerald-700 overflow-hidden shadow-2xs">
                              <img src="/images/no-root-veg.jpg" alt="Harsh" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-[#24151A] mt-1 leading-none">Harsh</span>
                            <span className="text-[7.5px] text-[#94858A] mt-0.5">Seat 36</span>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center font-bold text-xs text-amber-700 overflow-hidden shadow-2xs">
                              <img src="/images/train-delivery.jpg" alt="Anaya" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[9px] font-bold text-[#24151A] mt-1 leading-none">Anaya</span>
                            <span className="text-[7.5px] text-[#94858A] mt-0.5">Seat 37</span>
                          </div>

                          <div className="flex flex-col items-center cursor-pointer group" onClick={() => setPhoneSlide(1)}>
                            <div className="w-9 h-9 rounded-full border border-dashed border-[#EBD0D4] flex items-center justify-center text-[#94858A] group-hover:border-[#C94C5A] group-hover:text-[#C94C5A] transition">
                              <Plus size={14} />
                            </div>
                            <span className="text-[8px] font-medium text-[#94858A] mt-1 leading-none">+ Add Seat</span>
                          </div>
                        </div>

                        {/* Journey Meal Summary (3 cards) */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-[#24151A]">Journey Meal Summary</span>
                            <button onClick={() => setPhoneSlide(1)} className="text-[8.5px] font-bold text-[#8F2638] hover:underline">View All →</button>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div className="bg-white rounded-xl p-1.5 border border-[#F1D9DC] shadow-2xs">
                              <div className="flex items-center justify-center text-[#C94C5A] mb-0.5">
                                <Train size={11} />
                              </div>
                              <span className="text-xs font-black text-[#24151A] block font-mono">2</span>
                              <span className="text-[7.5px] text-[#4A3A3E] font-bold block leading-tight">Upcoming</span>
                              <span className="text-[7px] text-[#94858A]">Bhopal, Itarsi</span>
                            </div>

                            <div className="bg-white rounded-xl p-1.5 border border-[#F1D9DC] shadow-2xs">
                              <div className="flex items-center justify-center text-[#8F2638] mb-0.5">
                                <UtensilsCrossed size={11} />
                              </div>
                              <span className="text-xs font-black text-[#24151A] block font-mono">3</span>
                              <span className="text-[7.5px] text-[#4A3A3E] font-bold block leading-tight">Pure Thalis</span>
                              <span className="text-[7px] text-[#94858A]">Cooking Fresh</span>
                            </div>

                            <div className="bg-white rounded-xl p-1.5 border border-[#F1D9DC] shadow-2xs">
                              <div className="flex items-center justify-center text-emerald-600 mb-0.5">
                                <ShieldCheck size={11} />
                              </div>
                              <span className="text-xs font-black text-[#24151A] block font-mono">100%</span>
                              <span className="text-[7.5px] text-[#4A3A3E] font-bold block leading-tight">Satvik Diet</span>
                              <span className="text-[7px] text-emerald-600 font-bold">Zero Roots</span>
                            </div>
                          </div>
                        </div>

                        {/* Total Family Expenses Card with Rose-Burgundy 4-Color Donut Chart */}
                        <div className="bg-white rounded-2xl p-2.5 border border-[#F1D9DC] shadow-2xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[10px] text-[#24151A]">Total Family Meal Expenses</span>
                            <span className="text-[8px] font-bold text-[#8F2638] bg-[#FCE8E8] border border-[#F1D9DC] px-1.5 py-0.5 rounded flex items-center gap-0.5">
                              <span>This Journey</span>
                              <ChevronDown size={10} />
                            </span>
                          </div>

                          <div className="grid grid-cols-12 gap-2 items-center">
                            {/* Left Amount & Donut Chart */}
                            <div className="col-span-5 text-left flex flex-col items-start justify-center">
                              <div className="flex items-baseline gap-1">
                                <span className="font-mono font-black text-sm text-[#24151A]">₹1,450</span>
                              </div>
                              <span className="text-[8px] text-[#94858A] leading-tight">Total Spent</span>
                              <span className="text-[7px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded mt-0.5">
                                ✓ Sealed at Berth
                              </span>

                              {/* SVG Donut Chart */}
                              <div className="mt-1.5">
                                <svg width="48" height="48" viewBox="0 0 40 40" className="transform -rotate-90">
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#FCE8E8" strokeWidth="5" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#8F2638" strokeWidth="5" strokeDasharray="30 58" strokeDashoffset="0" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#C94C5A" strokeWidth="5" strokeDasharray="25 63" strokeDashoffset="-30" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#E8A0A8" strokeWidth="5" strokeDasharray="18 70" strokeDashoffset="-55" />
                                  <circle cx="20" cy="20" r="14" fill="transparent" stroke="#D97706" strokeWidth="5" strokeDasharray="15 73" strokeDashoffset="-73" />
                                </svg>
                              </div>
                            </div>

                            {/* Right Breakdown Legend */}
                            <div className="col-span-7 space-y-1 text-[8px] border-l border-[#F1D9DC] pl-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#8F2638]" />
                                  <span className="text-[#66565A]">Royal Jain Thalis</span>
                                </div>
                                <span className="font-mono font-bold text-[#24151A]">₹650</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#C94C5A]" />
                                  <span className="text-[#66565A]">Satvik Combos</span>
                                </div>
                                <span className="font-mono font-bold text-[#24151A]">₹450</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#E8A0A8]" />
                                  <span className="text-[#66565A]">Travel Snacks</span>
                                </div>
                                <span className="font-mono font-bold text-[#24151A]">₹200</span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                                  <span className="text-[#66565A]">Pure Sweets</span>
                                </div>
                                <span className="font-mono font-bold text-[#24151A]">₹150</span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-[#F1D9DC] text-center">
                            <button onClick={() => setPhoneSlide(1)} className="text-[8px] font-bold text-[#8F2638] hover:underline block w-full text-center">
                              View Meal & Purity Receipt →
                            </button>
                          </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="space-y-1">
                          <span className="font-bold text-[9px] text-[#24151A] block text-left">Quick Actions</span>
                          <div className="grid grid-cols-4 gap-1 text-center">
                            <div className="p-1 rounded-xl bg-white border border-[#F1D9DC] shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center mb-0.5">
                                <UtensilsCrossed size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-[#24151A] leading-tight">Add Meal</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-[#F1D9DC] shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-[#FFF3F3] text-[#C94C5A] flex items-center justify-center mb-0.5">
                                <Train size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-[#24151A] leading-tight">Track Train</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-[#F1D9DC] shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-0.5">
                                <MapPin size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-[#24151A] leading-tight">Seat Berth</span>
                            </div>

                            <div className="p-1 rounded-xl bg-white border border-[#F1D9DC] shadow-2xs flex flex-col items-center">
                              <div className="w-5 h-5 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-0.5">
                                <ShieldCheck size={10} />
                              </div>
                              <span className="text-[7.5px] font-medium text-[#24151A] leading-tight">Purity Live</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SLIDE 1: Pavitra Jain Meal Cost Estimate & Part Payment */}
                    {phoneSlide === 1 && (
                      <div className="space-y-2 text-[10px] text-[#66565A] animate-fadeIn text-left">
                        {/* Screen Top Nav inside Phone */}
                        <div className="flex items-center justify-between text-[#24151A] pt-0.5">
                          <button onClick={() => setPhoneSlide(0)} className="p-0.5 hover:bg-[#FCE8E8] rounded">
                            <ChevronLeft size={14} />
                          </button>
                          <div className="flex items-center gap-1">
                            <div className="w-4 h-4 rounded-full bg-[#C94C5A] text-white flex items-center justify-center text-[8px] font-bold">
                              P
                            </div>
                            <span className="font-bold text-[11px] text-[#24151A] font-display">Pavitra Jain Meals</span>
                          </div>
                          <Bell size={13} className="text-[#66565A]" />
                        </div>

                        {/* Estimate Header */}
                        <div className="bg-white rounded-2xl p-2 border border-[#F1D9DC] shadow-2xs">
                          <div className="flex items-start justify-between">
                            <div className="text-left">
                              <span className="text-[8px] font-bold text-emerald-600 flex items-center gap-0.5">
                                <CheckCircle2 size={9} />
                                <span>Verified Satvik Kitchen</span>
                              </span>
                              <h4 className="font-extrabold text-[11px] text-[#24151A] leading-tight mt-0.5">
                                Royal Jain Thali Box (Vande Bharat & Exp)
                              </h4>
                              <p className="text-[7.5px] text-[#94858A] mt-0.5">
                                Kitchen: Rao Jain Rasoi • FSSAI: Satvik Certified
                              </p>
                            </div>
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#FFF3F3] shrink-0 border border-[#F1D9DC]">
                              <img src="/logo.jpg" alt="Kitchen" className="w-full h-full object-cover" />
                            </div>
                          </div>
                        </div>

                        {/* Floating QUOTATION PDF READY Card */}
                        <div className="bg-white rounded-2xl p-2 border border-[#F1D9DC] shadow-md space-y-1.5 -mt-1 relative z-20">
                          <div className="flex items-center gap-1.5 text-[#8F2638] font-bold text-[9px]">
                            <FileText size={12} className="text-[#C94C5A]" />
                            <span className="uppercase tracking-wider">OFFICIAL JAIN MEAL QUOTATION</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <Link
                              to="/explore"
                              className="py-1 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-[9px] rounded-lg text-center flex items-center justify-center gap-1 shadow-xs transition"
                            >
                              <Eye size={10} />
                              <span>View Menu</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => alert('Downloading official Jain Meal Quotation & Purity Certificate...')}
                              className="py-1 bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] border border-[#F1D9DC] font-bold text-[9px] rounded-lg text-center flex items-center justify-center gap-1 shadow-2xs transition"
                            >
                              <Download size={10} />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>

                        {/* Cost Breakdown Table */}
                        <div className="bg-white rounded-2xl p-2 border border-[#F1D9DC] shadow-2xs space-y-1 text-[8.5px]">
                          <span className="font-bold text-[8px] uppercase tracking-wider text-[#94858A] block text-left">
                            SATVIK MEAL BREAKDOWN
                          </span>
                          <div className="flex justify-between text-[#66565A]">
                            <span>Royal Shuddh Jain Thali (2)</span>
                            <span className="font-mono font-bold text-[#24151A]">₹560</span>
                          </div>
                          <div className="flex justify-between text-[#66565A]">
                            <span>Satvik Paneer Masala & Rotis</span>
                            <span className="font-mono font-bold text-[#24151A]">₹240</span>
                          </div>
                          <div className="flex justify-between text-[#66565A]">
                            <span>Steamed Basmati Rice & Dal Fry</span>
                            <span className="font-mono font-bold text-[#24151A]">₹180</span>
                          </div>
                          <div className="flex justify-between text-[#66565A]">
                            <span>Pure Ghee Jalebi (4 pcs)</span>
                            <span className="font-mono font-bold text-[#24151A]">₹120</span>
                          </div>
                          <div className="flex justify-between text-[#66565A]">
                            <span>Eco Packaging & Berth Delivery</span>
                            <span className="font-mono font-bold text-[#24151A]">₹40</span>
                          </div>
                          <div className="pt-0.5 border-t border-[#F1D9DC] flex justify-between font-bold text-[#24151A]">
                            <span>Subtotal</span>
                            <span className="font-mono">₹1,140</span>
                          </div>
                          <div className="flex justify-between text-emerald-600 font-bold">
                            <span>Yatri Discount</span>
                            <span className="font-mono">-₹140</span>
                          </div>
                          <div className="pt-0.5 border-t border-[#F1D9DC] flex justify-between font-extrabold text-[#24151A]">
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

                        {/* Deep Burgundy Bar: Net Pay */}
                        <div className="bg-gradient-to-r from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold shadow-sm">
                          <span className="text-[9px] tracking-wide">Net Pay</span>
                          <span className="font-mono font-black text-xs text-white">₹1,000</span>
                        </div>

                        {/* Choose How Much To Pay & Part Payment */}
                        <div className="bg-white rounded-xl p-2 border border-[#F1D9DC] shadow-2xs space-y-1 relative">
                          <div className="flex items-center justify-between text-[8px] font-bold text-[#24151A]">
                            <span>CHOOSE HOW MUCH TO PAY</span>
                            <span className="text-[#94858A]">Less ∧</span>
                          </div>
                          <label className="flex items-center gap-1.5 text-[8px] text-[#66565A] cursor-pointer">
                            <input type="radio" name="payOption" defaultChecked className="accent-[#C94C5A]" />
                            <span>₹1,000 (Pay full amount online)</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-[8px] text-[#66565A] cursor-pointer">
                            <input type="radio" name="payOption" className="accent-[#C94C5A]" />
                            <span>₹500 (Pay half now, balance at berth)</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-[8px] text-[#66565A] cursor-pointer">
                            <input type="radio" name="payOption" className="accent-[#C94C5A]" />
                            <span>Cash on Delivery (Pay to delivery runner)</span>
                          </label>

                          {/* Floating Part Payment Badge */}
                          <div className="absolute -right-2 -bottom-2 bg-[#FCE8E8] border border-[#E8A0A8] text-[#8F2638] text-[8px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                            Part Payment
                          </div>
                        </div>

                        {/* Proceed to Order Button */}
                        <Link
                          to="/explore"
                          className="w-full py-2 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-[10px] rounded-xl text-center block shadow-xs transition"
                        >
                          Proceed to Order Meal ₹1,000
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Bottom Tab Bar & Dots Area */}
                  <div>
                    {/* Bottom Tab Bar inside Phone (Pure Jain Food & Railway Tabs) */}
                    <div className="pt-1.5 border-t border-[#F1D9DC] flex items-center justify-around text-[#94858A] text-[8px]">
                      <div className="flex flex-col items-center text-[#8F2638] font-bold">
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
                        className={`transition-all duration-200 ${phoneSlide === 0 ? 'w-5 h-1.5 bg-[#C94C5A] rounded-full' : 'w-1.5 h-1.5 bg-[#F8D7DA] rounded-full hover:bg-[#E8A0A8]'}`}
                        title="Slide 1: Overview"
                      />
                      <button
                        type="button"
                        onClick={() => setPhoneSlide(1)}
                        className={`transition-all duration-200 ${phoneSlide === 1 ? 'w-5 h-1.5 bg-[#C94C5A] rounded-full' : 'w-1.5 h-1.5 bg-[#F8D7DA] rounded-full hover:bg-[#E8A0A8]'}`}
                        title="Slide 2: Cost Estimate"
                      />
                      <button
                        type="button"
                        onClick={() => setPhoneSlide(0)}
                        className="w-1.5 h-1.5 bg-[#F8D7DA] rounded-full hover:bg-[#E8A0A8] transition-all duration-200"
                        title="Slide 3"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* PHASE 3 & 4: AUTOMATIC ELIGIBLE DELIVERY STATIONS DISCOVERY */}
          {confirmedJourney && (
            <div id="eligible-delivery-stations" className="mt-8 bg-white rounded-2xl p-5 sm:p-7 border border-[#F1D9DC] shadow-card space-y-5 animate-fadeIn">
              
              {/* Confirmed Journey Summary Banner */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFF3F3] border border-[#F1D9DC] rounded-2xl p-4">
                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-[#8F2638] px-2.5 py-0.5 bg-[#FCE8E8] rounded-full uppercase">
                      {t('Confirmed Railway Journey')}
                    </span>
                    {confirmedJourney.chartStatus && (
                      <span className="text-[10px] font-mono font-bold text-emerald-800 px-2 py-0.5 bg-emerald-100 rounded-full uppercase">
                        {confirmedJourney.chartStatus.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>

                  <h3 className="font-black text-base sm:text-lg text-[#24151A] flex items-center gap-2">
                    <Train size={18} className="text-[#8F2638]" />
                    <span>{confirmedJourney.trainNumber} - {confirmedJourney.trainName}</span>
                  </h3>

                  <p className="text-xs text-[#66565A] font-medium">
                    {t('Route')}: <span className="font-bold text-[#24151A]">{confirmedJourney.boardingStation}</span> &rarr; <span className="font-bold text-[#24151A]">{confirmedJourney.destinationStation}</span> • {t('Journey Date')}: <span className="font-semibold text-[#24151A]">{confirmedJourney.journeyDate}</span> • {t('Coach')}: <span className="font-bold text-[#8F2638]">{confirmedJourney.coach}</span>, {t('Seat')}: <span className="font-bold text-[#8F2638]">{confirmedJourney.seat}</span> ({confirmedJourney.passengerName})
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start md:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setJourneyCandidate(confirmedJourney);
                      setEditableCoach(confirmedJourney.coach || 'B2');
                      setEditableSeat(confirmedJourney.seat || '34');
                      setEditablePassengerName(confirmedJourney.passengerName || 'Passenger');
                      setShowConfirmModal(true);
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#8F2638] bg-[#FCE8E8] border border-[#F1D9DC] hover:bg-[#F8D7DA] transition"
                  >
                    {t('Edit Journey / Seat')}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetJourney}
                    className="px-3 py-2 rounded-xl text-xs font-bold text-[#C94C5A] hover:bg-[#FCE8E8] transition flex items-center gap-1"
                  >
                    <RotateCcw size={13} />
                    <span>{t('Change')}</span>
                  </button>
                </div>
              </div>

              {/* Station Discovery Heading */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-left">
                <div>
                  <h4 className="font-black text-base sm:text-lg text-[#24151A]">
                    {t('Eligible Railway Delivery Stations on Your Route')}
                  </h4>
                  <p className="text-xs text-[#66565A] mt-0.5">
                    {t('Only stations with certified Jain kitchens and verified delivery feasibility are shown below:')}
                  </p>
                </div>

                {isDiscoveringStations && (
                  <div className="flex items-center gap-2 text-xs font-bold text-[#8F2638] mt-2 sm:mt-0">
                    <div className="w-3.5 h-3.5 border-2 border-[#C94C5A] border-t-transparent rounded-full animate-spin" />
                    <span>{t('Checking Live Train & Kitchen Feasibility...')}</span>
                  </div>
                )}
              </div>

              {/* Stations Grid */}
              {eligibleStations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {eligibleStations.map((stn) => {
                    const feas = stn.feasibility || {};
                    const isFeasible = feas.isFeasible !== false;

                    let badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    if (feas.status === 'LIMITED') badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
                    else if (feas.status === 'INFEASIBLE_TIME') badgeColor = 'bg-red-50 text-red-700 border-red-200';
                    else if (feas.status === 'KITCHEN_CLOSED') badgeColor = 'bg-[#FFF3F3] text-[#66565A] border-[#F1D9DC]';

                    return (
                      <div
                        key={stn.stationCode}
                        className={`rounded-2xl border p-4 text-left transition duration-200 flex flex-col justify-between ${
                          isFeasible 
                            ? 'bg-white border-[#F1D9DC] hover:border-[#E8A0A8] hover:shadow-card-hover' 
                            : 'bg-[#FFFAFA] border-[#F1D9DC] opacity-90'
                        }`}
                      >
                        <div className="space-y-2.5">
                          {/* Station Header */}
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-mono font-black text-base text-[#24151A]">
                                {stn.stationCode}
                              </span>
                              <h5 className="text-xs font-bold text-[#66565A] truncate max-w-[180px]">
                                {stn.stationName}
                              </h5>
                            </div>

                            <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-lg border ${badgeColor}`}>
                              {t(feas.label || 'Available for Ordering')}
                            </span>
                          </div>

                          {/* Timings & Halt */}
                          <div className="bg-[#FFF3F3] rounded-xl p-2.5 text-[11px] grid grid-cols-2 gap-2 text-[#66565A] font-medium border border-[#F1D9DC]">
                            <div>
                              <span className="text-[#94858A] block text-[9.5px] uppercase">{t('Expected Arrival')}</span>
                              <span className="font-bold text-[#24151A]">{stn.expectedArrival || stn.scheduledArrival}</span>
                            </div>
                            <div>
                              <span className="text-[#94858A] block text-[9.5px] uppercase">{t('Halt Duration')}</span>
                              <span className="font-bold text-[#24151A]">{stn.haltDurationMinutes || 2} {t('minutes')}</span>
                            </div>
                          </div>

                          {/* Kitchen Coverage */}
                          <div className="flex items-center justify-between text-xs text-[#66565A]">
                            <span className="flex items-center gap-1 font-semibold">
                              <ChefHat size={14} className="text-[#C94C5A]" />
                              <span>{stn.availableVendorsCount} {t('Jain Kitchen(s)')}</span>
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700">
                              {stn.availableDishesCount || 10}+ {t('pure dishes')}
                            </span>
                          </div>
                        </div>

                        {/* Action Button */}
                        <div className="mt-4 pt-3 border-t border-[#F1D9DC]">
                          {isFeasible ? (
                            <button
                              type="button"
                              onClick={() => handleSelectDeliveryStation(stn)}
                              className="w-full py-2.5 bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold rounded-xl shadow-xs hover:-translate-y-0.5 transition flex items-center justify-center gap-1.5"
                            >
                              <span>{t('Order Food at')} {stn.stationCode}</span>
                              <ArrowRight size={13} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="w-full py-2 bg-[#FFF3F3] text-[#94858A] text-xs font-semibold rounded-xl cursor-not-allowed text-center"
                            >
                              {t(feas.label || 'Ordering Infeasible')}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] text-center space-y-2">
                  <Compass size={28} className="mx-auto text-[#94858A]" />
                  <p className="text-xs font-bold text-[#24151A]">
                    {t('No eligible delivery stations found along this route section.')}
                  </p>
                  <p className="text-[11px] text-[#66565A] max-w-md mx-auto">
                    {t('We currently serve major junctions including Bhopal (BPL), Itarsi (ET), Kota (KOTA), New Delhi (NDLS), and Ahmedabad (ADI). Try selecting an overlapping station.')}
                  </p>
                </div>
              )}
            </div>
          )}

      {/* PHASE 2: JOURNEY CONFIRMATION MODAL */}
      {showConfirmModal && journeyCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171219]/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#F1D9DC] space-y-5 text-left relative max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#F1D9DC]">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center">
                  <Train size={18} />
                </div>
                <div>
                  <h3 className="font-black text-base text-[#24151A]">
                    {t('Confirm Your Railway Journey')}
                  </h3>
                  <p className="text-[11px] text-[#66565A]">
                    {t('Verify your train and seat before finding eligible kitchens')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="w-8 h-8 rounded-full bg-[#FFF3F3] hover:bg-[#FCE8E8] flex items-center justify-center text-[#66565A] transition"
              >
                <X size={15} />
              </button>
            </div>

            {/* Train & Journey Card */}
            <div className="bg-[#FFF3F3] border border-[#F1D9DC] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#8F2638] uppercase block">
                    {journeyCandidate.trainNumber}
                  </span>
                  <h4 className="font-extrabold text-sm text-[#24151A]">
                    {journeyCandidate.trainName}
                  </h4>
                </div>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800">
                  {journeyCandidate.chartStatus ? journeyCandidate.chartStatus.replace(/_/g, ' ') : 'VERIFIED'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#F1D9DC]">
                <div>
                  <span className="text-[9.5px] text-[#94858A] font-semibold uppercase">{t('Route')}:</span>
                  <p className="font-bold text-[#24151A]">{journeyCandidate.boardingStation} &rarr; {journeyCandidate.destinationStation}</p>
                </div>
                <div>
                  <span className="text-[9.5px] text-[#94858A] font-semibold uppercase">{t('Journey Date')}:</span>
                  <p className="font-bold text-[#24151A]">{journeyCandidate.journeyDate}</p>
                </div>
              </div>
            </div>

            {/* Passenger Selection (if multiple) */}
            {journeyCandidate.passengers && journeyCandidate.passengers.length > 1 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#24151A] block">
                  {t('Select Passenger for Seat Delivery')}:
                </label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {journeyCandidate.passengers.map((p, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setSelectedPassengerIndex(idx);
                        setEditableCoach(p.coach || journeyCandidate.coach || 'B2');
                        setEditableSeat(p.berth || journeyCandidate.seat || '34');
                        setEditablePassengerName(p.name || `Passenger ${idx + 1}`);
                      }}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition ${
                        selectedPassengerIndex === idx
                          ? 'bg-[#FCE8E8]/80 border-[#C94C5A] font-bold text-[#651B2B]'
                          : 'bg-white border-[#F1D9DC] text-[#66565A] hover:bg-[#FFF3F3]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <User size={14} className={selectedPassengerIndex === idx ? 'text-[#C94C5A]' : 'text-[#94858A]'} />
                        <span>{p.name || `Passenger ${idx + 1}`}</span>
                        {p.currentStatus && (
                          <span className="text-[10px] text-[#94858A] font-mono">({p.currentStatus})</span>
                        )}
                      </div>
                      <span className="font-mono text-xs">
                        Coach: {p.coach || 'B2'} • Berth: {p.berth || '34'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Editable Coach & Berth Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#24151A] uppercase block mb-1">
                  {t('Train Coach')} <span className="text-[#C94C5A]">*</span>
                </label>
                <input
                  type="text"
                  value={editableCoach}
                  onChange={(e) => setEditableCoach(e.target.value.toUpperCase())}
                  placeholder="e.g. B2, S4, A1"
                  className="w-full text-xs font-bold text-[#171219] bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl p-2.5 focus:bg-white focus:outline-none focus:border-[#C94C5A] tracking-wider"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#24151A] uppercase block mb-1">
                  {t('Berth / Seat No')} <span className="text-[#C94C5A]">*</span>
                </label>
                <input
                  type="text"
                  value={editableSeat}
                  onChange={(e) => setEditableSeat(e.target.value)}
                  placeholder="e.g. 34, 18, 52"
                  className="w-full text-xs font-bold text-[#171219] bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl p-2.5 focus:bg-white focus:outline-none focus:border-[#C94C5A] tracking-wider"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#24151A] uppercase block mb-1">
                {t('Passenger Name')}
              </label>
              <input
                type="text"
                value={editablePassengerName}
                onChange={(e) => setEditablePassengerName(e.target.value)}
                placeholder="e.g. Rahul Jain"
                className="w-full text-xs font-semibold text-[#171219] bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl p-2.5 focus:bg-white focus:outline-none focus:border-[#C94C5A]"
              />
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-[#F1D9DC] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#8F2638] bg-[#FCE8E8] hover:bg-[#F8D7DA] transition"
              >
                {t('Cancel')}
              </button>

              <button
                type="button"
                onClick={handleConfirmJourney}
                className="px-6 py-2.5 bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold rounded-xl shadow-xs hover:-translate-y-0.5 transition flex items-center gap-1.5"
              >
                <span>{t('Confirm Journey & View Eligible Kitchens')}</span>
                <ArrowRight size={13} />
              </button>
            </div>

          </div>
        </div>
      )}
        </div>
      </section>

      {/* 2. STATS ROW - High-Fidelity Stats with Pure Jain Train Catering Numbers */}
      <section className="py-12 border-b border-[#F1D9DC] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {/* Stat 1 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display bg-gradient-to-r from-[#8F2638] to-[#C94C5A] bg-clip-text text-transparent tracking-tight">
                100+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#66565A]">
                Stations Covered
              </p>
            </div>

            {/* Stat 2 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display bg-gradient-to-r from-[#8F2638] to-[#C94C5A] bg-clip-text text-transparent tracking-tight">
                25+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#66565A]">
                Pure Jain Kitchens
              </p>
            </div>

            {/* Stat 3 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display bg-gradient-to-r from-[#8F2638] to-[#C94C5A] bg-clip-text text-transparent tracking-tight">
                150+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#66565A]">
                Satvik Dishes
              </p>
            </div>

            {/* Stat 4 */}
            <div className="space-y-1">
              <span className="text-4xl sm:text-5xl font-black font-display bg-gradient-to-r from-[#8F2638] to-[#C94C5A] bg-clip-text text-transparent tracking-tight">
                50k+
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#66565A]">
                Happy Yatris Served
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION (Seamless 6-Step Delivery) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <span className="px-3.5 py-1 bg-[#FCE8E8] text-[#8F2638] border border-[#F1D9DC] rounded-full text-xs font-bold uppercase tracking-wider inline-block">
            Simple & Seamless 6-Step Delivery
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-display text-[#24151A] tracking-tight">
            How Train Delivery Works
          </h2>
          <p className="text-xs sm:text-sm text-[#66565A] font-normal">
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
            <div key={s.step} className="p-4 rounded-2xl border border-[#F1D9DC] bg-white shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-1 relative text-center flex flex-col justify-between transition-all duration-200 group">
              <div>
                <div className="relative w-full h-28 rounded-xl overflow-hidden mb-3.5 border border-[#F1D9DC] bg-[#FFF3F3] shadow-2xs">
                  <img
                    src={s.image}
                    alt={s.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2 left-2">
                    <span className="text-[10px] font-mono font-black text-white bg-[#8F2638] px-2 py-0.5 rounded-full shadow-xs">
                      STEP {s.step}
                    </span>
                  </div>
                </div>
                <h3 className="font-bold text-sm text-[#24151A] mb-1">{s.title}</h3>
                <p className="text-[11px] text-[#66565A] leading-relaxed font-normal">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FOOD CATEGORIES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black font-display text-[#24151A] tracking-tight">Pure Jain Food Categories</h2>
            <p className="text-xs text-[#66565A]">Every category strictly adheres to Jain Ahimsa principles</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center space-x-1 transition">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5 text-center text-xs">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="p-4 bg-white rounded-2xl border border-[#F1D9DC] shadow-card hover:border-[#E8A0A8] hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 group"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] flex items-center justify-center mx-auto mb-2.5 text-2xl group-hover:scale-105 transition">
                🍛
              </div>
              <p className="font-bold text-[#24151A] group-hover:text-[#8F2638] transition">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SACRED JAIN FOOD PROMISE BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-gradient-to-br from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white rounded-3xl p-8 sm:p-12 shadow-panel relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3.5 py-1 bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <span>🖐️</span>
              <span>Sacred Ahimsa Promise • अहिंसा परमो धर्मः</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black font-display text-white tracking-tight">
              Strictly Zero Onion, Zero Garlic & Zero Root Vegetables
            </h2>
            <p className="text-xs sm:text-sm text-[#FCE8E8] leading-relaxed font-normal">
              We understand the sanctity of your dietary vows. Our partner kitchens undergo stringent inspection and sign sworn legal affidavits to guarantee separate cookware, pure Satvik spices, and complete absence of underground roots.
            </p>

            <div className="pt-2">
              <Link
                to="/jain-promise"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-white hover:bg-[#FFF3F3] text-[#8F2638] font-bold text-xs rounded-xl shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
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
            <h2 className="text-2xl font-black font-display text-[#24151A] tracking-tight">Popular Passenger Choices</h2>
            <p className="text-xs text-[#66565A]">Most requested fresh Jain meals on major train routes</p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[#8F2638] hover:underline flex items-center space-x-1 transition">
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
              <div key={food._id} className="bg-white rounded-2xl border border-[#F1D9DC] shadow-card overflow-hidden flex flex-col justify-between hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-1.5 transition-all duration-200">
                <div>
                  <div className="h-48 relative bg-[#FFF3F3] overflow-hidden">
                    <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-xs">
                      🌿 Pure Satvik
                    </span>
                    {hasDiscount && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 bg-[#8F2638] text-white text-[10px] font-mono font-bold rounded-full shadow-xs">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-bold text-sm text-[#24151A] leading-snug">{food.name}</h3>
                      <div className="flex items-baseline space-x-1.5 shrink-0 ml-2">
                        <span className="text-base font-mono font-black text-[#24151A]">
                          ₹{((hasDiscount ? food.discountPricePaise : food.pricePaise) / 100).toFixed(2)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs font-mono text-[#94858A] line-through">
                            ₹{(food.pricePaise / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#66565A] line-clamp-2 leading-relaxed">{food.description}</p>
                    <p className="text-[10px] text-[#66565A] font-medium">Kitchen: <span className="font-bold text-[#24151A]">{food.vendor?.kitchenName}</span></p>

                    {hasDiscount && (
                      <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60 font-mono">
                        <span>Save ₹{(savingsPaise / 100).toFixed(2)} ({discountPercent}% OFF)</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {food.jainTags?.slice(0, 3).map((tag) => (
                        <span key={tag} className="px-2.5 py-0.5 bg-[#FFF3F3] text-[#66565A] text-[9px] font-semibold rounded-full border border-[#F1D9DC]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-3 border-t border-[#F1D9DC] flex items-center justify-between bg-[#FFFAFA]">
                  <span className="text-[11px] text-[#66565A] font-medium flex items-center gap-1">
                    <span>⏱️</span>
                    <span>{food.prepTimeMinutes} mins prep</span>
                  </span>
                  <Link
                    to={`/explore?foodId=${food._id}`}
                    className="px-5 py-2 bg-[#C94C5A] hover:bg-[#A93647] text-white rounded-xl text-xs font-bold shadow-[0_6px_16px_-4px_rgba(143,38,56,0.28)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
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
