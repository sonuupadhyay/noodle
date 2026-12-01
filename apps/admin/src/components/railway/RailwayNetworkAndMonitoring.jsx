import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Clock,
  Train,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Store,
  Plus,
  Trash2,
  Activity,
  ExternalLink
} from 'lucide-react';
import ThreeDChart from '../ThreeDChart';
import RailwayMapWidget from './RailwayMapWidget';
import {
  exportStationTimetableReport,
  exportTrainHistoryReport,
  exportCancelledBulletinReport,
  exportMonitoringReport,
  exportVendorMappingReport
} from './RailwayReportsHelper';

export function StationInformationSection({
  stationQuery,
  setStationQuery,
  stationData,
  loading,
  error,
  onLookup,
  onOpenRouteModal,
  onNavigateTimetable
}) {
  const [boardTab, setBoardTab] = useState('arriving');
  const trainsList = boardTab === 'arriving' ? (stationData?.arrivingTrains || []) : (stationData?.departingTrains || []);
  const vendors = stationData?.vendors || [];

  const coordsPoint = useMemo(() => {
    const lat = stationData?.coordinates?.lat;
    const lon = stationData?.coordinates?.lon;
    if (!lat || !lon) return [];
    return [{
      code: stationData.stationCode,
      name: stationData.stationName,
      lat,
      lon,
      isCurrent: true,
      meta: `${stationData.city || ''} ${stationData.state || ''} • ${stationData.platforms || 5} Platforms`
    }];
  }, [stationData]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Lookup Station Profile (Code, Name, or City)</label>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={stationQuery}
            onChange={(e) => setStationQuery(e.target.value)}
            placeholder="e.g. BPL, NDLS, Bhopal, Kota..."
            className="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={onLookup}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Inspect Station
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {stationData && (
        <>
          {stationData.notice && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{stationData.notice}</span>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 font-mono font-bold text-xs">{stationData.stationCode}</span>
                <span className="text-xs font-semibold text-slate-500">{stationData.railwayZone} • {stationData.division || 'IR Division'}</span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 mt-1">{stationData.stationName}</h3>
              <p className="text-xs text-slate-600 mt-1">{stationData.city}{stationData.state ? `, ${stationData.state}` : ''} • Category {stationData.category || 'NSG'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Platforms / Trains</p>
              <p className="text-lg font-extrabold text-slate-900 mt-0.5">{stationData.platforms || '--'} PF • {stationData.connectedRoutesCount || 0} Trains</p>
              <button
                type="button"
                onClick={() => onNavigateTimetable?.(stationData.stationCode)}
                className="text-xs font-bold text-blue-600 hover:underline mt-1"
              >
                Open Full Station Timetable
              </button>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-[11px] font-bold text-emerald-700 uppercase">Mapped Pure Jain Kitchens</p>
              <p className="text-lg font-extrabold text-emerald-900 mt-0.5">{vendors.length} Kitchen{vendors.length === 1 ? '' : 's'}</p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                {vendors.filter((v) => v.status === 'APPROVED').length} Approved & Active
              </p>
            </div>
          </div>

          <RailwayMapWidget
            title={`Station Location Pin • ${stationData.stationCode}`}
            points={coordsPoint}
            highlightedCode={stationData.stationCode}
            emptyNotice={`Coordinates for ${stationData.stationCode} are not stored in Station Master yet.`}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBoardTab('arriving')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${boardTab === 'arriving' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
                  >
                    Arriving ({stationData.arrivingTrains?.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardTab('departing')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${boardTab === 'departing' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
                  >
                    Departing ({stationData.departingTrains?.length || 0})
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
                    <tr>
                      <th className="py-2 px-4">Train</th>
                      <th className="py-2 px-4">Arr</th>
                      <th className="py-2 px-4">Dep</th>
                      <th className="py-2 px-4">Platform</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trainsList.length === 0 ? (
                      <tr><td colSpan={4} className="py-6 text-center text-slate-500">No trains in this board list.</td></tr>
                    ) : trainsList.map((t, i) => (
                      <tr key={i} className="hover:bg-blue-50/40 cursor-pointer" onClick={() => onOpenRouteModal?.(t.trainNo || t.train_number)}>
                        <td className="py-2 px-4">
                          <span className="font-mono font-bold text-blue-700">{t.trainNo || t.train_number}</span>{' '}
                          <span className="font-semibold text-slate-800">{t.trainName || t.train_name}</span>
                        </td>
                        <td className="py-2 px-4 font-mono">{t.arrival_time || t.schArrival || '--'}</td>
                        <td className="py-2 px-4 font-mono">{t.departure_time || t.schDeparture || '--'}</td>
                        <td className="py-2 px-4 font-mono">{t.platform || 'TBD'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                <Store className="w-4 h-4 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">Pure Jain Kitchens Serving {stationData.stationCode}</h4>
              </div>
              <div className="divide-y divide-slate-100 p-4 space-y-3">
                {vendors.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No Pure Jain kitchens mapped to {stationData.stationCode} yet.</p>
                ) : vendors.map((v) => (
                  <div key={v._id} className="pt-2 first:pt-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{v.kitchenName}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        v.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {v.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">Owner: {v.ownerName} • FSSAI: {v.fssaiNumber || 'N/A'}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function StationTimetableSection({
  stationCode,
  setStationCode,
  timetableData,
  loading,
  error,
  onFetch,
  onOpenRouteModal
}) {
  const [direction, setDirection] = useState('BOTH');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [timeWindow, setTimeWindow] = useState('ALL');
  const [trainFilter, setTrainFilter] = useState('');
  const [sortBy, setSortBy] = useState('arrival');

  const rawTrains = useMemo(() => timetableData?.trains || [], [timetableData]);
  const platforms = useMemo(
    () => Array.from(new Set(rawTrains.map((t) => String(t.platform || 'TBD')))),
    [rawTrains]
  );

  const filteredTrains = useMemo(() => {
    const q = trainFilter.trim().toLowerCase();
    return rawTrains
      .filter((t) => {
        const arr = t.arrival_time || t.schArrival || '--';
        const dep = t.departure_time || t.schDeparture || '--';
        if (direction === 'ARRIVAL' && (!arr || arr === '--')) return false;
        if (direction === 'DEPARTURE' && (!dep || dep === '--')) return false;
        if (platformFilter !== 'ALL' && String(t.platform || 'TBD') !== platformFilter) return false;
        if (q) {
          const no = String(t.trainNo || t.trainNumber || '').toLowerCase();
          const name = String(t.trainName || '').toLowerCase();
          if (!no.includes(q) && !name.includes(q)) return false;
        }
        if (timeWindow !== 'ALL') {
          const refTime = (arr !== '--' ? arr : dep) || '';
          const hour = parseInt(String(refTime).split(':')[0], 10);
          if (!Number.isNaN(hour)) {
            if (timeWindow === 'MORNING' && (hour < 6 || hour >= 12)) return false;
            if (timeWindow === 'AFTERNOON' && (hour < 12 || hour >= 18)) return false;
            if (timeWindow === 'NIGHT' && (hour >= 6 && hour < 18)) return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'trainNo') {
          return String(a.trainNo || a.trainNumber || '').localeCompare(String(b.trainNo || b.trainNumber || ''));
        }
        const aTime = String(sortBy === 'departure' ? (a.departure_time || a.schDeparture || '99:99') : (a.arrival_time || a.schArrival || '99:99'));
        const bTime = String(sortBy === 'departure' ? (b.departure_time || b.schDeparture || '99:99') : (b.arrival_time || b.schArrival || '99:99'));
        return aTime.localeCompare(bTime);
      });
  }, [rawTrains, direction, platformFilter, timeWindow, trainFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Station Code</label>
          <input
            type="text"
            value={stationCode}
            onChange={(e) => setStationCode(e.target.value.toUpperCase())}
            placeholder="e.g. BPL, NDLS, ET"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm uppercase outline-none"
          />
        </div>
        <button
          type="button"
          onClick={onFetch}
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Clock className="w-4 h-4" />}
          Get Full Timetable
        </button>
      </div>

      {error && <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {timetableData && (
        <>
          {timetableData.notice && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{timetableData.notice}</span>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={trainFilter}
                onChange={(e) => setTrainFilter(e.target.value)}
                placeholder="Filter train..."
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none w-40"
              />
              <select value={direction} onChange={(e) => setDirection(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="BOTH">Arrivals & Departures</option>
                <option value="ARRIVAL">Arrivals Only</option>
                <option value="DEPARTURE">Departures Only</option>
              </select>
              <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="ALL">All Platforms</option>
                {platforms.map((pf) => <option key={pf} value={pf}>PF {pf}</option>)}
              </select>
              <select value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="ALL">Any Time</option>
                <option value="MORNING">Morning (06-12)</option>
                <option value="AFTERNOON">Afternoon (12-18)</option>
                <option value="NIGHT">Evening / Night</option>
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="arrival">Sort by Arrival</option>
                <option value="departure">Sort by Departure</option>
                <option value="trainNo">Sort by Train No</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => exportStationTimetableReport(stationCode, timetableData, filteredTrains, 'csv')} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold hover:bg-slate-50">CSV</button>
              <button type="button" onClick={() => exportStationTimetableReport(stationCode, timetableData, filteredTrains, 'excel')} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Excel</button>
              <button type="button" onClick={() => exportStationTimetableReport(stationCode, timetableData, filteredTrains, 'pdf')} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50">PDF</button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="py-2.5 px-4">Train No</th>
                    <th className="py-2.5 px-4">Train Name</th>
                    <th className="py-2.5 px-4">Origin → Dest</th>
                    <th className="py-2.5 px-4">Sch Arr</th>
                    <th className="py-2.5 px-4">Sch Dep</th>
                    <th className="py-2.5 px-4">Halt</th>
                    <th className="py-2.5 px-4">PF</th>
                    <th className="py-2.5 px-4">Feed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTrains.length === 0 ? (
                    <tr><td colSpan={8} className="py-8 text-center text-slate-500">No timetable entries match the selected filters.</td></tr>
                  ) : filteredTrains.map((t, i) => (
                    <tr key={i} className="hover:bg-blue-50/40 cursor-pointer" onClick={() => onOpenRouteModal?.(t.trainNo || t.trainNumber)}>
                      <td className="py-2.5 px-4 font-mono font-bold text-blue-700">{t.trainNo || t.trainNumber}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{t.trainName}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{t.sourceStation || '--'} → {t.destinationStation || '--'}</td>
                      <td className="py-2.5 px-4 font-mono">{t.arrival_time || t.schArrival || '--'}</td>
                      <td className="py-2.5 px-4 font-mono">{t.departure_time || t.schDeparture || '--'}</td>
                      <td className="py-2.5 px-4">{t.haltMinutes ?? '--'}m</td>
                      <td className="py-2.5 px-4 font-mono">{t.platform || 'TBD'}</td>
                      <td className="py-2.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.isLive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
                          {t.isLive ? 'LIVE' : 'SCHEDULED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function TrainHistorySection({
  trainNo,
  setTrainNo,
  range,
  setRange,
  customStart,
  setCustomStart,
  customEnd,
  setCustomEnd,
  historyData,
  delayStats,
  loading,
  error,
  onFetch
}) {
  const s = delayStats?.summary || {};
  const records = historyData?.records || historyData?.snapshots || [];
  const events = historyData?.events || delayStats?.events || [];

  const chartData = useMemo(() => {
    return records.slice(0, 14).reverse().map((r) => ({
      name: r.journeyDate || (r.recordedAt ? new Date(r.recordedAt).toLocaleDateString('en-IN') : 'Run'),
      delayMinutes: Number(r.delayMinutes ?? 0)
    }));
  }, [records]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-end gap-3">
        <div className="w-44">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Train Number</label>
          <input
            type="text"
            value={trainNo}
            onChange={(e) => setTrainNo(e.target.value)}
            placeholder="e.g. 12952"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm outline-none"
          />
        </div>
        <div className="w-40">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Range</label>
          <select value={range} onChange={(e) => setRange(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none">
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="6m">Last 6 Months</option>
            <option value="custom">Custom Dates</option>
          </select>
        </div>
        {range === 'custom' && (
          <>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">From</label>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">To</label>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
          </>
        )}
        <button
          type="button"
          onClick={onFetch}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
          Analyze Persisted History
        </button>
      </div>

      {error && <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {(historyData || delayStats) && (
        <>
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center justify-between flex-wrap gap-2">
            <span>{delayStats?.notice || historyData?.notice || 'Showing genuine persisted journey logs from MongoDB (never fabricated numbers).'}</span>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => exportTrainHistoryReport(trainNo, range, historyData, s, 'csv')} className="px-2.5 py-1 rounded bg-white border border-blue-200 text-xs font-semibold">CSV</button>
              <button type="button" onClick={() => exportTrainHistoryReport(trainNo, range, historyData, s, 'excel')} className="px-2.5 py-1 rounded bg-white border border-blue-200 text-xs font-semibold text-emerald-700">Excel</button>
              <button type="button" onClick={() => exportTrainHistoryReport(trainNo, range, historyData, s, 'pdf')} className="px-2.5 py-1 rounded bg-white border border-blue-200 text-xs font-semibold text-blue-700">PDF</button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Persisted Runs</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{s.totalRuns ?? 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">On-Time Rate</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{s.onTimePercentage || '—'}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Avg Delay</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{s.averageDelayMinutes != null ? `${s.averageDelayMinutes}m` : '—'}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Max Delay</p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">{s.maxDelayMinutes != null ? `${s.maxDelayMinutes}m` : '—'}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Cancelled</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{s.cancelledCount ?? 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Diverted</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{s.divertedCount ?? 0}</p>
            </div>
          </div>

          {chartData.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <ThreeDChart
                type="bar"
                title={`Delay Trend (Minutes) — Train ${trainNo}`}
                subtitle="Observed delay duration per persisted journey date"
                data={chartData}
                series={[{ key: 'delayMinutes', name: 'Delay (min)', color: '#f59e0b' }]}
                height={260}
              />
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
              <h4 className="text-sm font-bold text-slate-900">Persisted Journey Runs & Events ({records.length} runs, {events.length} events)</h4>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
                <tr>
                  <th className="py-2.5 px-4">Journey Date</th>
                  <th className="py-2.5 px-4">Train</th>
                  <th className="py-2.5 px-4">Delay</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Zero runs logged yet for this window. Track trains live or run the delay monitor to persist real journey history.
                    </td>
                  </tr>
                ) : records.map((r, i) => (
                  <tr key={i}>
                    <td className="py-2.5 px-4 font-mono">{r.journeyDate || (r.recordedAt ? new Date(r.recordedAt).toLocaleDateString('en-IN') : '--')}</td>
                    <td className="py-2.5 px-4 font-bold">{r.trainNumber || trainNo}</td>
                    <td className="py-2.5 px-4 font-bold text-amber-700">{r.delayMinutes ?? 0}m</td>
                    <td className="py-2.5 px-4">{r.status || r.operationalStatus || 'OBSERVED'}</td>
                    <td className="py-2.5 px-4 text-slate-500">{r.source || 'MONGODB'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export function CancelledDivertedSection({
  dateFilter,
  setDateFilter,
  statusFilter,
  setStatusFilter,
  trainFilter,
  setTrainFilter,
  stationFilter,
  setStationFilter,
  bulletinData,
  loading,
  error,
  onFetch,
  onNavigateOrders
}) {
  const trains = bulletinData?.trains || [];
  const impactedOrders = bulletinData?.impactedOrders || [];
  const s = bulletinData?.summary || {};

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Date (DD-MM-YYYY)</label>
          <input type="text" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} placeholder="Today" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Disruption Type</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
            <option value="ALL">All Types</option>
            <option value="CANCELLED">Fully Cancelled</option>
            <option value="PARTIALLY_CANCELLED">Partially Cancelled</option>
            <option value="DIVERTED">Diverted</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="SHORT_TERMINATED">Short Terminated</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Train Filter</label>
          <input type="text" value={trainFilter} onChange={(e) => setTrainFilter(e.target.value)} placeholder="Train No/Name" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Station</label>
          <input type="text" value={stationFilter} onChange={(e) => setStationFilter(e.target.value.toUpperCase())} placeholder="BPL" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase outline-none" />
        </div>
        <div className="md:col-span-3 flex gap-2">
          <button
            type="button"
            onClick={onFetch}
            disabled={loading}
            className="flex-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Bulletin
          </button>
        </div>
      </div>

      {bulletinData?.notice && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between flex-wrap gap-2">
          <span>{bulletinData.notice}</span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => exportCancelledBulletinReport(bulletinData, trains, impactedOrders, 'csv')} className="px-2.5 py-1 rounded bg-white border border-amber-200 font-semibold">CSV</button>
            <button type="button" onClick={() => exportCancelledBulletinReport(bulletinData, trains, impactedOrders, 'excel')} className="px-2.5 py-1 rounded bg-white border border-amber-200 font-semibold text-emerald-700">Excel</button>
            <button type="button" onClick={() => exportCancelledBulletinReport(bulletinData, trains, impactedOrders, 'pdf')} className="px-2.5 py-1 rounded bg-white border border-amber-200 font-semibold text-blue-700">PDF</button>
          </div>
        </div>
      )}

      {error && <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Fully Cancelled</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">{s.fullyCancelled ?? 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Partially Cancelled</p>
          <p className="text-2xl font-extrabold text-orange-600 mt-1">{s.partiallyCancelled ?? 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Diverted</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{s.diverted ?? 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Rescheduled</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1">{s.rescheduled ?? 0}</p>
        </div>
        <div className="bg-white border border-rose-200 rounded-2xl p-4 bg-rose-50/40">
          <p className="text-[10px] font-bold text-rose-700 uppercase">Impacted Active Orders</p>
          <p className="text-2xl font-extrabold text-rose-800 mt-1">{impactedOrders.length}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
          <h4 className="text-sm font-bold text-slate-900">Disruption Bulletin ({trains.length})</h4>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
            <tr>
              <th className="py-2.5 px-4">Train</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Date</th>
              <th className="py-2.5 px-4">Affected Stations</th>
              <th className="py-2.5 px-4">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {trains.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-500">Zero cancelled/diverted bulletins matched for this query.</td></tr>
            ) : trains.map((t, i) => (
              <tr key={i}>
                <td className="py-2.5 px-4 font-bold text-slate-900">{t.trainNo || t.train_no} — {t.trainName || t.train_name}</td>
                <td className="py-2.5 px-4">
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">{t.cancelType || t.status || 'CANCELLED'}</span>
                </td>
                <td className="py-2.5 px-4 font-mono">{t.effectiveDate || '--'}</td>
                <td className="py-2.5 px-4 font-mono">{Array.isArray(t.affectedStations) ? t.affectedStations.join(', ') : '--'}</td>
                <td className="py-2.5 px-4 text-slate-600">{t.reason || '--'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 bg-rose-50 border-b border-rose-200 flex items-center justify-between">
          <h4 className="text-sm font-bold text-rose-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Operational Impact on Jain Rail Bhojan Orders ({impactedOrders.length})
          </h4>
          <button
            type="button"
            onClick={onNavigateOrders}
            className="text-xs font-bold text-rose-800 hover:underline flex items-center gap-1"
          >
            Inspect in Orders Management <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
            <tr>
              <th className="py-2.5 px-4">Order #</th>
              <th className="py-2.5 px-4">Train</th>
              <th className="py-2.5 px-4">Station</th>
              <th className="py-2.5 px-4">Coach / Seat</th>
              <th className="py-2.5 px-4">Kitchen</th>
              <th className="py-2.5 px-4">Order Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {impactedOrders.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-slate-500">Zero active passenger orders affected by current disruptions.</td></tr>
            ) : impactedOrders.map((o) => (
              <tr key={o._id}>
                <td className="py-2.5 px-4 font-bold">{o.orderNumber}</td>
                <td className="py-2.5 px-4 font-mono">{o.trainNumber}</td>
                <td className="py-2.5 px-4 font-mono">{o.deliveryStationCode}</td>
                <td className="py-2.5 px-4">{o.coach || '-'} / {o.seat || '-'}</td>
                <td className="py-2.5 px-4">{o.vendor?.kitchenName || '--'}</td>
                <td className="py-2.5 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">{o.orderStatus}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RailwayMonitoringSection({
  monitoringData,
  loading,
  testing,
  testResult,
  onRefresh,
  onTestConnection,
  onResetBreaker
}) {
  const [logFilter, setLogFilter] = useState('');
  const [statusOnly, setStatusOnly] = useState('ALL');

  const summary = monitoringData?.summary || {};
  const quota = monitoringData?.quota || {};
  const health = monitoringData?.healthStatus || 'CONNECTED';
  const logs = monitoringData?.recentLogs || [];
  const errors = monitoringData?.recentErrors || [];

  const filteredLogs = useMemo(() => {
    const q = logFilter.trim().toLowerCase();
    return logs.filter((l) => {
      if (statusOnly === 'ERRORS' && l.success !== false) return false;
      if (statusOnly === '429' && l.httpStatus !== 429) return false;
      if (statusOnly === 'CACHED' && !l.cacheHit) return false;
      if (!q) return true;
      return (
        String(l.serviceName || '').toLowerCase().includes(q) ||
        String(l.endpoint || '').toLowerCase().includes(q) ||
        String(l.errorMessage || '').toLowerCase().includes(q)
      );
    });
  }, [logs, logFilter, statusOnly]);

  const used = quota.used ?? quota.usage ?? 0;
  const limit = quota.limit || 50;
  const quotaPct = Math.min(100, Math.round((used / limit) * 100));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-extrabold text-slate-900">RailKit Gateway Health & Telemetry</h3>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
              health === 'CONNECTED' || health === 'UP'
                ? 'bg-emerald-100 text-emerald-800'
                : health === 'RATE_LIMITED'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-800'
            }`}>
              {health}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Last Successful Upstream Sync: {summary.lastSuccessfulSync ? new Date(summary.lastSuccessfulSync).toLocaleString('en-IN') : 'None in active session'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTestConnection}
            disabled={testing}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} /> Test Live Connection
          </button>
          <button
            type="button"
            onClick={onResetBreaker}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
          >
            Reset Internal Breaker & Re-probe
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold"
          >
            Refresh
          </button>
        </div>
      </div>

      {testResult && (
        <div className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
          testResult.success ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          {testResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>
            Probe Status: <strong>{testResult.healthStatus || testResult.status}</strong> ({testResult.latencyMs ?? 0}ms) — {testResult.error || 'Provider reachable and valid.'}
          </span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold mb-2">
          <span className="text-slate-700">Monthly Billing Quota Utilization (Honest Upstream Ledger)</span>
          <span className={quota.isExhausted ? 'text-rose-700' : 'text-blue-700'}>
            {used} / {limit} requests ({quotaPct}%)
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full transition-all ${quotaPct >= 95 ? 'bg-rose-500' : quotaPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${quotaPct}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          Note: External RailKit billing limits cannot be reset locally. When exhausted, Jain Rail Bhojan automatically switches to persisted MongoDB snapshots & routes without throwing fatal errors.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total API Calls</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{summary.totalCalls ?? 0}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">{summary.successRate ?? 0}% Success Rate</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">HTTP 429 / Timeouts</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{summary.http429Calls ?? 0} / {summary.timeoutCount ?? 0}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{summary.totalRetries ?? 0} transient retries</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Cache Hits / Misses</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1">{summary.cacheHits ?? 0} / {summary.cacheMisses ?? 0}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{summary.cacheHitRate ?? 0}% Hit Rate</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Latency Avg / P50</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{summary.avgLatencyMs ?? 0}ms / {summary.p50LatencyMs ?? 0}ms</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Observed response window</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Tail P95 / P99</p>
          <p className="text-2xl font-extrabold text-indigo-700 mt-1">{summary.p95LatencyMs ?? 0}ms / {summary.p99LatencyMs ?? 0}ms</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Slowest percentile SLA</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-bold text-slate-900 mr-2">Gateway Request Logs ({filteredLogs.length})</h4>
            <input
              type="text"
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
              placeholder="Search endpoint or error..."
              className="px-3 py-1 rounded-lg border border-slate-300 text-xs outline-none w-48"
            />
            <select value={statusOnly} onChange={(e) => setStatusOnly(e.target.value)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white">
              <option value="ALL">All Calls</option>
              <option value="ERRORS">Failures Only</option>
              <option value="429">HTTP 429 Only</option>
              <option value="CACHED">Cache Hits</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => exportMonitoringReport(monitoringData, filteredLogs, 'csv', false)} className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-semibold">CSV Usage</button>
            <button type="button" onClick={() => exportMonitoringReport(monitoringData, filteredLogs, 'excel', false)} className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-semibold text-emerald-700">Excel Usage</button>
            <button type="button" onClick={() => exportMonitoringReport(monitoringData, errors, 'pdf', true)} className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-semibold text-rose-700">PDF Failures</button>
          </div>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-2 px-3">Time</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3">Endpoint</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Latency</th>
                <th className="py-2 px-3">Cache</th>
                <th className="py-2 px-3">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((l, idx) => (
                <tr key={l._id || idx} className={l.success === false ? 'bg-rose-50/40' : ''}>
                  <td className="py-2 px-3 font-mono text-[11px] text-slate-500">
                    {l.timestamp ? new Date(l.timestamp).toLocaleString('en-IN') : '--'}
                  </td>
                  <td className="py-2 px-3 font-bold text-slate-700">{l.requestCategory || l.serviceName}</td>
                  <td className="py-2 px-3 font-mono">{l.endpoint || l.serviceName}</td>
                  <td className="py-2 px-3">
                    <span className={`px-2 py-0.5 rounded font-mono font-bold ${
                      l.httpStatus === 200 ? 'bg-emerald-100 text-emerald-800' : l.httpStatus === 429 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {l.httpStatus ?? (l.success ? 200 : 500)}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono">{l.responseTimeMs ?? 0}ms</td>
                  <td className="py-2 px-3">{l.cacheHit ? 'HIT' : 'MISS'}</td>
                  <td className="py-2 px-3 text-slate-600 truncate max-w-xs">{l.errorMessage || (l.success ? 'OK' : l.errorCode)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function VendorMappingSection({
  mappingData,
  loading,
  error,
  search,
  setSearch,
  city,
  setCity,
  stateFilter,
  setStateFilter,
  statusFilter,
  setStatusFilter,
  onRefresh,
  onMutateMapping
}) {
  const [selectedStation, setSelectedStation] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState('');

  const mappings = mappingData?.mappings || [];
  const allVendors = mappingData?.allVendors || [];
  const cities = mappingData?.filterOptions?.cities || [];
  const states = mappingData?.filterOptions?.states || [];

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedStation || !selectedVendorId) return;
    await onMutateMapping({ vendorId: selectedVendorId, stationCode: selectedStation, action: 'ADD' });
    setSelectedVendorId('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Station Hub</label>
          <select
            value={selectedStation}
            onChange={(e) => setSelectedStation(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white outline-none"
          >
            <option value="">Select Station...</option>
            {mappings.map((m) => (
              <option key={m.stationCode} value={m.stationCode}>
                {m.stationCode} — {m.stationName} ({m.city || 'IR'})
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Pure Jain Vendor (Approved Only Can Map)</label>
          <select
            value={selectedVendorId}
            onChange={(e) => setSelectedVendorId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white outline-none"
          >
            <option value="">Select Kitchen...</option>
            {allVendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.kitchenName} ({v.status}) — {(v.deliveryStations || []).length} stations
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={!selectedStation || !selectedVendorId || loading}
            className="w-full px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Map Vendor to Station
          </button>
        </div>
      </form>

      {error && <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search station or kitchen..."
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none w-52"
          />
          <select value={city} onChange={(e) => setCity(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="">All Cities</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="">All States</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="ALL">All Kitchen Statuses</option>
            <option value="APPROVED">Approved Only</option>
            <option value="PENDING">Pending Verification</option>
          </select>
          <button type="button" onClick={onRefresh} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold">Apply</button>
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => exportVendorMappingReport(mappings, 'csv')} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold">CSV</button>
          <button type="button" onClick={() => exportVendorMappingReport(mappings, 'excel')} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-emerald-700">Excel</button>
          <button type="button" onClick={() => exportVendorMappingReport(mappings, 'pdf')} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-blue-700">PDF</button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold">
            <tr>
              <th className="py-2.5 px-4">Station</th>
              <th className="py-2.5 px-4">City / State</th>
              <th className="py-2.5 px-4">Mapped Kitchens</th>
              <th className="py-2.5 px-4">Coverage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {mappings.length === 0 ? (
              <tr><td colSpan={4} className="py-8 text-center text-slate-500">No stations matched your filter criteria.</td></tr>
            ) : mappings.map((m) => (
              <tr key={m.stationCode}>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-bold mr-2">{m.stationCode}</span>
                  <span className="font-bold text-slate-900">{m.stationName}</span>
                </td>
                <td className="py-3 px-4 text-slate-600">{m.city || '--'}{m.state ? `, ${m.state}` : ''}</td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1.5">
                    {(m.vendors || []).length === 0 ? (
                      <span className="text-slate-400 italic">No kitchens mapped</span>
                    ) : m.vendors.map((v) => (
                      <span
                        key={v._id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          v.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {v.kitchenName} ({v.status})
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove "${v.kitchenName}" from station ${m.stationCode}?`)) {
                              onMutateMapping({ vendorId: v._id, stationCode: m.stationCode, action: 'REMOVE' });
                            }
                          }}
                          className="hover:text-rose-700"
                          title="Remove mapping"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4">
                  {m.approvedVendorsCount > 0 ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      ACTIVE ({m.approvedVendorsCount})
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">NO COVERAGE</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
