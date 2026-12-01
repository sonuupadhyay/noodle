import React, { useMemo, useState } from 'react';
import { MapPin, Compass, AlertTriangle, Navigation, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Honest Geospatial & Rail Corridor Plotter
 * Renders ONLY genuine lat/lon coordinates supplied by RailKit or persisted Station records.
 * Never fabricates coordinates when missing.
 */
export default function RailwayMapWidget({
  title = 'Railway Geospatial & Station Coordinate Plot',
  points = [],
  highlightedCode = '',
  emptyNotice = 'No genuine latitude/longitude coordinates available for the current record from provider or MongoDB station records.'
}) {
  const [zoom, setZoom] = useState(1);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const validPoints = useMemo(() => {
    return (points || [])
      .map((p, idx) => {
        const lat = Number(p.lat ?? p.latitude ?? p.coordinates?.lat);
        const lon = Number(p.lon ?? p.lng ?? p.longitude ?? p.coordinates?.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) {
          return null;
        }
        return {
          idx,
          code: p.code || p.stationCode || p.station_code || `PT-${idx + 1}`,
          name: p.name || p.stationName || p.station_name || p.code || 'Station',
          lat,
          lon,
          isCurrent: Boolean(p.isCurrent || (highlightedCode && (p.code === highlightedCode || p.stationCode === highlightedCode))),
          meta: p.meta || ''
        };
      })
      .filter(Boolean);
  }, [points, highlightedCode]);

  if (validPoints.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-bold text-amber-900 uppercase tracking-wider">{title}</p>
          <p className="text-xs text-amber-800 mt-1">{emptyNotice}</p>
        </div>
      </div>
    );
  }

  // Project lat/lon onto SVG viewport [40..660] x [30..210]
  const width = 700;
  const height = 240;
  const lats = validPoints.map((p) => p.lat);
  const lons = validPoints.map((p) => p.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  const latSpan = Math.max(maxLat - minLat, 0.25);
  const lonSpan = Math.max(maxLon - minLon, 0.25);

  const projected = validPoints.map((p) => {
    const x = validPoints.length === 1
      ? width / 2
      : 60 + ((p.lon - minLon) / lonSpan) * (width - 120);
    const y = validPoints.length === 1
      ? height / 2
      : height - 40 - ((p.lat - minLat) / latSpan) * (height - 80);
    return { ...p, x, y };
  });

  const polylinePoints = projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const activePoint = projected[Math.min(selectedIdx, projected.length - 1)] || projected[0];

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">{title}</span>
          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-blue-700">
            {projected.length} Verified Coordinate{projected.length > 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-slate-600 px-1">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative bg-gradient-to-br from-slate-900 via-[#0a2342] to-slate-900 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.2s ease' }}
          className="w-full h-56 select-none"
        >
          {/* Subtle coordinate grid */}
          {[40, 80, 120, 160, 200].map((y) => (
            <line key={`hy-${y}`} x1="0" y1={y} x2={width} y2={y} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
          ))}
          {[100, 200, 300, 400, 500, 600].map((x) => (
            <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2={height} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
          ))}

          {/* Rail Corridor Line */}
          {projected.length > 1 && (
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              points={polylinePoints}
            />
          )}

          {/* Station Pins */}
          {projected.map((pt, idx) => {
            const isSelected = activePoint?.code === pt.code;
            return (
              <g
                key={`${pt.code}-${idx}`}
                className="cursor-pointer"
                onClick={() => setSelectedIdx(idx)}
              >
                {pt.isCurrent && (
                  <circle cx={pt.x} cy={pt.y} r="14" fill="rgba(16,185,129,0.28)" />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isCurrent ? 7 : isSelected ? 6.5 : 5}
                  fill={pt.isCurrent ? '#10b981' : isSelected ? '#f59e0b' : '#38bdf8'}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={pt.y - 11}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="10"
                  fontWeight="700"
                >
                  {pt.code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-bold text-slate-900">{activePoint.name} ({activePoint.code})</span>
            {activePoint.isCurrent && (
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                CURRENT / TARGET
              </span>
            )}
            {activePoint.meta && <span className="text-slate-500">• {activePoint.meta}</span>}
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-600">
            <Navigation className="w-3 h-3 text-blue-600" />
            Lat {activePoint.lat.toFixed(4)}, Lon {activePoint.lon.toFixed(4)}
          </div>
        </div>
      )}
    </div>
  );
}
