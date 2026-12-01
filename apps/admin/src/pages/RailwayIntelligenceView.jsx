import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { getSocket, subscribeToRealtimeUpdates } from '../services/socket';
import {
  LayoutDashboard,
  Navigation,
  Ticket,
  Train,
  MapPin,
  Store,
  Clock,
  History,
  AlertOctagon,
  Activity,
  Wifi,
  WifiOff,
  AlertTriangle
} from 'lucide-react';
import TrainRouteModal from '../components/railway/TrainRouteModal';
import {
  RailwayDashboardSection,
  LiveTrainTrackingSection,
  PnrEnquirySection,
  TrainSearchSection
} from '../components/railway/RailwayDashboardAndOperations';
import {
  StationInformationSection,
  StationTimetableSection,
  TrainHistorySection,
  CancelledDivertedSection,
  RailwayMonitoringSection,
  VendorMappingSection
} from '../components/railway/RailwayNetworkAndMonitoring';

const TABS = [
  { id: 'dashboard', label: '0. Dashboard Overview', icon: LayoutDashboard, path: '/admin/railway' },
  { id: 'tracking', label: '1. Live Train Tracking', icon: Navigation, path: '/admin/railway/tracking' },
  { id: 'pnr', label: '2. PNR Enquiry', icon: Ticket, path: '/admin/railway/pnr' },
  { id: 'trains', label: '3. Train Search', icon: Train, path: '/admin/railway/trains' },
  { id: 'stations', label: '4. Station Information', icon: MapPin, path: '/admin/railway/stations' },
  { id: 'vendor-mapping', label: '26. Station Vendor Mapping', icon: Store, path: '/admin/railway/vendor-mapping' },
  { id: 'timetable', label: '5. Station Timetable', icon: Clock, path: '/admin/railway/timetable' },
  { id: 'history', label: '6. Train History', icon: History, path: '/admin/railway/history' },
  { id: 'cancelled', label: '7. Cancelled & Diverted', icon: AlertOctagon, path: '/admin/railway/cancelled' },
  { id: 'monitoring', label: '8. Railway API Monitoring', icon: Activity, path: '/admin/railway/monitoring' }
];

