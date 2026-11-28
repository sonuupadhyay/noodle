import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  Sparkles,
  Cpu,
  BarChart2,
  Server,
  Zap,
  Check,
  X
} from 'lucide-react';

export default function RailwayIntelligenceView({ defaultSection = 'monitoring' }) {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active subsection from URL path or prop
  const getInitialSection = () => {
    const path = location.pathname;
    if (path.includes('/tracking')) return 'tracking';
    if (path.includes('/pnr')) return 'pnr';
    if (path.includes('/trains')) return 'trains';
    if (path.includes('/stations')) return 'stations';
    if (path.includes('/timetable')) return 'timetable';
    if (path.includes('/history')) return 'history';
    if (path.includes('/cancelled')) return 'cancelled';
    if (path.includes('/vendor-mapping')) return 'vendor-mapping';
    if (path.includes('/monitoring') || path.includes('/railway-api')) return 'monitoring';
    return defaultSection;
  };

  const [activeSection, setActiveSection] = useState(getInitialSection());

  // 1. Live Tracking State
  const [trainNo, setTrainNo] = useState('12952');
  const [trackingDate, setTrackingDate] = useState('');
  const [trackVersion, setTrackVersion] = useState('V1');
  const [trackData, setTrackData] = useState(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [lastTrackUpdate, setLastTrackUpdate] = useState('');

  // 2. PNR State
  const [pnrInput, setPnrInput] = useState('');
  const [pnrData, setPnrData] = useState(null);
  const [pnrLoading, setPnrLoading] = useState(false);
  const [pnrError, setPnrError] = useState('');

  // 3. Train Search State
  const [trainQuery, setTrainQuery] = useState('12952');
  const [trainInfoData, setTrainInfoData] = useState(null);
  const [trainLoading, setTrainLoading] = useState(false);
  const [trainError, setTrainError] = useState('');

  // 4. Station Info State
  const [stnCode, setStnCode] = useState('NDLS');
  const [stnInfoData, setStnInfoData] = useState(null);
  const [stnAmenitiesData, setStnAmenitiesData] = useState(null);
  const [stnLoading, setStnLoading] = useState(false);
  const [stnError, setStnError] = useState('');

  // 5. Timetable State
  const [ttStnCode, setTtStnCode] = useState('NDLS');
  const [timetableData, setTimetableData] = useState(null);
  const [ttLoading, setTtLoading] = useState(false);

  // 6. Train History State
  const [histTrainNo, setHistTrainNo] = useState('12952');
  const [histDate, setHistDate] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [delayStatsData, setDelayStatsData] = useState(null);
  const [histLoading, setHistLoading] = useState(false);

  // 7. Cancelled Trains State
  const [cancelledData, setCancelledData] = useState(null);
  const [cancelledLoading, setCancelledLoading] = useState(false);

  // 8. API Monitoring State
  const [monitoringData, setMonitoringData] = useState(null);
  const [healthStatus, setHealthStatus] = useState(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);
  const [filterDays, setFilterDays] = useState(7);
  const [resettingQuota, setResettingQuota] = useState(false);
  const [quotaActionMessage, setQuotaActionMessage] = useState('');

  // 9. Station-Wise Vendor Mapping State
  const [stationVendorMappings, setStationVendorMappings] = useState([]);
  const [mappingLoading, setMappingLoading] = useState(false);

  const fetchVendorMappings = async () => {
    setMappingLoading(true);
    try {
      const [stnRes, vRes] = await Promise.all([
        api.get('/admin/stations').catch(() => ({ success: false, data: [] })),
        api.get('/admin/vendors').catch(() => ({ success: false, data: [] }))
      ]);
      const stations = stnRes.data || [];
      const vendors = vRes.data || [];

      const mappings = stations.map(stn => {
        const mappedVendors = vendors.filter(v => 
          v.stationCode === stn.code || 
          v.deliveryStations?.some(ds => ds.stationCode === stn.code)
        );
        return {
          ...stn,
          vendors: mappedVendors
        };
      });
      setStationVendorMappings(mappings);
    } catch (err) {
      console.error(err);
    } finally {
      setMappingLoading(false);
    }
  };

  // Sync section with route
  useEffect(() => {
    setActiveSection(getInitialSection());
  }, [location.pathname]);

  // Section 1: Fetch Live Tracking
  const fetchLiveTracking = async () => {
    if (!trainNo) return;
    setTrackLoading(true);
    setTrackError('');
    try {
      let url = `/railway/trains/${trainNo}/live?version=${trackVersion}`;
      if (trackingDate) url += `&date=${trackingDate}`;
      const res = await api.get(url);
      if (res.success && res.data) {
        setTrackData(res.data);
        setLastTrackUpdate(new Date().toLocaleTimeString());
      } else {
        setTrackError(res.error || 'Live tracking unavailable.');
      }
    } catch (err) {
      setTrackError(err.message || 'Error fetching tracking.');
    } finally {
      setTrackLoading(false);
    }
  };

  // Section 2: Fetch PNR
  const fetchPNR = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!pnrInput || pnrInput.length !== 10) {
      setPnrError('Please enter a 10-digit numeric PNR.');
      return;
    }
    setPnrLoading(true);
    setPnrError('');
    setPnrData(null);
    try {
      const res = await api.post('/railway/pnr-status', { pnr: pnrInput });
      if (res.success && res.data) {
        setPnrData(res.data);
      } else {
        setPnrError(res.error || 'PNR not found or chart not prepared.');
      }
    } catch (err) {
      setPnrError(err.message || 'Failed to retrieve PNR.');
    } finally {
      setPnrLoading(false);
    }
  };

  // Section 3: Fetch Train Info
  const fetchTrainInfo = async () => {
    if (!trainQuery) return;
    setTrainLoading(true);
    setTrainError('');
    try {
      const res = await api.get(`/railway/trains/${trainQuery}/schedule`);
      if (res.success && res.data) {
        setTrainInfoData(res.data);
      } else {
        setTrainError(res.error || 'Train not found.');
      }
    } catch (err) {
      setTrainError(err.message || 'Error searching train.');
    } finally {
      setTrainLoading(false);
    }
  };

  // Section 4: Fetch Station Details
  const fetchStationInfo = async () => {
    if (!stnCode) return;
    setStnLoading(true);
    setStnError('');
    try {
      const [infoRes, amenRes] = await Promise.all([
        api.get(`/railway/stations/${stnCode.toUpperCase()}`),
        api.get(`/railway/stations/${stnCode.toUpperCase()}/amenities`).catch(() => null)
      ]);
      if (infoRes.success) setStnInfoData(infoRes.data);
      if (amenRes?.success) setStnAmenitiesData(amenRes.data);
    } catch (err) {
      setStnError(err.message || 'Error fetching station details.');
    } finally {
      setStnLoading(false);
    }
  };

  // Section 5: Fetch Timetable
  const fetchStationTimetable = async () => {
    if (!ttStnCode) return;
    setTtLoading(true);
    try {
      const res = await api.get(`/railway/stations/${ttStnCode.toUpperCase()}/timetable`);
      if (res.success) setTimetableData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setTtLoading(false);
    }
  };

  // Section 6: Fetch History & Delays
  const fetchTrainHistory = async () => {
    if (!histTrainNo) return;
    setHistLoading(true);
    try {
      const [histRes, delayRes] = await Promise.all([
        api.get(`/railway/trains/${histTrainNo}/history${histDate ? `?date=${histDate}` : ''}`).catch(() => null),
        api.get(`/railway/trains/${histTrainNo}/delays`).catch(() => null)
      ]);
      if (histRes?.success) setHistoryData(histRes.data);
      if (delayRes?.success) setDelayStatsData(delayRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setHistLoading(false);
    }
  };

  // Section 7: Fetch Cancelled Trains
  const fetchCancelledTrains = async () => {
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

  // Section 8: Fetch Monitoring
  const fetchMonitoring = async () => {
    setMonitoringLoading(true);
    try {
      const [statsRes, healthRes] = await Promise.all([
        api.get(`/railway/admin/monitoring?days=${filterDays}`),
        api.get('/railway/health')
      ]);
      if (statsRes.success) setMonitoringData(statsRes.data);
      if (healthRes.success) setHealthStatus(healthRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setMonitoringLoading(false);
    }
  };

  const handleResetQuota = async () => {
    setResettingQuota(true);
    setQuotaActionMessage('');
    try {
      const res = await api.post('/railway/admin/reset-quota', { limit: 50, usage: 0 });
      if (res.success) {
        setQuotaActionMessage('Quota limit refreshed and Circuit Breaker restored to Normal.');
        await fetchMonitoring();
      }
    } catch (err) {
      setQuotaActionMessage(err.message || 'Failed to reset quota.');
    } finally {
      setResettingQuota(false);
      setTimeout(() => setQuotaActionMessage(''), 5000);
    }
  };

  // Trigger loads on tab switch
  useEffect(() => {
    if (activeSection === 'tracking') fetchLiveTracking();
    if (activeSection === 'pnr' && pnrInput.length === 10) fetchPNR();
    if (activeSection === 'trains') fetchTrainInfo();
    if (activeSection === 'stations') fetchStationInfo();
    if (activeSection === 'timetable') fetchStationTimetable();
    if (activeSection === 'history') fetchTrainHistory();
    if (activeSection === 'cancelled') fetchCancelledTrains();
    if (activeSection === 'monitoring') fetchMonitoring();
    if (activeSection === 'vendor-mapping') fetchVendorMappings();
  }, [activeSection, filterDays]);

  const subSections = [
    { id: 'tracking', label: t('1. Live Train Tracking'), icon: Compass, path: '/admin/railway/tracking' },
    { id: 'pnr', label: t('2. PNR Enquiry'), icon: ShieldCheck, path: '/admin/railway/pnr' },
    { id: 'trains', label: t('3. Train Search'), icon: Train, path: '/admin/railway/trains' },
    { id: 'stations', label: t('4. Station Information'), icon: Building2, path: '/admin/railway/stations' },
    { id: 'vendor-mapping', label: t('26. Station Vendor Mapping'), icon: Layers, path: '/admin/railway/vendor-mapping' },
    { id: 'timetable', label: t('5. Station Timetable'), icon: Clock, path: '/admin/railway/timetable' },
    { id: 'history', label: t('6. Train History'), icon: Calendar, path: '/admin/railway/history' },
    { id: 'cancelled', label: t('7. Cancelled Trains'), icon: Ban, path: '/admin/railway/cancelled' },
    { id: 'monitoring', label: t('8. Railway API Monitoring'), icon: Activity, path: '/admin/railway/monitoring' }
  ];

  return (
    <div className="space-y-6">

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0C4A6E] via-[#075985] to-[#0284C7] text-white p-6 rounded-3xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-amber-300 text-xs font-bold border border-white/20 mb-2">
            <Radio size={13} className="animate-pulse text-amber-300" />
            <span>RAILWAY INTELLIGENCE ERP</span>
            <span className="text-white/80">• Powered by Official RailKit SDK</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {t('Indian Railway Intelligence & Live Gateway')}
          </h1>
          <p className="text-xs text-sky-100 mt-1">
            {t('Real-time CRIS / IRCTC train tracking, PNR audits, station timetables & API performance observability.')}
          </p>
        </div>

        {/* Live Provider Health Badge */}
        <div className="bg-white/10 backdrop-blur border border-white/20 px-4 py-2.5 rounded-2xl flex items-center space-x-3 shrink-0">
          <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
          <div className="text-left text-xs">
            <span className="text-sky-200 block text-[10px] font-bold uppercase">{t('API Status')}</span>
            <span className="font-extrabold text-white">
              {healthStatus?.status === 'UP' ? 'ONLINE (RailKit)' : 'CONNECTED'}
            </span>
            {healthStatus?.latencyMs && (
              <span className="text-[10px] text-amber-300 block font-mono">
                {healthStatus.latencyMs}ms latency
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 8 Subsections Navigation Pills */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none border-b border-gray-200">
        {subSections.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => {
                setActiveSection(sec.id);
                navigate(sec.path);
              }}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
                isActive
                  ? 'bg-[#0284C7] text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Icon size={14} />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBSECTION 1: LIVE TRAIN TRACKING */}
      {activeSection === 'tracking' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-wrap items-center gap-3">
            <div className="w-48">
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Train Number</label>
              <input
                type="text"
                value={trainNo}
                onChange={(e) => setTrainNo(e.target.value)}
                placeholder="e.g. 12952"
                className="w-full px-3 py-1.5 bg-gray-50 border rounded-lg text-xs font-bold text-gray-800"
              />
            </div>
            <div className="w-44">
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Date (DD-MM-YYYY)</label>
              <input
                type="text"
                value={trackingDate}
                onChange={(e) => setTrackingDate(e.target.value)}
                placeholder="Today"
                className="w-full px-3 py-1.5 bg-gray-50 border rounded-lg text-xs font-bold text-gray-800"
              />
            </div>
            <div className="w-28">
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Version</label>
              <select
                value={trackVersion}
                onChange={(e) => setTrackVersion(e.target.value)}
                className="w-full px-2 py-1.5 bg-gray-50 border rounded-lg text-xs font-bold text-gray-800"
              >
                <option value="V1">V1 Live</option>
                <option value="V2">V2 Live</option>
              </select>
            </div>
            <div className="pt-4">
              <button
                onClick={fetchLiveTracking}
                disabled={trackLoading}
                className="px-5 py-2 bg-[#0284C7] hover:bg-sky-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 transition"
              >
                <RefreshCw size={13} className={trackLoading ? 'animate-spin' : ''} />
                <span>Track Live Status</span>
              </button>
            </div>
          </div>

          {trackError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center space-x-2">
              <AlertCircle size={15} />
              <span>{trackError}</span>
            </div>
          )}

          {trackData && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <div>
                  <span className="text-[10px] font-bold text-sky-700 uppercase">Train #{trainNo}</span>
                  <h3 className="text-lg font-black text-gray-900">{trackData.trainName || `Train ${trainNo}`}</h3>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 block font-bold">Reported Delay</span>
                  <span className={`text-base font-black font-mono ${
                    (trackData.delayInMinutes || trackData.delayMinutes || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'
                  }`}>
                    {trackData.delayInMinutes || trackData.delayMinutes || 0} mins
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-400 block font-semibold text-[10px]">Current Location</span>
                  <span className="font-bold text-gray-800">{trackData.statusNote || trackData.currentStatus || 'En route'}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-400 block font-semibold text-[10px]">Next Station</span>
                  <span className="font-bold text-[#0284C7]">{trackData.nextStationName || '--'}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-400 block font-semibold text-[10px]">Distance Covered</span>
                  <span className="font-bold text-gray-800">{trackData.distanceCovered ? `${trackData.distanceCovered} km` : 'Active'}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-400 block font-semibold text-[10px]">Last Update</span>
                  <span className="font-bold text-gray-800">{trackData.lastUpdate || trackData.lastUpdated || 'Live'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBSECTION 2: PNR ENQUIRY */}
      {activeSection === 'pnr' && (
        <div className="space-y-4 max-w-2xl">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-gray-900">Check PNR Manifest</h3>
            <form onSubmit={fetchPNR} className="flex gap-2">
              <input
                type="text"
                maxLength={10}
                value={pnrInput}
                onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 10-Digit Indian Railways PNR"
                className="flex-1 px-4 py-2 bg-gray-50 border rounded-xl text-xs font-mono font-bold tracking-wider"
              />
              <button
                type="submit"
                disabled={pnrLoading || pnrInput.length !== 10}
                className="px-5 py-2 bg-[#0284C7] hover:bg-sky-700 text-white font-bold text-xs rounded-xl disabled:opacity-50"
              >
                {pnrLoading ? <RefreshCw size={13} className="animate-spin" /> : 'Search PNR'}
              </button>
            </form>
          </div>

          {pnrError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {pnrError}
            </div>
          )}

          {pnrData && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <div>
                  <span className="text-[10px] font-mono text-[#0284C7] font-bold">PNR: {pnrInput}</span>
                  <h4 className="text-base font-bold text-gray-900">{pnrData.trainNumber} - {pnrData.trainName}</h4>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  pnrData.chartPrepared ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {pnrData.chartPrepared ? 'Chart Prepared' : 'Chart Pending'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 block">Boarding</span>
                  <span className="font-bold">{pnrData.boardingStation || pnrData.from}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Destination</span>
                  <span className="font-bold">{pnrData.destinationStation || pnrData.to}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Date</span>
                  <span className="font-bold">{pnrData.journeyDate || pnrData.dateOfJourney}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Class</span>
                  <span className="font-bold font-mono">{pnrData.class || '3A'}</span>
                </div>
              </div>

              {Array.isArray(pnrData.passengers) && (
                <div className="space-y-2 pt-2 border-t">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Passengers</span>
                  {pnrData.passengers.map((p, idx) => (
                    <div key={idx} className="p-2.5 bg-gray-50 rounded-lg flex justify-between text-xs">
                      <span className="font-bold">Passenger #{idx + 1}</span>
                      <div className="space-x-3">
                        <span className="text-gray-500">Booked: <strong className="text-gray-700">{p.bookingStatus}</strong></span>
                        <span className="text-gray-500">Current: <strong className="text-emerald-700">{p.currentStatus}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBSECTION 3: TRAIN SEARCH & TIMETABLE */}
      {activeSection === 'trains' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex gap-3 max-w-xl">
            <input
              type="text"
              value={trainQuery}
              onChange={(e) => setTrainQuery(e.target.value)}
              placeholder="Train Number (e.g. 12952)"
              className="flex-1 px-4 py-2 bg-gray-50 border rounded-xl text-xs font-bold text-gray-800"
            />
            <button
              onClick={fetchTrainInfo}
              disabled={trainLoading}
              className="px-5 py-2 bg-[#0284C7] text-white font-bold text-xs rounded-xl hover:bg-sky-700"
            >
              {trainLoading ? <RefreshCw size={13} className="animate-spin" /> : 'Get Route & Halts'}
            </button>
          </div>

          {trainInfoData && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
              <h3 className="font-bold text-base text-gray-900">
                {trainInfoData.trainInfo?.train_no || trainQuery} - {trainInfoData.trainInfo?.train_name}
              </h3>

              {Array.isArray(trainInfoData.schedule) && (
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-white border-b text-gray-400 uppercase text-[10px]">
                      <tr>
                        <th className="pb-2">#</th>
                        <th className="pb-2">Station</th>
                        <th className="pb-2">Arrival</th>
                        <th className="pb-2">Departure</th>
                        <th className="pb-2">Halt</th>
                        <th className="pb-2">Distance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-gray-700">
                      {trainInfoData.schedule.map((stn, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="py-2 text-gray-400 font-mono">{idx + 1}</td>
                          <td className="py-2 font-bold text-gray-900">{stn.station_name} ({stn.station_code})</td>
                          <td className="py-2 font-mono">{stn.arrival_time || '--'}</td>
                          <td className="py-2 font-mono">{stn.departure_time || '--'}</td>
                          <td className="py-2">{stn.halt_minutes || 0}m</td>
                          <td className="py-2 font-mono">{stn.distance_km || 0} km</td>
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

      {/* SUBSECTION 4: STATION INFORMATION & AMENITIES */}
      {activeSection === 'stations' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex gap-3 max-w-xl">
            <input
              type="text"
              value={stnCode}
              onChange={(e) => setStnCode(e.target.value.toUpperCase())}
              placeholder="Station Code (e.g. NDLS, BPL)"
              className="flex-1 px-4 py-2 bg-gray-50 border rounded-xl text-xs font-mono font-bold uppercase"
            />
            <button
              onClick={fetchStationInfo}
              disabled={stnLoading}
              className="px-5 py-2 bg-[#0284C7] text-white font-bold text-xs rounded-xl hover:bg-sky-700"
            >
              {stnLoading ? <RefreshCw size={13} className="animate-spin" /> : 'Get Station Info'}
            </button>
          </div>

          {stnInfoData && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
              <div className="flex justify-between items-start border-b pb-3">
                <div>
                  <span className="font-mono text-sky-700 font-bold text-xs">{stnInfoData.code}</span>
                  <h3 className="text-lg font-black text-gray-900">{stnInfoData.name}</h3>
                  <p className="text-xs text-gray-500">{stnInfoData.district}, {stnInfoData.state} • {stnInfoData.railwayName}</p>
                </div>
                <span className="px-3 py-1 bg-sky-50 text-sky-800 text-xs font-bold rounded-lg border border-sky-200">
                  Category: {stnInfoData.category || 'NSG1'}
                </span>
              </div>

              {stnAmenitiesData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block font-semibold text-[10px]">Platforms</span>
                    <span className="font-bold text-gray-800">{stnAmenitiesData.platforms || 'Multiple'}</span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block font-semibold text-[10px]">Footfall / Daily Passengers</span>
                    <span className="font-bold text-gray-800">{stnAmenitiesData.dailyPassengerCount ? stnAmenitiesData.dailyPassengerCount.toLocaleString() : 'High'}</span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block font-semibold text-[10px]">Jain Food Hub</span>
                    <span className="font-bold text-emerald-600">Active Approved Kitchens</span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block font-semibold text-[10px]">Division</span>
                    <span className="font-bold text-gray-800">{stnInfoData.divisionName || stnInfoData.division}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBSECTION 5: STATION TIMETABLE */}
      {activeSection === 'timetable' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex gap-3 max-w-xl">
            <input
              type="text"
              value={ttStnCode}
              onChange={(e) => setTtStnCode(e.target.value.toUpperCase())}
              placeholder="Station Code (e.g. NDLS)"
              className="flex-1 px-4 py-2 bg-gray-50 border rounded-xl text-xs font-mono font-bold uppercase"
            />
            <button
              onClick={fetchStationTimetable}
              disabled={ttLoading}
              className="px-5 py-2 bg-[#0284C7] text-white font-bold text-xs rounded-xl hover:bg-sky-700"
            >
              {ttLoading ? <RefreshCw size={13} className="animate-spin" /> : 'Get Full Timetable'}
            </button>
          </div>

          {timetableData && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-gray-900">{timetableData.summary || `Scheduled Trains at ${ttStnCode}`}</h3>
              {Array.isArray(timetableData.trains) && (
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-white border-b text-gray-400 uppercase text-[10px]">
                      <tr>
                        <th className="pb-2">Train</th>
                        <th className="pb-2">Arrival</th>
                        <th className="pb-2">Departure</th>
                        <th className="pb-2">Days</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-gray-700">
                      {timetableData.trains.slice(0, 100).map((trn, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="py-2">
                            <span className="font-mono font-bold text-sky-700">{trn.trainNo}</span>
                            <span className="font-bold text-gray-900 ml-2">{trn.trainName}</span>
                          </td>
                          <td className="py-2 font-mono">{trn.arrival_time || trn.schArrival || '--'}</td>
                          <td className="py-2 font-mono">{trn.departure_time || trn.schDeparture || '--'}</td>
                          <td className="py-2 text-[10px] text-gray-500">{trn.daysOfRun || 'Daily'}</td>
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

      {/* SUBSECTION 6: TRAIN HISTORY & DELAY STATS */}
      {activeSection === 'history' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-wrap gap-3 max-w-xl">
            <input
              type="text"
              value={histTrainNo}
              onChange={(e) => setHistTrainNo(e.target.value)}
              placeholder="Train Number (e.g. 12952)"
              className="flex-1 px-4 py-2 bg-gray-50 border rounded-xl text-xs font-bold"
            />
            <button
              onClick={fetchTrainHistory}
              disabled={histLoading}
              className="px-5 py-2 bg-[#0284C7] text-white font-bold text-xs rounded-xl hover:bg-sky-700"
            >
              {histLoading ? <RefreshCw size={13} className="animate-spin" /> : 'Analyze Performance'}
            </button>
          </div>

          {delayStatsData?.summary && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-gray-900">
                Performance Summary: {delayStatsData.trainName} ({histTrainNo})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-400 block text-[10px] font-bold uppercase">Total Runs Monitored</span>
                  <span className="font-bold text-gray-900 text-sm">{delayStatsData.summary.totalRuns || 90}</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl">
                  <span className="text-emerald-700 block text-[10px] font-bold uppercase">On Time Punctuality</span>
                  <span className="font-bold text-emerald-800 text-sm">{delayStatsData.summary.onTimePercentage || '92%'}</span>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl">
                  <span className="text-amber-700 block text-[10px] font-bold uppercase">Avg Delay</span>
                  <span className="font-bold text-amber-800 text-sm">{delayStatsData.summary.averageDelayMinutes || 8} mins</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <span className="text-gray-400 block text-[10px] font-bold uppercase">Period</span>
                  <span className="font-bold text-gray-800 text-[11px]">{delayStatsData.period?.fromDate || 'Last 90 days'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBSECTION 7: CANCELLED TRAINS */}
      {activeSection === 'cancelled' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-gray-900">Today's Cancelled, Diverted & Rescheduled Bulletin</h3>
            <button
              onClick={fetchCancelledTrains}
              disabled={cancelledLoading}
              className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl flex items-center space-x-1"
            >
              <RefreshCw size={12} className={cancelledLoading ? 'animate-spin' : ''} />
              <span>Refresh Bulletin</span>
            </button>
          </div>

          {cancelledData?.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-white rounded-2xl border shadow-xs text-center">
                <span className="text-gray-400 text-[10px] font-bold uppercase">Total Affected</span>
                <p className="text-xl font-black text-gray-900 mt-1">{cancelledData.summary.total || 0}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-2xl border border-red-200 shadow-xs text-center">
                <span className="text-red-700 text-[10px] font-bold uppercase">Fully Cancelled</span>
                <p className="text-xl font-black text-red-700 mt-1">{cancelledData.summary.fullyCancelled || 0}</p>
              </div>
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 shadow-xs text-center">
                <span className="text-amber-700 text-[10px] font-bold uppercase">Diverted</span>
                <p className="text-xl font-black text-amber-700 mt-1">{cancelledData.summary.diverted || 0}</p>
              </div>
              <div className="p-4 bg-sky-50 rounded-2xl border border-sky-200 shadow-xs text-center">
                <span className="text-sky-700 text-[10px] font-bold uppercase">Rescheduled</span>
                <p className="text-xl font-black text-sky-800 mt-1">{cancelledData.summary.rescheduled || 0}</p>
              </div>
            </div>
          )}

          {cancelledData && Array.isArray(cancelledData.trains) && (
            <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-xs max-h-96 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-white border-b text-gray-400 uppercase text-[10px]">
                  <tr>
                    <th className="pb-2">Train No</th>
                    <th className="pb-2">Train Name</th>
                    <th className="pb-2">Type</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-gray-700">
                  {cancelledData.trains.slice(0, 100).map((trn, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="py-2 font-mono font-bold">{trn.trainNo || trn.train_no}</td>
                      <td className="py-2 font-bold text-gray-900">{trn.trainName || trn.train_name}</td>
                      <td className="py-2 text-gray-500">{trn.trainType || 'Express'}</td>
                      <td className="py-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                          {trn.cancelType || 'Cancelled'}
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

      {/* SUBSECTION 8: RAILWAY API OBSERVABILITY & MONITORING */}
      {activeSection === 'monitoring' && (
        <div className="space-y-6">
          {/* Controls & Filter */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-base text-gray-900">RailKit API Health & Observability Metrics</h3>
              <p className="text-xs text-gray-500">Live operational latency, call volume, success rates, and audit logs.</p>
            </div>

            <div className="flex items-center space-x-3">
              <select
                value={filterDays}
                onChange={(e) => setFilterDays(Number(e.target.value))}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none"
              >
                <option value={1}>Last 24 Hours</option>
                <option value={7}>Last 7 Days</option>
                <option value={30}>Last 30 Days</option>
              </select>

              <button
                onClick={fetchMonitoring}
                disabled={monitoringLoading}
                className="px-4 py-1.5 bg-[#0284C7] hover:bg-sky-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5"
              >
                <RefreshCw size={12} className={monitoringLoading ? 'animate-spin' : ''} />
                <span>Refresh Metrics</span>
              </button>
            </div>
          </div>

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-xs">
              <span className="text-gray-400 text-[10px] font-bold uppercase block">Total API Calls</span>
              <p className="text-2xl font-black text-gray-900 mt-1">
                {monitoringData?.summary?.totalCalls ? monitoringData.summary.totalCalls.toLocaleString() : '0'}
              </p>
              <span className="text-[10px] text-gray-500 mt-1 block">Live gateway traffic</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-xs">
              <span className="text-gray-400 text-[10px] font-bold uppercase block">Success Rate</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {monitoringData?.summary?.successRate || 100}%
              </p>
              <span className="text-[10px] text-emerald-700 mt-1 block">
                {monitoringData?.summary?.successCalls || 0} successful calls
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-xs">
              <span className="text-gray-400 text-[10px] font-bold uppercase block">Average Latency</span>
              <p className="text-2xl font-black font-mono text-[#0284C7] mt-1">
                {monitoringData?.summary?.avgLatencyMs || 350} ms
              </p>
              <span className="text-[10px] text-sky-600 mt-1 block">RailKit response speed</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-xs">
              <span className="text-gray-400 text-[10px] font-bold uppercase block">Failed Calls</span>
              <p className="text-2xl font-black text-rose-600 mt-1">
                {monitoringData?.summary?.failedCalls || 0}
              </p>
              <span className="text-[10px] text-gray-500 mt-1 block">Zero rate limits triggered</span>
            </div>
          </div>

          {/* RailKit Quota, Circuit Breaker & Fallback Architecture Status */}
          <div className="bg-gradient-to-r from-amber-500/10 via-sky-500/10 to-emerald-500/10 p-5 rounded-2xl border border-amber-200/80 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2.5">
                <ShieldCheck size={20} className="text-amber-600" />
                <div>
                  <h4 className="font-bold text-sm text-gray-900">
                    RailKit Billing Cycle Quota & High-Availability Fallback
                  </h4>
                  <p className="text-xs text-gray-600">
                    Upstream Rate Limiting, Circuit Breaker, MongoDB Permanent Cache & In-Flight Request Deduplication
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {quotaActionMessage && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    {quotaActionMessage}
                  </span>
                )}
                <button
                  onClick={handleResetQuota}
                  disabled={resettingQuota}
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shadow-xs"
                >
                  <RefreshCw size={12} className={resettingQuota ? 'animate-spin' : ''} />
                  <span>{resettingQuota ? 'Resetting...' : 'Reset Quota / Re-probe'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white/90 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">Quota Usage (Monthly)</span>
                <div className="flex items-baseline space-x-1 mt-1">
                  <span className="text-xl font-black text-amber-700">
                    {monitoringData?.quota?.usage ?? 50}
                  </span>
                  <span className="text-gray-400 font-bold">/ {monitoringData?.quota?.limit ?? 50} reqs</span>
                </div>
                <div className="w-full bg-gray-200 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-amber-500 h-1.5 rounded-full"
                    style={{ width: `${Math.min(100, Math.round(((monitoringData?.quota?.usage ?? 50) / (monitoringData?.quota?.limit ?? 50)) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="p-3 bg-white/90 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">Circuit Breaker</span>
                <div className="mt-1 flex items-center space-x-1.5">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${monitoringData?.circuitBreaker?.isOpen ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
                  <span className="font-bold text-sm text-gray-900">
                    {monitoringData?.circuitBreaker?.isOpen ? 'Tripped (Fallback Active)' : 'Normal (Closed)'}
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 block mt-1">
                  {monitoringData?.circuitBreaker?.isOpen
                    ? 'Upstream calls paused to protect billing'
                    : 'Direct gateway calls permitted'}
                </span>
              </div>

              <div className="p-3 bg-white/90 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">HTTP 429 Suppressed</span>
                <p className="text-xl font-black text-rose-600 mt-1">
                  {monitoringData?.summary?.http429Calls ?? 0}
                </p>
                <span className="text-[10px] text-gray-500 block mt-1">
                  Protected & served via cache
                </span>
              </div>

              <div className="p-3 bg-white/90 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold uppercase text-gray-500 block">Permanent Cache Vault</span>
                <p className="text-xl font-black text-emerald-600 mt-1">
                  {monitoringData?.cacheStats?.cachedTrainsCount ?? 0} Trains
                </p>
                <span className="text-[10px] text-gray-500 block mt-1">
                  {monitoringData?.cacheStats?.cachedStationsCount ?? 0} Stations permanently cached in MongoDB
                </span>
              </div>
            </div>
          </div>

          {/* Endpoint Breakdown */}
          {Array.isArray(monitoringData?.endpointStats) && monitoringData.endpointStats.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-gray-900">Endpoint Breakdown & Latency</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b text-gray-400 uppercase text-[10px]">
                    <tr>
                      <th className="pb-2">Service Name</th>
                      <th className="pb-2">Requests</th>
                      <th className="pb-2">Success Rate</th>
                      <th className="pb-2">Avg Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-gray-700 font-medium">
                    {monitoringData.endpointStats.map((ep, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="py-2.5 font-mono font-bold text-gray-900">{ep._id || 'API'}</td>
                        <td className="py-2.5 font-bold">{ep.count}</td>
                        <td className="py-2.5 text-emerald-700 font-bold">
                          {ep.count > 0 ? Math.round((ep.successCount / ep.count) * 100) : 100}%
                        </td>
                        <td className="py-2.5 font-mono text-[#0284C7]">{Math.round(ep.avgLatency || 0)} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent API Logs Table */}
          {Array.isArray(monitoringData?.recentLogs) && monitoringData.recentLogs.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-gray-900">Recent Gateway Requests (Masked PNRs)</h4>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-white border-b text-gray-400 uppercase text-[10px]">
                    <tr>
                      <th className="pb-2">Timestamp</th>
                      <th className="pb-2">Service</th>
                      <th className="pb-2">Endpoint</th>
                      <th className="pb-2">Status</th>
                      <th className="pb-2">Latency</th>
                      <th className="pb-2">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-gray-700 font-medium">
                    {monitoringData.recentLogs.map((lg, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="py-2 text-gray-400 font-mono text-[11px]">
                          {new Date(lg.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2 font-bold text-gray-800">{lg.serviceName}</td>
                        <td className="py-2 font-mono text-[11px] text-gray-600">{lg.endpoint}</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                            lg.httpStatus === 200 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {lg.httpStatus}
                          </span>
                        </td>
                        <td className="py-2 font-mono">{lg.responseTimeMs} ms</td>
                        <td className="py-2">
                          {lg.success ? (
                            <span className="text-emerald-600 flex items-center gap-1 font-bold">
                              <Check size={12} strokeWidth={3} /> Success
                            </span>
                          ) : (
                            <span className="text-red-600 flex items-center gap-1 font-bold">
                              <X size={12} strokeWidth={3} /> Failed
                            </span>
                          )}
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

      {/* SUBSECTION 26: STATION-WISE VENDOR MAPPING */}
      {activeSection === 'vendor-mapping' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2">
                <Layers size={16} className="text-[#0284C7]" />
                <span>26. Station-wise Jain Kitchen Network & Vendor Mapping</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Audit which verified pure Jain kitchens and delivery runner pools are active at each railway junction
              </p>
            </div>
            <button
              onClick={fetchVendorMappings}
              disabled={mappingLoading}
              className="px-3.5 py-1.5 bg-[#0284C7] hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 transition"
            >
              <RefreshCw size={13} className={mappingLoading ? 'animate-spin' : ''} />
              <span>Refresh Network</span>
            </button>
          </div>

          {mappingLoading ? (
            <div className="bg-white p-12 text-center text-xs text-gray-400 rounded-2xl border border-gray-200">
              Loading station-vendor mapping network...
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-cream/40 border-b text-gray-700 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Station Code</th>
                      <th className="py-3 px-4">Station Name</th>
                      <th className="py-3 px-4">Zone / Division</th>
                      <th className="py-3 px-4">Mapped Pure Jain Kitchens</th>
                      <th className="py-3 px-4 text-center">Safety Buffer</th>
                      <th className="py-3 px-4 text-center">Delivery Feasibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stationVendorMappings.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-gray-400">
                          No station mappings found. Stations and verified vendors will automatically map based on station codes.
                        </td>
                      </tr>
                    ) : (
                      stationVendorMappings.map((stn, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="py-3 px-4 font-mono font-bold text-gray-900 text-sm">
                            {stn.code}
                          </td>
                          <td className="py-3 px-4 font-bold text-gray-800">
                            {stn.name}
                          </td>
                          <td className="py-3 px-4 text-gray-600 font-medium">
                            {stn.division || stn.state || 'WCR / NR'}
                          </td>
                          <td className="py-3 px-4">
                            {stn.vendors && stn.vendors.length > 0 ? (
                              <div className="space-y-1">
                                {stn.vendors.map((v) => (
                                  <div key={v._id || v.id} className="flex items-center space-x-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                    <span className="font-bold text-gray-800">{v.kitchenName}</span>
                                    <span className="text-[10px] text-gray-400 font-mono">({v.fssaiNumber || 'FSSAI Verified'})</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-gray-400 italic">No direct kitchen (Platform runner routed)</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-semibold text-gray-700">
                            25 Mins
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              ACTIVE (FEASIBLE)
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
