import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  X,
  Train,
  Clock,
  MapPin,
  Calendar,
  Navigation,
  RefreshCw,
  AlertCircle,
  ExternalLink
} from 'lucide-react';

export default function TrainRouteModal({ trainNumber, onClose, onTrackLive }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!trainNumber) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/railway/trains/${trainNumber}/schedule`)
      .then((res) => {
        if (!active) return;
        const payload = res?.data ?? res;
        if (payload?.success === false) {
          setError(payload.error || 'Train schedule unavailable.');
        } else {
          setData(payload?.data ?? payload);
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load train route profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trainNumber]);

  if (!trainNumber) return null;

  const stops = Array.isArray(data?.schedule) && data.schedule.length > 0
    ? data.schedule
    : (Array.isArray(data?.route) ? data.route : []);

  const trainInfo = data?.trainInfo || data || {};
  const runningDays = Array.isArray(trainInfo?.operatingDays || trainInfo?.running_days)
    ? (trainInfo.operatingDays || trainInfo.running_days)
    : [];
  const classes = Array.isArray(trainInfo?.classes) ? trainInfo.classes : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#0a2342] to-[#1e40af] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Train className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">
                {trainNumber} • {trainInfo.trainName || trainInfo.train_name || 'Train Route Profile'}
              </h3>
              <p className="text-xs text-blue-100">
                {trainInfo.sourceStation || trainInfo.source || '--'} → {trainInfo.destinationStation || trainInfo.destination || '--'}
                {stops.length > 0 ? ` • ${stops.length} Scheduled Stops` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onTrackLive && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTrackLive(trainNumber);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5" /> Track Live
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 text-white"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <p className="text-sm font-medium">Loading schedule & intermediate stations...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Running Days
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {runningDays.length > 0 ? runningDays.map((d) => (
                      <span key={d} className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold">
                        {d}
                      </span>
                    )) : <span className="text-xs text-slate-500">All Days / Schedule Archive</span>}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Train Class & Type
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {classes.length > 0 ? classes.map((c) => (
                      <span key={c} className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        {c}
                      </span>
                    )) : <span className="text-xs text-slate-700 font-semibold">{trainInfo.trainType || 'Express / Mail'}</span>}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Total Route Distance
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-1.5">
                    {stops.length > 0
                      ? `${stops[stops.length - 1]?.distance_from_source ?? stops[stops.length - 1]?.distanceKm ?? stops[stops.length - 1]?.distance ?? '--'} km`
                      : '--'}
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Station Name</th>
                      <th className="py-2.5 px-3">Arrival</th>
                      <th className="py-2.5 px-3">Departure</th>
                      <th className="py-2.5 px-3">Halt</th>
                      <th className="py-2.5 px-3">Day</th>
                      <th className="py-2.5 px-3">Distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stops.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-500">
                          No intermediate stops persisted for this train yet.
                        </td>
                      </tr>
                    ) : stops.map((stop, idx) => (
                      <tr key={`${stop.station_code || stop.stationCode || idx}-${idx}`} className="hover:bg-blue-50/40">
                        <td className="py-2 px-3 text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-bold">
                            {stop.station_code || stop.stationCode || stop.stnCode || '-'}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {stop.station_name || stop.stationName || stop.stnName || '-'}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700">
                          {stop.arrival_time || stop.scheduledArrival || stop.arrival || '--'}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700">
                          {stop.departure_time || stop.scheduledDeparture || stop.departure || '--'}
                        </td>
                        <td className="py-2 px-3 text-slate-600">{stop.halt_time || stop.haltMinutes || '—'}</td>
                        <td className="py-2 px-3 text-slate-600">Day {stop.day ?? 1}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">
                          {stop.distance_from_source ?? stop.distanceKm ?? stop.distance ?? 0} km
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <ExternalLink className="w-3.5 h-3.5" />
            Data Source: {data?.isCached ? 'MongoDB Schedule Archive' : 'RailKit Official Schedule'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
}