export default function RailwayIntelligenceView({ defaultSection = 'dashboard' }) {
  const { sub } = useParams();
  const navigate = useNavigate();

  const validTabIds = new Set(TABS.map((t) => t.id));
  const resolvedSection = sub && validTabIds.has(sub) ? sub : defaultSection;
  const [activeTab, setActiveTab] = useState(resolvedSection);

  useEffect(() => {
    setActiveTab(resolvedSection);
  }, [resolvedSection]);

  // Global Modal & Feedback
  const [routeModalTrain, setRouteModalTrain] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  const notify = useCallback((type, text) => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 5000);
  }, []);

  // 0. Dashboard Overview
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const res = await api.get('/admin/railway/dashboard');
      setDashboardData(res?.data ?? res);
    } catch (err) {
      setDashboardError(err?.message || 'Unable to load railway overview.');
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  // 1. Live Train Tracking
  const [trackTrainNo, setTrackTrainNo] = useState('12952');
  const [trackDate, setTrackDate] = useState('');
  const [trackVersion, setTrackVersion] = useState('V1');
  const [liveData, setLiveData] = useState(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');

  const handleTrackTrain = useCallback(async (overrideNo) => {
    const tNo = String(overrideNo || trackTrainNo || '').trim();
    if (!tNo) {
      setTrackError('Please enter a valid train number.');
      return;
    }
    setTrackLoading(true);
    setTrackError('');
    try {
      const qs = new URLSearchParams({ version: trackVersion });
      if (trackDate.trim()) qs.set('date', trackDate.trim());
      const res = await api.get(`/railway/trains/${tNo}/live?${qs.toString()}`);
      setLiveData(res?.data ?? res);
    } catch (err) {
      setTrackError(err?.message || 'Unable to retrieve live or scheduled status.');
    } finally {
      setTrackLoading(false);
    }
  }, [trackTrainNo, trackDate, trackVersion]);

  // 2. Audited PNR Enquiry
  const [pnrInput, setPnrInput] = useState('');
  const [pnrData, setPnrData] = useState(null);
  const [pnrLoading, setPnrLoading] = useState(false);
  const [pnrError, setPnrError] = useState('');

  const handleLookupPNR = async () => {
    const clean = pnrInput.trim();
    if (!/^\d{10}$/.test(clean)) {
      setPnrError('Please enter a valid 10-digit numeric PNR.');
      return;
    }
    setPnrLoading(true);
    setPnrError('');
    try {
      const res = await api.post('/admin/railway/pnr', { pnr: clean });
      setPnrData(res?.data ?? res);
    } catch (err) {
      setPnrError(err?.message || 'Unable to look up PNR manifest.');
    } finally {
      setPnrLoading(false);
    }
  };

  // 3. Train Search
  const [trainQuery, setTrainQuery] = useState('');
  const [fromStation, setFromStation] = useState('NDLS');
  const [toStation, setToStation] = useState('BPL');
  const [betweenDate, setBetweenDate] = useState('');
  const [trainResults, setTrainResults] = useState([]);
  const [trainSearchLoading, setTrainSearchLoading] = useState(false);
  const [trainSearchError, setTrainSearchError] = useState('');

  const handleTrainSearch = useCallback(async (mode = 'keyword') => {
    setTrainSearchLoading(true);
    setTrainSearchError('');
    try {
      const qs = new URLSearchParams();
      if (mode === 'between') {
        qs.set('from', fromStation.trim());
        qs.set('to', toStation.trim());
        if (betweenDate.trim()) qs.set('date', betweenDate.trim());
      } else {
        qs.set('q', trainQuery.trim());
      }
      const res = await api.get(`/admin/railway/trains/search?${qs.toString()}`);
      const payload = res?.data ?? res;
      setTrainResults(payload?.trains || []);
    } catch (err) {
      setTrainSearchError(err?.message || 'Train search failed.');
    } finally {
      setTrainSearchLoading(false);
    }
  }, [fromStation, toStation, betweenDate, trainQuery]);

  // 4. Station Information
  const [stationQuery, setStationQuery] = useState('BPL');
  const [stationData, setStationData] = useState(null);
  const [stationLoading, setStationLoading] = useState(false);
  const [stationError, setStationError] = useState('');

  const handleStationLookup = useCallback(async (overrideCode) => {
    const q = String(overrideCode || stationQuery || '').trim();
    if (!q) return;
    setStationLoading(true);
    setStationError('');
    try {
      const res = await api.get(`/admin/railway/stations/${encodeURIComponent(q)}`);
      setStationData(res?.data ?? res);
    } catch (err) {
      setStationError(err?.message || 'Unable to load station details.');
    } finally {
      setStationLoading(false);
    }
  }, [stationQuery]);

  // 5. Station Timetable
  const [ttStationCode, setTtStationCode] = useState('BPL');
  const [ttData, setTtData] = useState(null);
  const [ttLoading, setTtLoading] = useState(false);
  const [ttError, setTtError] = useState('');

  const handleFetchTimetable = useCallback(async (overrideCode) => {
    const code = String(overrideCode || ttStationCode || '').trim().toUpperCase();
    if (!code) return;
    setTtLoading(true);
    setTtError('');
    try {
      const res = await api.get(`/railway/stations/${encodeURIComponent(code)}/timetable`);
      setTtData(res?.data ?? res);
    } catch (err) {
      setTtError(err?.message || 'Unable to retrieve station timetable.');
    } finally {
      setTtLoading(false);
    }
  }, [ttStationCode]);

  // 6. Train History & Delays
  const [histTrainNo, setHistTrainNo] = useState('12952');
  const [histRange, setHistRange] = useState('90d');
  const [histCustomStart, setHistCustomStart] = useState('');
  const [histCustomEnd, setHistCustomEnd] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [delayStats, setDelayStats] = useState(null);
  const [histLoading, setHistLoading] = useState(false);
  const [histError, setHistError] = useState('');

  const handleFetchHistory = useCallback(async () => {
    const no = String(histTrainNo || '').trim();
    if (!no) return;
    setHistLoading(true);
    setHistError('');
    try {
      const qs = new URLSearchParams({ range: histRange });
      if (histRange === 'custom' && histCustomStart) {
        qs.set('customStart', histCustomStart);
        if (histCustomEnd) qs.set('customEnd', histCustomEnd);
      }
      const [hRes, dRes] = await Promise.all([
        api.get(`/railway/trains/${encodeURIComponent(no)}/history?${qs.toString()}`),
        api.get(`/railway/trains/${encodeURIComponent(no)}/delays?${qs.toString()}`)
      ]);
      setHistoryData(hRes?.data ?? hRes);
      setDelayStats(dRes?.data ?? dRes);
    } catch (err) {
      setHistError(err?.message || 'Unable to load persisted historical analytics.');
    } finally {
      setHistLoading(false);
    }
  }, [histTrainNo, histRange, histCustomStart, histCustomEnd]);

  // 7. Cancelled & Diverted
  const [cancelDate, setCancelDate] = useState('');
  const [cancelStatusFilter, setCancelStatusFilter] = useState('ALL');
  const [cancelTrainFilter, setCancelTrainFilter] = useState('');
  const [cancelStationFilter, setCancelStationFilter] = useState('');
  const [bulletinData, setBulletinData] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const handleFetchCancelled = useCallback(async () => {
    setCancelLoading(true);
    setCancelError('');
    try {
      const qs = new URLSearchParams({ statusFilter: cancelStatusFilter });
      if (cancelDate.trim()) qs.set('date', cancelDate.trim());
      if (cancelTrainFilter.trim()) qs.set('trainFilter', cancelTrainFilter.trim());
      if (cancelStationFilter.trim()) qs.set('stationFilter', cancelStationFilter.trim());
      const res = await api.get(`/admin/railway/cancelled?${qs.toString()}`);
      setBulletinData(res?.data ?? res);
    } catch (err) {
      setCancelError(err?.message || 'Unable to retrieve disruption bulletin.');
    } finally {
      setCancelLoading(false);
    }
  }, [cancelDate, cancelStatusFilter, cancelTrainFilter, cancelStationFilter]);

  // 8. Railway API Monitoring
  const [monitoringData, setMonitoringData] = useState(null);
  const [monLoading, setMonLoading] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const loadMonitoring = useCallback(async () => {
    setMonLoading(true);
    try {
      const res = await api.get('/admin/railway/monitoring?days=7');
      setMonitoringData(res?.data ?? res);
    } catch (err) {
      console.error('Monitoring load error:', err);
    } finally {
      setMonLoading(false);
    }
  }, []);

  const handleTestConnection = async () => {
    setTestingConn(true);
    setTestResult(null);
    try {
      const res = await api.post('/admin/railway/test-connection');
      setTestResult(res?.data ?? res);
      loadMonitoring();
    } catch (err) {
      setTestResult({ success: false, healthStatus: 'ERROR', error: err?.message || 'Connection test failed.' });
    } finally {
      setTestingConn(false);
    }
  };

  const handleResetBreaker = async () => {
    try {
      await api.post('/admin/railway/reset-quota');
      notify('success', 'Internal circuit breaker reset & upstream gateway re-probed.');
      loadMonitoring();
    } catch (err) {
      notify('error', err?.message || 'Failed to reset internal circuit breaker.');
    }
  };

  // 26. Station Vendor Mapping
  const [mappingData, setMappingData] = useState(null);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [mappingError, setMappingError] = useState('');
  const [mapSearch, setMapSearch] = useState('');
  const [mapCity, setMapCity] = useState('');
  const [mapState, setMapState] = useState('');
  const [mapStatus, setMapStatus] = useState('ALL');

  const loadVendorMappings = useCallback(async () => {
    setMappingLoading(true);
    setMappingError('');
    try {
      const qs = new URLSearchParams({ statusFilter: mapStatus });
      if (mapSearch.trim()) qs.set('search', mapSearch.trim());
      if (mapCity) qs.set('city', mapCity);
      if (mapState) qs.set('state', mapState);
      const res = await api.get(`/admin/railway/vendor-mapping?${qs.toString()}`);
      setMappingData(res?.data ?? res);
    } catch (err) {
      setMappingError(err?.message || 'Unable to load station vendor mappings.');
    } finally {
      setMappingLoading(false);
    }
  }, [mapSearch, mapCity, mapState, mapStatus]);

  const handleMutateMapping = async ({ vendorId, stationCode, action }) => {
    setMappingError('');
    try {
      await api.post('/admin/railway/vendor-mapping', { vendorId, stationCode, action });
      notify('success', `Station ${stationCode} vendor mapping ${action === 'ADD' ? 'added' : 'removed'} and audited.`);
      loadVendorMappings();
    } catch (err) {
      setMappingError(err?.message || 'Failed to update station-vendor mapping.');
    }
  };

  // Initial & Tab-Driven Loads
  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  useEffect(() => {
    if (activeTab === 'dashboard') loadDashboard();
    if (activeTab === 'trains' && trainResults.length === 0) handleTrainSearch('keyword');
    if (activeTab === 'stations' && !stationData) handleStationLookup('BPL');
    if (activeTab === 'timetable' && !ttData) handleFetchTimetable('BPL');
    if (activeTab === 'history' && !historyData) handleFetchHistory();
    if (activeTab === 'cancelled' && !bulletinData) handleFetchCancelled();
    if (activeTab === 'monitoring') loadMonitoring();
    if (activeTab === 'vendor-mapping') loadVendorMappings();
  }, [
    activeTab,
    loadDashboard,
    handleTrainSearch,
    handleStationLookup,
    handleFetchTimetable,
    handleFetchHistory,
    handleFetchCancelled,
    loadMonitoring,
    loadVendorMappings,
    trainResults.length,
    stationData,
    ttData,
    historyData,
    bulletinData
  ]);

  // Auto-refresh interval when enabled
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      if (activeTab === 'dashboard') loadDashboard();
      if (activeTab === 'monitoring') loadMonitoring();
    }, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, activeTab, loadDashboard, loadMonitoring]);

  // Real-time Socket.IO Sync
  useEffect(() => {
    const sock = getSocket();
    const onHealth = () => loadMonitoring();
    const onTrainStatus = (ev) => {
      if (activeTab === 'dashboard') loadDashboard();
      if (activeTab === 'tracking' && ev?.trainNumber === trackTrainNo) handleTrackTrain(trackTrainNo);
    };
    const onDelay = () => {
      if (activeTab === 'dashboard') loadDashboard();
    };
    const onCancelled = () => {
      if (activeTab === 'cancelled') handleFetchCancelled();
      if (activeTab === 'dashboard') loadDashboard();
    };
    const onStation = () => {
      if (activeTab === 'vendor-mapping') loadVendorMappings();
    };

    if (sock) {
      sock.on('railway:api:health', onHealth);
      sock.on('railway:api:quota', onHealth);
      sock.on('railway:quota_status', onHealth);
      sock.on('railway:train:status', onTrainStatus);
      sock.on('railway:train:delay', onDelay);
      sock.on('railway:train:cancelled', onCancelled);
      sock.on('railway:station:updates', onStation);
    }

    const unsubGlobal = subscribeToRealtimeUpdates(() => {
      loadMonitoring();
    });

    return () => {
      if (sock) {
        sock.off('railway:api:health', onHealth);
        sock.off('railway:api:quota', onHealth);
        sock.off('railway:quota_status', onHealth);
        sock.off('railway:train:status', onTrainStatus);
        sock.off('railway:train:delay', onDelay);
        sock.off('railway:train:cancelled', onCancelled);
        sock.off('railway:station:updates', onStation);
      }
      if (typeof unsubGlobal === 'function') unsubGlobal();
    };
  }, [activeTab, trackTrainNo, loadMonitoring, loadDashboard, handleTrackTrain, handleFetchCancelled, loadVendorMappings]);

  const jumpToTracking = (no) => {
    setTrackTrainNo(String(no));
    setActiveTab('tracking');
    navigate('/admin/railway/tracking');
    handleTrackTrain(String(no));
  };

  const jumpToTimetable = (code) => {
    setTtStationCode(String(code).toUpperCase());
    setActiveTab('timetable');
    navigate('/admin/railway/timetable');
    handleFetchTimetable(String(code).toUpperCase());
  };

  const apiHealth = monitoringData?.healthStatus || dashboardData?.overview?.apiAvailability || 'CONNECTED';
  const quotaUsed = monitoringData?.quota?.used ?? monitoringData?.quota?.usage ?? 0;
  const quotaLimit = monitoringData?.quota?.limit ?? 50;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0a2342] via-[#0e3a6e] to-[#0284c7] p-6 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold tracking-wider uppercase">
            RAILWAY INTELLIGENCE ERP • Powered by Official RailKit SDK
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-2 tracking-tight">
            Indian Railway Intelligence & Live Gateway
          </h1>
          <p className="text-xs md:text-sm text-blue-100 mt-1">
            Real-time CRIS / IRCTC train tracking, audited PNR manifests, station timetables, vendor mapping & API telemetry.
          </p>
        </div>

        <div
          className={`px-4 py-2.5 rounded-2xl border backdrop-blur-sm text-right ${
            apiHealth === 'CONNECTED' || apiHealth === 'UP'
              ? 'bg-emerald-500/20 border-emerald-300/40'
              : apiHealth === 'RATE_LIMITED'
              ? 'bg-amber-500/20 border-amber-300/40'
              : 'bg-rose-500/20 border-rose-300/40'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100">API GATEWAY STATUS</p>
          <div className="flex items-center justify-end gap-1.5 mt-0.5 text-sm font-extrabold">
            {apiHealth === 'CONNECTED' || apiHealth === 'UP' ? (
              <Wifi className="w-4 h-4 text-emerald-300" />
            ) : apiHealth === 'RATE_LIMITED' ? (
              <AlertTriangle className="w-4 h-4 text-amber-300" />
            ) : (
              <WifiOff className="w-4 h-4 text-rose-300" />
            )}
            <span>{apiHealth}</span>
          </div>
          <p className="text-[11px] text-blue-100 mt-0.5">
            Quota: {quotaUsed}/{quotaLimit}
          </p>
        </div>
      </div>

      {toastMsg && (
        <div className={`p-3.5 rounded-xl border text-xs font-bold ${
          toastMsg.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {toastMsg.text}
        </div>
      )}

      {/* Horizontal Module Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                navigate(t.path);
              }}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition border ${
                active
                  ? 'bg-[#0284c7] text-white border-[#0284c7] shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Section */}
      {activeTab === 'dashboard' && (
        <RailwayDashboardSection
          dashboardData={dashboardData}
          loading={dashboardLoading}
          error={dashboardError}
          autoRefresh={autoRefresh}
          setAutoRefresh={setAutoRefresh}
          onRefresh={loadDashboard}
          onSelectTrainForTracking={jumpToTracking}
          onOpenRouteModal={(no) => setRouteModalTrain(no)}
          onNavigateSection={(sec) => {
            setActiveTab(sec);
            const found = TABS.find((x) => x.id === sec);
            if (found) navigate(found.path);
          }}
        />
      )}

      {activeTab === 'tracking' && (
        <LiveTrainTrackingSection
          trainNo={trackTrainNo}
          setTrainNo={setTrackTrainNo}
          journeyDate={trackDate}
          setJourneyDate={setTrackDate}
          version={trackVersion}
          setVersion={setTrackVersion}
          liveData={liveData}
          loading={trackLoading}
          error={trackError}
          onTrack={() => handleTrackTrain()}
          onOpenRouteModal={(no) => setRouteModalTrain(no)}
        />
      )}

      {activeTab === 'pnr' && (
        <PnrEnquirySection
          pnrInput={pnrInput}
          setPnrInput={setPnrInput}
          pnrData={pnrData}
          loading={pnrLoading}
          error={pnrError}
          onLookup={handleLookupPNR}
          onSelectTrainForTracking={jumpToTracking}
        />
      )}

      {activeTab === 'trains' && (
        <TrainSearchSection
          searchQuery={trainQuery}
          setSearchQuery={setTrainQuery}
          fromStation={fromStation}
          setFromStation={setFromStation}
          toStation={toStation}
          setToStation={setToStation}
          journeyDate={betweenDate}
          setJourneyDate={setBetweenDate}
          results={trainResults}
          loading={trainSearchLoading}
          error={trainSearchError}
          onSearch={handleTrainSearch}
          onOpenRouteModal={(no) => setRouteModalTrain(no)}
          onSelectTrainForTracking={jumpToTracking}
        />
      )}

      {activeTab === 'stations' && (
        <StationInformationSection
          stationQuery={stationQuery}
          setStationQuery={setStationQuery}
          stationData={stationData}
          loading={stationLoading}
          error={stationError}
          onLookup={() => handleStationLookup()}
          onOpenRouteModal={(no) => setRouteModalTrain(no)}
          onNavigateTimetable={jumpToTimetable}
        />
      )}

      {activeTab === 'timetable' && (
        <StationTimetableSection
          stationCode={ttStationCode}
          setStationCode={setTtStationCode}
          timetableData={ttData}
          loading={ttLoading}
          error={ttError}
          onFetch={() => handleFetchTimetable()}
          onOpenRouteModal={(no) => setRouteModalTrain(no)}
        />
      )}

      {activeTab === 'history' && (
        <TrainHistorySection
          trainNo={histTrainNo}
          setTrainNo={setHistTrainNo}
          range={histRange}
          setRange={setHistRange}
          customStart={histCustomStart}
          setCustomStart={setHistCustomStart}
          customEnd={histCustomEnd}
          setCustomEnd={setHistCustomEnd}
          historyData={historyData}
          delayStats={delayStats}
          loading={histLoading}
          error={histError}
          onFetch={handleFetchHistory}
        />
      )}

      {activeTab === 'cancelled' && (
        <CancelledDivertedSection
          dateFilter={cancelDate}
          setDateFilter={setCancelDate}
          statusFilter={cancelStatusFilter}
          setStatusFilter={setCancelStatusFilter}
          trainFilter={cancelTrainFilter}
          setTrainFilter={setCancelTrainFilter}
          stationFilter={cancelStationFilter}
          setStationFilter={setCancelStationFilter}
          bulletinData={bulletinData}
          loading={cancelLoading}
          error={cancelError}
          onFetch={handleFetchCancelled}
          onNavigateOrders={() => navigate('/admin/orders')}
        />
      )}

      {activeTab === 'monitoring' && (
        <RailwayMonitoringSection
          monitoringData={monitoringData}
          loading={monLoading}
          testing={testingConn}
          testResult={testResult}
          onRefresh={loadMonitoring}
          onTestConnection={handleTestConnection}
          onResetBreaker={handleResetBreaker}
        />
      )}

      {activeTab === 'vendor-mapping' && (
        <VendorMappingSection
          mappingData={mappingData}
          loading={mappingLoading}
          error={mappingError}
          search={mapSearch}
          setSearch={setMapSearch}
          city={mapCity}
          setCity={setMapCity}
          stateFilter={mapState}
          setStateFilter={setMapState}
          statusFilter={mapStatus}
          setStatusFilter={setMapStatus}
          onRefresh={loadVendorMappings}
          onMutateMapping={handleMutateMapping}
        />
      )}

      {/* Train Route Profile Modal */}
      {routeModalTrain && (
        <TrainRouteModal
          trainNumber={routeModalTrain}
          onClose={() => setRouteModalTrain(null)}
          onTrackLive={jumpToTracking}
        />
      )}
    </div>
  );
}
