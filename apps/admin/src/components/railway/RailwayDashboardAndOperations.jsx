import React, { useMemo, useState } from 'react';
import {
  Activity,
  Train,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  FileText,
  FileSpreadsheet,
  FileDown,
  ShieldCheck,
  Navigation,
  ArrowRight,
  Radio,
  Users,
  Ticket
} from 'lucide-react';
import RailwayMapWidget from './RailwayMapWidget';
import { exportLiveTrainPerformance, exportRailwayDataset } from './RailwayReportsHelper';

function StatusBadge({ status }) {
  const s = String(status || 'UP').toUpperCase();
  if (s === 'CONNECTED' || s === 'UP' || s === 'ONLINE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        ONLINE (RailKit)
      </span>
    );
  }
  if (s === 'RATE_LIMITED' || s === 'QUOTA_EXHAUSTED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
        <AlertTriangle className="w-3.5 h-3.5" />
        RATE_LIMITED (Quota 50/50)
      </span>
    );
  }
  if (s === 'AUTH_ERROR') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
        <XCircle className="w-3.5 h-3.5" />
        AUTH_ERROR
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
      <Activity className="w-3.5 h-3.5" />
      {s}
    </span>
  );
}

export function RailwayDashboardSection({
  dashboardData,
  loading,
  error,
  autoRefresh,
  setAutoRefresh,
  onRefresh,
  onSelectTrainForTracking,
  onOpenRouteModal,
  onNavigateSection
}) {
  const ov = dashboardData?.overview || {};
  const feed = dashboardData?.operationalFeed || [];
  const orders = dashboardData?.activeMonitoredOrders || [];

  const kpiCards = [
    { label: 'Monitored Trains', value: ov.totalMonitoredTrains ?? 0, sub: 'Active master registry', icon: Train, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Monitored Stations', value: ov.monitoredStationsCount ?? 0, sub: 'Service hubs', icon: MapPin, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Running / Active', value: ov.currentlyRunningTrains ?? 0, sub: 'Live snapshots & active orders', icon: Navigation, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Delayed (>5m)', value: ov.delayedTrains ?? 0, sub: 'Requiring SLA watch', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Cancelled Trains', value: ov.cancelledTrains ?? 0, sub: 'Recorded disruptions', icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'Diverted / Resch.', value: `${ov.divertedTrains ?? 0} / ${ov.rescheduledTrains ?? 0}`, sub: 'Route/timing changes', icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'In-Transit Orders', value: ov.arrivingAtMonitoredStations ?? 0, sub: 'Arriving for delivery', icon: Activity, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: 'Active Orders', value: ov.departingOrDelivered ?? 0, sub: 'Open passenger meals', icon: Ticket, color: 'text-violet-600', bg: 'bg-violet-50' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={ov.apiAvailability} />
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Avg Latency:</span> {ov.apiLatencyMs ?? 0}ms
          </div>
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Quota:</span> {ov.quota?.used ?? ov.quota?.usage ?? 0}/{ov.quota?.limit ?? 50}
          </div>
          <div className="text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Last Sync:</span>{' '}
            {ov.lastSuccessfulSync ? new Date(ov.lastSuccessfulSync).toLocaleString('en-IN') : 'Waiting for upstream sync'}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            Auto-refresh (30s)
          </label>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2342] text-white text-xs font-bold hover:bg-blue-900 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Overview
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:border-blue-300 transition">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{c.label}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{c.value}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{c.sub}</p>
                </div>
                <div className={`w-9 h-9 rounded-xl ${c.bg} ${c.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Live Operational Events Feed</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection?.('cancelled')}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              Disruption Bulletin <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {feed.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No operational railway events logged yet. Events appear automatically as live train snapshots, delays, or disruption bulletins are processed.
              </div>
            ) : feed.map((ev, idx) => (
              <div key={ev._id || idx} className="px-5 py-3 hover:bg-slate-50 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      ['CANCELLED', 'PARTIALLY_CANCELLED'].includes(ev.eventType)
                        ? 'bg-rose-100 text-rose-800'
                        : ['DELAY', 'DIVERTED', 'RESCHEDULED'].includes(ev.eventType)
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {ev.eventType}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectTrainForTracking?.(ev.trainNumber)}
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      Train {ev.trainNumber} {ev.trainName ? `• ${ev.trainName}` : ''}
                    </button>
                    {ev.stationCode && (
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {ev.stationCode}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{ev.reason || ev.message || 'Operational status recorded'}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] font-mono text-slate-500">
                    {ev.eventTime ? new Date(ev.eventTime).toLocaleString('en-IN') : '--'}
                  </p>
                  {ev.delayMinutes > 0 && (
                    <span className="text-[11px] font-bold text-amber-700">+{ev.delayMinutes}m delay</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Active Train Meal Orders</h3>
            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold">{orders.length}</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No active train orders at the moment.</div>
            ) : orders.map((ord) => (
              <div key={ord._id} className="p-3.5 hover:bg-slate-50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{ord.orderNumber}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">{ord.orderStatus}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => onOpenRouteModal?.(ord.trainNumber)}
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    {ord.trainNumber} • {ord.deliveryStationCode}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTrainForTracking?.(ord.trainNumber)}
                    className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <Navigation className="w-3 h-3" /> Track
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LiveTrainTrackingSection({
  trainNo,
  setTrainNo,
  journeyDate,
  setJourneyDate,
  version,
  setVersion,
  liveData,
  loading,
  error,
  onTrack,
  onOpenRouteModal
}) {
  const [stationFilter, setStationFilter] = useState('');

  const stops = useMemo(() => {
    const raw = Array.isArray(liveData?.route) && liveData.route.length > 0
      ? liveData.route
      : (Array.isArray(liveData?.stops) ? liveData.stops : []);
    const q = stationFilter.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter((s) =>
      String(s.station_name || s.stationName || '').toLowerCase().includes(q) ||
      String(s.station_code || s.stationCode || s.code || '').toLowerCase().includes(q)
    );
  }, [liveData, stationFilter]);

  const mapPoints = useMemo(() => {
    return stops.map((s) => ({
      code: s.station_code || s.stationCode || s.code,
      name: s.station_name || s.stationName || s.station,
      lat: s.lat ?? s.latitude,
      lon: s.lon ?? s.longitude,
      isCurrent: Boolean(
        liveData?.current_station_code &&
        (s.station_code || s.stationCode || s.code) === liveData.current_station_code
      ),
      meta: `PF ${s.platform || s.platformNumber || '-'} • Delay ${s.delay ?? s.delayInMinutes ?? 0}m`
    }));
  }, [stops, liveData]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Train Number</label>
            <input
              type="text"
              value={trainNo}
              onChange={(e) => setTrainNo(e.target.value)}
              placeholder="e.g. 12952"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Date (DD-MM-YYYY)</label>
            <input
              type="text"
              value={journeyDate}
              onChange={(e) => setJourneyDate(e.target.value)}
              placeholder="Today"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Version</label>
            <select
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white outline-none"
            >
              <option value="V1">V1 Live</option>
              <option value="V2">V2 Detailed</option>
            </select>
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button
              type="button"
              onClick={onTrack}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60 shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Track Live Status
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {liveData && (
        <>
          {(liveData.isStale || liveData.isScheduledOnly || liveData.isQuotaExhausted) && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {liveData.isScheduledOnly ? 'Scheduled Corridor Fallback Mode' : 'Cached Snapshot Mode'} ({liveData.source || 'ARCHIVE'})
                </p>
                <p className="mt-0.5">
                  {liveData.notice || 'Upstream live telemetry quota reached. Displaying verified cached or scheduled station stops from MongoDB without fabricating live GPS positions.'}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-blue-600 uppercase">Train Profile</span>
                <button
                  type="button"
                  onClick={() => onOpenRouteModal?.(liveData.trainNumber || trainNo)}
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  Full Schedule & Halts
                </button>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {liveData.trainNumber || trainNo} — {liveData.trainName || liveData.train_name || 'Express Service'}
              </h3>
              <p className="text-xs text-slate-600">
                Route: {liveData.sourceStation || liveData.from || stops[0]?.station_code || '--'} →{' '}
                {liveData.destinationStation || liveData.to || stops[stops.length - 1]?.station_code || '--'}
                {' • '}Journey Date: {liveData.journeyDate || journeyDate || 'Today'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-600 uppercase">Live Telemetry Summary</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => exportLiveTrainPerformance(liveData, 'csv')}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => exportLiveTrainPerformance(liveData, 'excel')}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => exportLiveTrainPerformance(liveData, 'pdf')}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-1"
                  >
                    <FileDown className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Current Station</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {liveData.currentStation || liveData.current_station_name || liveData.current_station_code || 'Scheduled'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Delay</p>
                  <p className={`text-sm font-bold mt-0.5 ${(liveData.delayInMinutes || 0) > 10 ? 'text-amber-600' : 'text-emerald-700'}`}>
                    {liveData.delayInMinutes != null ? `${liveData.delayInMinutes} min` : 'Scheduled / N/A'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Feed Timestamp</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">
                    {liveData.cachedAt ? new Date(liveData.cachedAt).toLocaleTimeString('en-IN') : 'Real-Time'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <RailwayMapWidget
            title={`Geospatial Corridor Plot • Train ${liveData.trainNumber || trainNo}`}
            points={mapPoints}
            highlightedCode={liveData.current_station_code || liveData.currentStationCode || ''}
            emptyNotice="Latitude/longitude coordinates were not returned by upstream telemetry or station master for these stops."
          />

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">Station-Wise Running Timeline ({stops.length} stops)</h3>
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stationFilter}
                  onChange={(e) => setStationFilter(e.target.value)}
                  placeholder="Filter station code or name..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Station</th>
                    <th className="py-2.5 px-3">Day</th>
                    <th className="py-2.5 px-3">Sch Arr</th>
                    <th className="py-2.5 px-3">Act/Exp Arr</th>
                    <th className="py-2.5 px-3">Sch Dep</th>
                    <th className="py-2.5 px-3">Act/Exp Dep</th>
                    <th className="py-2.5 px-3">Delay</th>
                    <th className="py-2.5 px-3">PF</th>
                    <th className="py-2.5 px-3">Dist (km)</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stops.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-500">No route stops available for this selection.</td>
                    </tr>
                  ) : stops.map((s, idx) => {
                    const code = s.station_code || s.stationCode || s.code || '-';
                    const isCurrent = liveData.current_station_code && code === liveData.current_station_code;
                    return (
                      <tr key={`${code}-${idx}`} className={isCurrent ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900">{s.station_name || s.stationName || code}</div>
                          <div className="text-[11px] font-mono text-blue-700">{code}</div>
                        </td>
                        <td className="py-2.5 px-3">{s.day ?? 1}</td>
                        <td className="py-2.5 px-3 font-mono">{s.sta || s.scheduledArrival || s.arrival || '--'}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{s.eta || s.actualArrival || '--'}</td>
                        <td className="py-2.5 px-3 font-mono">{s.std || s.scheduledDeparture || s.departure || '--'}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{s.etd || s.actualDeparture || '--'}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded font-bold ${(s.delay || s.delayInMinutes || 0) > 10 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                            {s.delay ?? s.delayInMinutes ?? 0}m
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono">{s.platform || s.platformNumber || '-'}</td>
                        <td className="py-2.5 px-3 font-mono">{s.distance_from_source ?? s.distanceKm ?? s.distance ?? 0}</td>
                        <td className="py-2.5 px-3">
                          {isCurrent ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">AT STATION</span>
                          ) : s.has_departed ? (
                            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">DEPARTED</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">UPCOMING</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function PnrEnquirySection({ pnrInput, setPnrInput, pnrData, loading, error, onLookup, onSelectTrainForTracking }) {
  const passengers = Array.isArray(pnrData?.passengers) ? pnrData.passengers : [];

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center justify-between flex-wrap gap-2 text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
          <span>
            <strong>Audited Super Admin Lookup:</strong> Every PNR query is logged into the immutable Admin Audit Trail with masked PNR digits for privacy compliance.
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Check 10-Digit PNR Manifest</label>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            maxLength={10}
            value={pnrInput}
            onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter 10-Digit Indian Railways PNR"
            className="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            type="button"
            onClick={onLookup}
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60 inline-flex items-center gap-2"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search PNR
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {pnrData && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-blue-600 uppercase">PNR #{pnrData.pnrNumber}</span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {pnrData.trainNumber} — {pnrData.trainName}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Journey Date: {pnrData.journeyDate || '--'} • Boarding: {pnrData.boardingStation || pnrData.fromStation} → {pnrData.reservationUpto || pnrData.toStation}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  pnrData.chartPrepared ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {pnrData.chartPrepared ? 'CHART PREPARED' : 'CHART NOT PREPARED'}
                </span>
                {pnrData.trainNumber && (
                  <button
                    type="button"
                    onClick={() => onSelectTrainForTracking?.(pnrData.trainNumber)}
                    className="px-3 py-1.5 rounded-lg bg-[#0a2342] text-white text-xs font-bold hover:bg-blue-900"
                  >
                    Track Train
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 text-xs">
              <div>
                <p className="text-slate-500 font-semibold">Class & Quota</p>
                <p className="font-bold text-slate-900">{pnrData.travelClass || '--'} • {pnrData.quota || 'GN'}</p>
              </div>
              <div>
                <p className="text-slate-500 font-semibold">From → To</p>
                <p className="font-bold text-slate-900">{pnrData.fromStation || '--'} → {pnrData.toStation || '--'}</p>
              </div>
              <div>
                <p className="text-slate-500 font-semibold">Source</p>
                <p className="font-bold text-slate-900">{pnrData.source || 'RAILKIT'}</p>
              </div>
              <div>
                <p className="text-slate-500 font-semibold">Last Checked</p>
                <p className="font-bold text-slate-900">{pnrData.lastCheckedAt ? new Date(pnrData.lastCheckedAt).toLocaleString('en-IN') : '--'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-bold text-slate-900">Passenger Manifest ({passengers.length})</h4>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
                <tr>
                  <th className="py-2.5 px-4">Passenger #</th>
                  <th className="py-2.5 px-4">Booking Status</th>
                  <th className="py-2.5 px-4">Current Status</th>
                  <th className="py-2.5 px-4">Coach</th>
                  <th className="py-2.5 px-4">Seat / Berth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {passengers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">No individual passenger entries returned.</td>
                  </tr>
                ) : passengers.map((p, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-4 font-bold">Passenger {p.passengerIndex || p.no || idx + 1}</td>
                    <td className="py-2.5 px-4 font-mono">{p.bookingStatus || p.booking_status || '--'}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-700">{p.currentStatus || p.current_status || '--'}</td>
                    <td className="py-2.5 px-4 font-mono">{p.coach || p.coachPosition || '--'}</td>
                    <td className="py-2.5 px-4 font-mono">{p.berth || p.seatNo || '--'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function TrainSearchSection({
  searchQuery,
  setSearchQuery,
  fromStation,
  setFromStation,
  toStation,
  setToStation,
  journeyDate,
  setJourneyDate,
  results,
  loading,
  error,
  onSearch,
  onOpenRouteModal,
  onSelectTrainForTracking
}) {
  const [mode, setMode] = useState('keyword');

  const handleExport = (fmt) => {
    exportRailwayDataset({
      format: fmt,
      reportKey: 'Train_Search_Results',
      title: 'Indian Railways Train Directory Search Export',
      columns: [
        { key: 'trainNumber', label: 'Train No' },
        { key: 'trainName', label: 'Train Name' },
        { key: 'trainType', label: 'Type' },
        { key: 'sourceStation', label: 'Origin' },
        { key: 'destinationStation', label: 'Destination' },
        { key: 'stopsCount', label: 'Stops' },
        { key: 'status', label: 'Status' }
      ],
      rows: results
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setMode('keyword')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${mode === 'keyword' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            Search by Train Number / Name
          </button>
          <button
            type="button"
            onClick={() => setMode('between')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${mode === 'between' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            Trains Between Two Stations
          </button>
        </div>

        {mode === 'keyword' ? (
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter train number (e.g. 12952) or name (Rajdhani, Shatabdi)..."
              className="flex-1 min-w-[260px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => onSearch('keyword')}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Search Trains
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-10 gap-3 items-end">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">From Station Code</label>
              <input
                type="text"
                value={fromStation}
                onChange={(e) => setFromStation(e.target.value.toUpperCase())}
                placeholder="e.g. NDLS"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">To Station Code</label>
              <input
                type="text"
                value={toStation}
                onChange={(e) => setToStation(e.target.value.toUpperCase())}
                placeholder="e.g. BPL"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Journey Date</label>
              <input
                type="text"
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                placeholder="DD-MM-YYYY"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => onSearch('between')}
                disabled={loading}
                className="w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" /> Find
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Matched Trains ({results.length})</h3>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => handleExport('csv')} className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-semibold hover:bg-slate-50">CSV</button>
            <button type="button" onClick={() => handleExport('excel')} className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Excel</button>
            <button type="button" onClick={() => handleExport('pdf')} className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-semibold text-blue-700 hover:bg-blue-50">PDF</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-2.5 px-4">Train No</th>
                <th className="py-2.5 px-4">Train Name</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4">Route</th>
                <th className="py-2.5 px-4">Running Days</th>
                <th className="py-2.5 px-4">Stops</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Search above or click Search Trains to view all verified corridor trains.
                  </td>
                </tr>
              ) : results.map((t) => (
                <tr key={t.trainNumber} className="hover:bg-blue-50/40">
                  <td className="py-2.5 px-4 font-mono font-bold text-blue-700">{t.trainNumber}</td>
                  <td className="py-2.5 px-4 font-bold text-slate-900">{t.trainName}</td>
                  <td className="py-2.5 px-4">{t.trainType || 'Express'}</td>
                  <td className="py-2.5 px-4 font-mono">{t.sourceStation || '--'} → {t.destinationStation || '--'}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {Array.isArray(t.operatingDays) && t.operatingDays.length > 0 ? t.operatingDays.join(', ') : 'Daily'}
                  </td>
                  <td className="py-2.5 px-4 font-mono">{t.stopsCount ?? '--'}</td>
                  <td className="py-2.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => onOpenRouteModal?.(t.trainNumber)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold"
                    >
                      Route Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTrainForTracking?.(t.trainNumber)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                    >
                      Track Live
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
