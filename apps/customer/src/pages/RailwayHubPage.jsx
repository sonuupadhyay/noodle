import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import {
  Train,
  MapPin,
  Clock,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Compass,
  ArrowRight,
  ShieldCheck,
  Radio,
  Building2,
  Ban,
  Activity,
  Layers,
  Sparkles
} from 'lucide-react';

export default function RailwayHubPage() {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active Tab: tracking | pnr | schedule | live_station | history | cancelled
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'tracking');

  // Tracking State
  const [trainNumber, setTrainNumber] = useState(searchParams.get('trainNumber') || '12952');
  const [trackingDate, setTrackingDate] = useState(searchParams.get('date') || '');
  const [trackingVersion, setTrackingVersion] = useState('V1');
  const [trackingData, setTrackingData] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');

  // Autocomplete State
  const [trainSearchQuery, setTrainSearchQuery] = useState('');
  const [trainSuggestions, setTrainSuggestions] = useState([]);
  const [showTrainSuggestions, setShowTrainSuggestions] = useState(false);

  // PNR State
  const [pnrNumber, setPnrNumber] = useState(searchParams.get('pnr') || '');
  const [pnrData, setPnrData] = useState(null);
  const [pnrLoading, setPnrLoading] = useState(false);
  const [pnrError, setPnrError] = useState('');

  // Schedule State
  const [scheduleTrainNo, setScheduleTrainNo] = useState(searchParams.get('trainNumber') || '12952');
  const [scheduleData, setScheduleData] = useState(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState('');

  // Station State
  const [stationCode, setStationCode] = useState(searchParams.get('stationCode') || 'NDLS');
  const [stationLiveHours, setStationLiveHours] = useState('2');
  const [stationData, setStationData] = useState(null);
  const [stationAmenities, setStationAmenities] = useState(null);
  const [stationTimetable, setStationTimetable] = useState(null);
  const [stationLoading, setStationLoading] = useState(false);
  const [stationError, setStationError] = useState('');

  // Cancelled Trains State
  const [cancelledData, setCancelledData] = useState(null);
  const [cancelledLoading, setCancelledLoading] = useState(false);

  // In-memory request deduplication and client-side caches
  const scheduleCacheRef = useRef({});
  const stationCacheRef = useRef({});
  const trainSearchCacheRef = useRef({});

  // Fetch Live Tracking
  const handleFetchTracking = async (isSilent = false) => {
    if (!trainNumber) return;
    if (!isSilent) setTrackingLoading(true);
    setTrackingError('');

    try {
      let endpoint = `/railway/trains/${trainNumber}/live?version=${trackingVersion}`;
      if (trackingDate) endpoint += `&date=${trackingDate}`;
      const res = await api.get(endpoint);
      if (res.success && res.data) {
        setTrackingData(res.data);
        setLastUpdated(new Date().toLocaleTimeString());
      } else {
        setTrackingError(res.error || 'Live tracking details unavailable for this train on this date.');
      }
    } catch (err) {
      setTrackingError(err.response?.data?.message || err.message || 'Could not fetch live train tracking.');
    } finally {
      if (!isSilent) setTrackingLoading(false);
    }
  };

  // Fetch PNR Status
  const handleFetchPNR = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const clean = pnrNumber.trim();
    if (!clean || clean.length !== 10 || !/^\d{10}$/.test(clean)) {
      setPnrError('Please enter a valid 10-digit Indian Railways PNR.');
      return;
    }

    setPnrLoading(true);
    setPnrError('');
    setPnrData(null);

    try {
      const res = await api.post('/railway/pnr-status', { pnr: clean });
      if (res.success && res.data) {
        setPnrData(res.data);
      } else {
        setPnrError(res.error || 'Flushed PNR or chart not yet prepared.');
      }
    } catch (err) {
      setPnrError(err.response?.data?.message || err.message || 'Failed to retrieve PNR details.');
    } finally {
      setPnrLoading(false);
    }
  };

  // Fetch Train Schedule (with client-side in-memory cache)
  const handleFetchSchedule = async () => {
    if (!scheduleTrainNo) return;
    const cleanNo = scheduleTrainNo.trim();
    if (scheduleCacheRef.current[cleanNo]) {
      setScheduleData(scheduleCacheRef.current[cleanNo]);
      setScheduleError('');
      return;
    }

    setScheduleLoading(true);
    setScheduleError('');

    try {
      const res = await api.get(`/railway/trains/${cleanNo}/schedule`);
      if (res.success && res.data) {
        scheduleCacheRef.current[cleanNo] = res.data;
        setScheduleData(res.data);
      } else {
        setScheduleError(res.error || 'Train schedule not found.');
      }
    } catch (err) {
      setScheduleError(err.message || 'Error loading train schedule.');
    } finally {
      setScheduleLoading(false);
    }
  };

  // Fetch Station Live Board & Amenities
  const handleFetchStation = async () => {
    if (!stationCode) return;
    setStationLoading(true);
    setStationError('');

    try {
      const [liveRes, amenRes, timeRes] = await Promise.all([
        api.get(`/railway/stations/${stationCode.toUpperCase()}/live?hours=${stationLiveHours}`),
        api.get(`/railway/stations/${stationCode.toUpperCase()}/amenities`).catch(() => null),
        api.get(`/railway/stations/${stationCode.toUpperCase()}/timetable`).catch(() => null)
      ]);

      if (liveRes.success) setStationData(liveRes.data);
      if (amenRes?.success) setStationAmenities(amenRes.data);
      if (timeRes?.success) setStationTimetable(timeRes.data);
    } catch (err) {
      setStationError(err.message || 'Error loading station information.');
    } finally {
      setStationLoading(false);
    }
  };

  // Fetch Cancelled Trains
  const handleFetchCancelled = async () => {
    setCancelledLoading(true);
    try {
      const res = await api.get('/railway/cancelled');
      if (res.success) setCancelledData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setCancelledLoading(false);
    }
  };

  // Debounced Train Autocomplete with client cache
  useEffect(() => {
    if (!trainSearchQuery || trainSearchQuery.length < 2) {
      setTrainSuggestions([]);
      return;
    }

    const trimmed = trainSearchQuery.trim();
    if (trainSearchCacheRef.current[trimmed]) {
      setTrainSuggestions(trainSearchCacheRef.current[trimmed]);
      setShowTrainSuggestions(true);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/railway/trains/search?q=${encodeURIComponent(trimmed)}`);
        const list = res.data?.trains || (Array.isArray(res.data) ? res.data : []);
        const sliced = list.slice(0, 8);
        trainSearchCacheRef.current[trimmed] = sliced;
        setTrainSuggestions(sliced);
        setShowTrainSuggestions(true);
      } catch (err) {
        console.error('Autocomplete error:', err);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [trainSearchQuery]);

  // Initial load based on tab
  useEffect(() => {
    if (activeTab === 'tracking') handleFetchTracking();
    if (activeTab === 'pnr' && pnrNumber.length === 10) handleFetchPNR();
    if (activeTab === 'schedule') handleFetchSchedule();
    if (activeTab === 'live_station') handleFetchStation();
    if (activeTab === 'cancelled') handleFetchCancelled();
  }, [activeTab]);

  // Auto-refresh timer for live tracking
  useEffect(() => {
    let intervalId = null;
    if (activeTab === 'tracking' && autoRefresh) {
      intervalId = setInterval(() => {
        handleFetchTracking(true);
      }, 60000); // Poll every 60s
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeTab, autoRefresh, trainNumber, trackingDate, trackingVersion]);

  return (
    <div className="min-h-screen bg-[#FFFAFA] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Hero Banner with Official RailKit Badge */}
        <div className="bg-gradient-to-r from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white p-6 sm:p-8 rounded-3xl shadow-panel relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#FCE8E8] text-xs font-bold border border-white/20">
              <Radio size={13} className="animate-pulse text-[#F8D7DA]" />
              <span>{t('LIVE INDIAN RAILWAYS DATA FEED')}</span>
              <span className="text-white/80">• RailKit Official SDK</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white">
              {t('Indian Railway Live Intelligence Hub')}
            </h1>
            <p className="text-xs sm:text-sm text-[#FCE8E8] font-medium">
              {t('Accurate live train tracking, PNR charts, platform arrival predictions, and verified Jain food delivery at train halts.')}
            </p>
          </div>
          {/* Subtle background train illustration */}
          <Train size={240} className="absolute -right-8 -bottom-10 text-white/10 pointer-events-none" />
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none border-b border-[#F1D9DC]">
          {[
            { id: 'tracking', label: t('Live Train Tracking'), icon: Compass },
            { id: 'pnr', label: t('PNR Enquiry'), icon: ShieldCheck },
            { id: 'schedule', label: t('Train Schedule & Timetable'), icon: Clock },
            { id: 'live_station', label: t('Live Station Arrivals'), icon: Building2 },
            { id: 'cancelled', label: t('Cancelled Trains'), icon: Ban }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchParams({ tab: tab.id });
                }}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 ${
                  isActive
                    ? 'bg-[#8F2638] text-white shadow-xs'
                    : 'bg-white text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#24151A] border border-[#F1D9DC]'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 1. LIVE TRAIN TRACKING VIEW */}
        {activeTab === 'tracking' && (
          <div className="space-y-6">
            {/* Search and Control Bar */}
            <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                {/* Train Input with Autocomplete */}
                <div className="md:col-span-5 relative">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Train Number or Name')}
                  </label>
                  <div className="relative">
                    <Train size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={trainSearchQuery || trainNumber}
                      onChange={(e) => {
                        setTrainSearchQuery(e.target.value);
                        setTrainNumber(e.target.value);
                      }}
                      onFocus={() => setShowTrainSuggestions(true)}
                      placeholder="e.g. 12952 or Tejas Rajdhani"
                      className="w-full pl-9 pr-4 py-2 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl text-xs font-bold text-[#171219] focus:outline-none focus:ring-2 focus:ring-[#C94C5A]"
                    />
                  </div>

                  {/* Autocomplete Dropdown */}
                  {showTrainSuggestions && trainSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#F1D9DC] rounded-2xl shadow-card z-30 max-h-56 overflow-y-auto py-1">
                      {trainSuggestions.map((item) => (
                        <button
                          key={item.trainNo || item.trainNumber}
                          type="button"
                          onClick={() => {
                            const no = item.trainNo || item.trainNumber;
                            setTrainNumber(no);
                            setTrainSearchQuery(no);
                            setShowTrainSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-[#FFF3F3] flex items-center justify-between transition"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#8F2638]">{item.trainNo || item.trainNumber}</span>
                            <span className="text-[#24151A] ml-2 font-medium">{item.trainName}</span>
                          </div>
                          <span className="text-[10px] text-[#94858A] font-semibold">{item.trainType}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Journey Date Input */}
                <div className="md:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Journey Date')} (DD-MM-YYYY)
                  </label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={trackingDate}
                      onChange={(e) => setTrackingDate(e.target.value)}
                      placeholder="Today / DD-MM-YYYY"
                      className="w-full pl-9 pr-4 py-2 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl text-xs font-bold text-[#171219] focus:outline-none focus:ring-2 focus:ring-[#C94C5A]"
                    />
                  </div>
                </div>

                {/* Tracking Version Selector */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('API Version')}
                  </label>
                  <div className="inline-flex items-center w-full bg-[#FFF3F3] p-0.5 rounded-xl border border-[#F1D9DC]">
                    <button
                      type="button"
                      onClick={() => setTrackingVersion('V1')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                        trackingVersion === 'V1' ? 'bg-[#8F2638] text-white shadow-xs' : 'text-[#66565A]'
                      }`}
                    >
                      V1
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrackingVersion('V2')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                        trackingVersion === 'V2' ? 'bg-[#8F2638] text-white shadow-xs' : 'text-[#66565A]'
                      }`}
                    >
                      V2
                    </button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="md:col-span-2 flex items-center space-x-2">
                  <button
                    onClick={() => handleFetchTracking(false)}
                    disabled={trackingLoading}
                    className="w-full py-2 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-xs transition"
                  >
                    <RefreshCw size={13} className={trackingLoading ? 'animate-spin' : ''} />
                    <span>{t('Track Live')}</span>
                  </button>
                </div>
              </div>

              {/* Status and Freshness Footer */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 gap-2">
                <div className="flex items-center space-x-3">
                  <span className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    <span className="font-semibold text-slate-700">Official RailKit Real-Time Stream</span>
                  </span>
                  {lastUpdated && (
                    <span className="text-[11px] text-slate-400">
                      {t('Last fetched')}: {lastUpdated}
                    </span>
                  )}
                </div>

                {/* Auto Refresh Toggle */}
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="rounded text-[#C94C5A] focus:ring-[#C94C5A] accent-[#C94C5A]"
                  />
                  <span className="text-xs font-semibold text-slate-700">{t('Auto-refresh (every 60s)')}</span>
                </label>
              </div>
            </div>

            {/* Tracking Result View */}
            {trackingLoading && (
              <div className="bg-white p-12 rounded-3xl border border-[#F1D9DC] text-center space-y-3">
                <RefreshCw size={36} className="text-[#C94C5A] animate-spin mx-auto" />
                <p className="text-xs font-bold text-[#24151A]">{t('Retrieving live train GPS position & platform halts...')}</p>
              </div>
            )}

            {trackingError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start space-x-3 text-xs text-red-800">
                <AlertCircle size={16} className="shrink-0 text-red-600 mt-0.5" />
                <div>
                  <p className="font-bold">{t('Train Tracking Update')}</p>
                  <p className="mt-0.5">{trackingError}</p>
                </div>
              </div>
            )}

            {trackingData && !trackingLoading && (
              <div className="space-y-6">
                {/* Live Running KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Status Note Card */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {t('Current Running Status')}
                    </span>
                    <p className="text-sm font-bold text-slate-900 mt-1">
                      {trackingData.statusNote || trackingData.currentStatus || 'Active on Route'}
                    </p>
                    <span className="text-[10px] text-slate-500 block mt-1">
                      {t('Last reported')}: {trackingData.lastUpdate || trackingData.lastUpdated || 'Live'}
                    </span>
                  </div>

                  {/* Delay Card */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {t('Reported Delay')}
                    </span>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`text-lg font-black font-mono ${
                        (trackingData.delayInMinutes || trackingData.delayMinutes || 0) > 15
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}>
                        {trackingData.delayInMinutes || trackingData.delayMinutes || 0} {t('mins')}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (trackingData.delayInMinutes || trackingData.delayMinutes || 0) > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {(trackingData.delayInMinutes || trackingData.delayMinutes || 0) > 0 ? t('Delayed') : t('On Time')}
                      </span>
                    </div>
                  </div>

                  {/* Current / Next Station */}
                  <div className="bg-white p-4 rounded-2xl border border-[#F1D9DC] shadow-xs">
                    <span className="text-[10px] font-bold text-[#94858A] uppercase tracking-wider block">
                      {t('Next Upcoming Station')}
                    </span>
                    <p className="text-sm font-bold text-[#8F2638] mt-1">
                      {trackingData.nextStationName || trackingData.currentStationName || 'In Transit'}
                    </p>
                    <span className="text-[10px] text-[#66565A] block mt-1">
                      {trackingData.distanceCovered ? `${trackingData.distanceCovered} km covered` : 'En route'}
                    </span>
                  </div>

                  {/* Food Ordering Callout */}
                  <div className="bg-[#FFF3F3] p-4 rounded-2xl border border-[#F1D9DC] shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-[#8F2638] uppercase tracking-wider block">
                        {t('Seat Delivery Available')}
                      </span>
                      <p className="text-xs font-bold text-[#24151A] mt-0.5">
                        {t('Pure Jain Satvik Meals')}
                      </p>
                    </div>
                    <Link
                      to={`/explore?trainNumber=${trainNumber}`}
                      className="mt-2 text-center py-1.5 px-3 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold rounded-xl text-xs transition shadow-xs"
                    >
                      {t('Order for this Train')} &rarr;
                    </Link>
                  </div>
                </div>

                {/* Station Timeline */}
                {Array.isArray(trackingData.stations || trackingData.route) && (
                  <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-4">
                    <h3 className="font-bold text-sm text-[#24151A] flex items-center space-x-2">
                      <Clock size={16} className="text-[#C94C5A]" />
                      <span>{t('Live Station Halt Timeline')}</span>
                    </h3>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#F1D9DC] text-[#94858A] text-[10px] uppercase font-bold">
                            <th className="pb-2">Station</th>
                            <th className="pb-2">Sched Arrival</th>
                            <th className="pb-2">Actual / Expected</th>
                            <th className="pb-2">Halt</th>
                            <th className="pb-2">Platform</th>
                            <th className="pb-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1D9DC]/60 font-medium text-[#66565A]">
                          {(trackingData.stations || trackingData.route).map((stn, idx) => (
                            <tr key={idx} className="hover:bg-[#FFF3F3]">
                              <td className="py-2.5 font-bold text-[#24151A]">
                                {stn.stationName || stn.name || stn.stationCode} ({stn.stationCode || stn.code})
                              </td>
                              <td className="py-2.5 font-mono">{stn.scheduledArrival || stn.schArrival || '--'}</td>
                              <td className="py-2.5 font-mono text-[#8F2638] font-bold">
                                {stn.actualArrival || stn.expectedArrival || stn.actArrival || '--'}
                              </td>
                              <td className="py-2.5">{stn.haltMinutes || stn.halt || '0'} min</td>
                              <td className="py-2.5 font-mono font-bold text-[#24151A]">
                                {stn.platform || stn.platformNumber || 'TBD'}
                              </td>
                              <td className="py-2.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  stn.hasDeparted
                                    ? 'bg-[#FFF3F3] text-[#94858A]'
                                    : stn.isCurrent
                                    ? 'bg-emerald-100 text-emerald-800 animate-pulse'
                                    : 'bg-[#FCE8E8] text-[#8F2638]'
                                }`}>
                                  {stn.hasDeparted ? 'Departed' : stn.isCurrent ? 'Current' : 'Upcoming'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. PNR ENQUIRY VIEW */}
        {activeTab === 'pnr' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-sm max-w-xl mx-auto space-y-4">
              <h2 className="text-base font-bold text-[#24151A] flex items-center space-x-2">
                <ShieldCheck size={18} className="text-[#C94C5A]" />
                <span>{t('Check Indian Railways PNR Status')}</span>
              </h2>

              <form onSubmit={handleFetchPNR} className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    maxLength={10}
                    value={pnrNumber}
                    onChange={(e) => setPnrNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 10-Digit PNR (e.g. 2415896321)"
                    className="w-full pl-4 pr-24 py-3 bg-[#FFFAFA] border border-[#EBD0D4] rounded-2xl text-sm font-mono font-bold tracking-wider text-[#171219] focus:outline-none focus:ring-2 focus:ring-[#C94C5A]"
                  />
                  <button
                    type="submit"
                    disabled={pnrLoading || pnrNumber.length !== 10}
                    className="absolute right-2 top-2 bottom-2 px-4 bg-[#C94C5A] hover:bg-[#A93647] disabled:opacity-50 text-white font-bold rounded-xl text-xs transition"
                  >
                    {pnrLoading ? <RefreshCw size={14} className="animate-spin" /> : t('Get Status')}
                  </button>
                </div>
                <p className="text-[11px] text-[#94858A]">
                  {t('Live official CRIS / IRCTC passenger charting details directly from RailKit.')}
                </p>
              </form>

              {pnrError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
                  <AlertCircle size={15} />
                  <span>{pnrError}</span>
                </div>
              )}
            </div>

            {/* PNR Result Card */}
            {pnrData && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#F1D9DC] shadow-card max-w-3xl mx-auto space-y-6">
                <div className="flex flex-wrap items-center justify-between border-b border-[#F1D9DC] pb-4 gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-[#8F2638] uppercase tracking-wider block">
                      PNR: {pnrNumber}
                    </span>
                    <h3 className="text-xl font-black text-[#24151A] mt-0.5">
                      {pnrData.trainNumber} - {pnrData.trainName}
                    </h3>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    pnrData.chartPrepared ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {pnrData.chartPrepared ? t('Chart Prepared') : t('Chart Not Prepared')}
                  </span>
                </div>

                {/* Journey Details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-semibold">{t('From')}</span>
                    <span className="font-bold text-slate-800">{pnrData.boardingStation || pnrData.from}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">{t('To')}</span>
                    <span className="font-bold text-slate-800">{pnrData.destinationStation || pnrData.to}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">{t('Journey Date')}</span>
                    <span className="font-bold text-slate-800">{pnrData.journeyDate || pnrData.dateOfJourney}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">{t('Class')}</span>
                    <span className="font-bold text-slate-800 font-mono">{pnrData.class || '3A'}</span>
                  </div>
                </div>

                {/* Passengers List */}
                {Array.isArray(pnrData.passengers) && pnrData.passengers.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                      {t('Passenger Status')}
                    </h4>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                      {pnrData.passengers.map((p, idx) => (
                        <div key={idx} className="p-3 bg-slate-50/50 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">Passenger #{idx + 1}</span>
                          <div className="flex items-center space-x-4">
                            <span className="text-slate-500">Booking: <span className="font-mono font-bold text-slate-700">{p.bookingStatus || 'CNF'}</span></span>
                            <span className="text-slate-500">Current: <span className="font-mono font-bold text-emerald-600">{p.currentStatus || 'B2, 34'}</span></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Order Button */}
                <div className="pt-2">
                  <Link
                    to={`/explore?trainNumber=${pnrData.trainNumber}&coach=${pnrData.coach || pnrData.passengers?.[0]?.coach || 'B2'}&seat=${pnrData.seat || pnrData.passengers?.[0]?.seat || '34'}`}
                    className="w-full py-3 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 transition shadow-card"
                  >
                    <span>{t('Order Pure Jain Food for this Train & Seat')}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. TRAIN SCHEDULE VIEW */}
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-sm flex items-center space-x-3">
              <input
                type="text"
                value={scheduleTrainNo}
                onChange={(e) => setScheduleTrainNo(e.target.value)}
                placeholder="Enter Train Number (e.g. 12952)"
                className="flex-1 px-4 py-2 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl text-xs font-bold text-[#171219] focus:outline-none focus:ring-2 focus:ring-[#C94C5A]"
              />
              <button
                onClick={handleFetchSchedule}
                disabled={scheduleLoading}
                className="px-6 py-2 bg-[#C94C5A] text-white font-bold text-xs rounded-xl hover:bg-[#A93647] transition"
              >
                {scheduleLoading ? <RefreshCw size={13} className="animate-spin" /> : t('Get Schedule')}
              </button>
            </div>

            {scheduleData && (
              <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-4">
                <div className="border-b border-[#F1D9DC] pb-3">
                  <h3 className="font-black text-lg text-[#24151A]">
                    {scheduleData.trainInfo?.train_no || scheduleTrainNo} - {scheduleData.trainInfo?.train_name}
                  </h3>
                  <p className="text-xs text-[#66565A] mt-0.5">
                    {scheduleData.trainInfo?.from_stn_name} ({scheduleData.trainInfo?.from_stn_code}) &rarr; {scheduleData.trainInfo?.to_stn_name} ({scheduleData.trainInfo?.to_stn_code})
                  </p>
                </div>

                {Array.isArray(scheduleData.schedule) && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#F1D9DC] text-[#94858A] text-[10px] uppercase font-bold">
                          <th className="pb-2">#</th>
                          <th className="pb-2">Station Name</th>
                          <th className="pb-2">Arrival</th>
                          <th className="pb-2">Departure</th>
                          <th className="pb-2">Halt</th>
                          <th className="pb-2">Distance</th>
                          <th className="pb-2">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1D9DC]/60 text-[#66565A]">
                        {scheduleData.schedule.map((item, idx) => (
                          <tr key={idx} className="hover:bg-[#FFF3F3]">
                            <td className="py-2.5 font-mono text-[#94858A]">{item.sequence || idx + 1}</td>
                            <td className="py-2.5 font-bold text-[#24151A]">{item.station_name} ({item.station_code})</td>
                            <td className="py-2.5 font-mono">{item.arrival_time || '--'}</td>
                            <td className="py-2.5 font-mono">{item.departure_time || '--'}</td>
                            <td className="py-2.5">{item.halt_minutes || 0} min</td>
                            <td className="py-2.5 font-mono">{item.distance_km || 0} km</td>
                            <td className="py-2.5">
                              <Link
                                to={`/explore?stationCode=${item.station_code}&trainNumber=${scheduleTrainNo}`}
                                className="text-[11px] font-bold text-[#8F2638] hover:underline"
                              >
                                View Kitchens &rarr;
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. LIVE STATION BOARD & AMENITIES */}
        {activeTab === 'live_station' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-sm flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={stationCode}
                onChange={(e) => setStationCode(e.target.value.toUpperCase())}
                placeholder="Station Code (e.g. NDLS, BPL)"
                className="w-48 px-4 py-2 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl text-xs font-mono font-bold text-[#171219] uppercase focus:outline-none focus:ring-2 focus:ring-[#C94C5A]"
              />
              <select
                value={stationLiveHours}
                onChange={(e) => setStationLiveHours(e.target.value)}
                className="px-3 py-2 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl text-xs font-bold text-[#171219] focus:outline-none"
              >
                <option value="2">Next 2 Hours</option>
                <option value="4">Next 4 Hours</option>
              </select>
              <button
                onClick={handleFetchStation}
                disabled={stationLoading}
                className="px-6 py-2 bg-[#C94C5A] text-white font-bold text-xs rounded-xl hover:bg-[#A93647] transition"
              >
                {stationLoading ? <RefreshCw size={13} className="animate-spin" /> : t('Check Station Board')}
              </button>
            </div>

            {/* Station Amenities Card */}
            {stationAmenities && (
              <div className="bg-white p-5 rounded-3xl border border-[#F1D9DC] shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[#94858A] font-semibold block">{t('Station Category')}</span>
                  <span className="font-bold text-[#24151A]">{stationAmenities.stationCategory || 'NSG1'}</span>
                </div>
                <div>
                  <span className="text-[#94858A] font-semibold block">{t('Platforms')}</span>
                  <span className="font-bold text-[#24151A]">{stationAmenities.platforms || '16'}</span>
                </div>
                <div>
                  <span className="text-[#94858A] font-semibold block">{t('Daily Passengers')}</span>
                  <span className="font-bold text-[#24151A]">{stationAmenities.dailyPassengerCount ? stationAmenities.dailyPassengerCount.toLocaleString() : '500,000+'}</span>
                </div>
                <div>
                  <span className="text-[#94858A] font-semibold block">{t('Certified Jain Kitchens')}</span>
                  <span className="font-bold text-emerald-600">Active Satvik Partners</span>
                </div>
              </div>
            )}

            {/* Live Station Board Table */}
            {stationData && (
              <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-4">
                <h3 className="font-bold text-sm text-[#24151A]">
                  {stationData.summary || `Live trains at ${stationCode}`}
                </h3>

                {Array.isArray(stationData.trains) && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#F1D9DC] text-[#94858A] text-[10px] uppercase font-bold">
                          <th className="pb-2">Train</th>
                          <th className="pb-2">Expected Arrival</th>
                          <th className="pb-2">Expected Departure</th>
                          <th className="pb-2">Platform</th>
                          <th className="pb-2">Delay</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1D9DC]/60 text-[#66565A]">
                        {stationData.trains.map((trn, idx) => (
                          <tr key={idx} className="hover:bg-[#FFF3F3]">
                            <td className="py-2.5">
                              <span className="font-mono font-bold text-[#8F2638]">{trn.trainNo}</span>
                              <span className="font-bold text-[#24151A] ml-2">{trn.trainName}</span>
                            </td>
                            <td className="py-2.5 font-mono">{trn.expectedArrival || trn.schArrival || '--'}</td>
                            <td className="py-2.5 font-mono">{trn.expectedDeparture || trn.schDeparture || '--'}</td>
                            <td className="py-2.5 font-mono font-bold text-[#24151A]">{trn.platform || 'TBD'}</td>
                            <td className="py-2.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                (trn.delayMinutes || 0) > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {(trn.delayMinutes || 0) > 0 ? `${trn.delayMinutes}m Late` : 'On Time'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 5. CANCELLED TRAINS VIEW */}
        {activeTab === 'cancelled' && (
          <div className="space-y-6">
            {cancelledLoading && (
              <div className="bg-white p-12 rounded-3xl border border-[#F1D9DC] text-center space-y-3">
                <RefreshCw size={36} className="text-[#C94C5A] animate-spin mx-auto" />
                <p className="text-xs font-bold text-[#24151A]">{t('Fetching today\'s cancelled & diverted trains bulletin...')}</p>
              </div>
            )}

            {cancelledData?.summary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-[#F1D9DC] text-center shadow-xs">
                  <span className="text-[#94858A] text-[10px] font-bold uppercase">{t('Total Affected')}</span>
                  <p className="text-xl font-black text-[#24151A] mt-1">{cancelledData.summary.total || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-red-200 text-center shadow-xs bg-red-50/30">
                  <span className="text-red-500 text-[10px] font-bold uppercase">{t('Fully Cancelled')}</span>
                  <p className="text-xl font-black text-red-600 mt-1">{cancelledData.summary.fullyCancelled || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-amber-200 text-center shadow-xs bg-amber-50/30">
                  <span className="text-amber-500 text-[10px] font-bold uppercase">{t('Diverted')}</span>
                  <p className="text-xl font-black text-amber-600 mt-1">{cancelledData.summary.diverted || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-[#F1D9DC] text-center shadow-xs bg-[#FFF3F3]">
                  <span className="text-[#8F2638] text-[10px] font-bold uppercase">{t('Rescheduled')}</span>
                  <p className="text-xl font-black text-[#C94C5A] mt-1">{cancelledData.summary.rescheduled || 0}</p>
                </div>
              </div>
            )}

            {cancelledData && Array.isArray(cancelledData.trains) && (
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 text-[10px] uppercase font-bold">
                        <th className="pb-2">Train No</th>
                        <th className="pb-2">Train Name</th>
                        <th className="pb-2">Type</th>
                        <th className="pb-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {cancelledData.trains.slice(0, 50).map((trn, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 font-mono font-bold text-slate-900">{trn.trainNo || trn.train_no}</td>
                          <td className="py-2.5 font-semibold text-slate-800">{trn.trainName || trn.train_name}</td>
                          <td className="py-2.5 text-slate-500">{trn.trainType || 'Express'}</td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                              {trn.cancelType || 'Cancelled'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
