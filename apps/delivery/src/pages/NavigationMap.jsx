import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useGeolocationTracker } from '../hooks/useGeolocationTracker';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  Navigation,
  MapPin,
  Train,
  Store,
  ExternalLink,
  ShieldAlert,
  Radio,
  Compass,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function NavigationMap() {
  const [partner, setPartner] = useState(null);
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  // Live GPS Tracking
  const { coords, gpsActive, permissionDenied } = useGeolocationTracker(true);

  useEffect(() => {
    api.get('/delivery/dashboard')
      .then((res) => {
        if (res.success) {
          setPartner(res.data.partner);
          setActiveDeliveries(res.data.activeDeliveries || []);
        }
      })
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  }, []);

  const activeOrder = activeDeliveries[0];

  const googleMapsUrl = activeOrder
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        `${activeOrder.deliveryStationName || activeOrder.deliveryStationCode} Railway Station Platform`
      )}`
    : `https://www.google.com/maps/search/?api=1&query=Railway+Station`;

  return (
    <DeliveryLayout partnerInfo={partner}>
      <div className="space-y-5 md:space-y-6">
        <div>
          <h1 className="text-lg md:text-xl font-extrabold text-gray-900 font-display">
            Live Station Radar & GPS Navigation
          </h1>
          <p className="text-xs text-gray-500">Platform route guidance & satellite dispatch coordinates</p>
        </div>

        {/* Responsive Grid for Big Screen & Small Screen */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
          
          {/* Main Map / Route Visual (Col 7 on desktop) */}
          <div className="lg:col-span-7 space-y-4 md:space-y-5">
            {/* Interactive Visual Map Card */}
            <div className="bg-slate-900 text-white rounded-3xl p-5 md:p-6 shadow-xl relative overflow-hidden space-y-4">
              <div className="absolute -top-12 -right-12 w-36 h-36 bg-blue-500/10 rounded-full blur-2xl"></div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center space-x-2">
                  <Radio size={16} className="text-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Fleet Radar Active
                  </span>
                </div>
                <span className="text-xs text-white/60">Bhopal Hub Corridor</span>
              </div>

              {/* Active Target Information */}
              {activeOrder ? (
                <div className="space-y-3 bg-white/5 p-4 rounded-2xl border border-white/10">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] text-saffron uppercase font-bold tracking-wider">
                        Next Stop Platform
                      </span>
                      <p className="text-base font-bold text-white mt-0.5">
                        {activeOrder.deliveryStationName || activeOrder.deliveryStationCode} Platform Area
                      </p>
                      <p className="text-xs text-white/70 mt-0.5">
                        Train {activeOrder.trainNumber} • Coach {activeOrder.coach}, Seat {activeOrder.seat}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 bg-maroon text-white font-mono text-xs font-bold rounded-lg shadow">
                      {activeOrder.deliveryStationCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-white/10">
                    <div>
                      <span className="text-[10px] text-white/50 block">Train ETA</span>
                      <span className="font-bold text-emerald-400 text-sm">{activeOrder.expectedArrival || '14:25'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-white/50 block">Delivery Status</span>
                      <span className="font-bold text-amber-300 text-sm">
                        {activeOrder.orderStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-white/60 space-y-1.5">
                  <MapPin size={28} className="mx-auto text-white/30 mb-1" />
                  <p className="font-bold text-sm text-white/90">Station Standby Mode</p>
                  <p className="text-xs text-white/50 max-w-xs mx-auto">
                    No active delivery on route. Stand by near station platform gate.
                  </p>
                </div>
              )}

              {/* One-Tap Open in Google Maps */}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs md:text-sm font-bold shadow-md flex items-center justify-center space-x-2 transition"
              >
                <Navigation size={16} />
                <span>Open Turn-by-Turn in Google Maps</span>
                <ExternalLink size={14} className="ml-0.5" />
              </a>
            </div>
          </div>

          {/* Right Column: Sensors & Platform Guidelines (Col 5 on desktop) */}
          <div className="lg:col-span-5 space-y-4 md:space-y-5">
            {/* GPS Sensor Status Card */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    gpsActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <Compass size={24} className={gpsActive ? 'animate-spin-slow text-emerald-600' : ''} />
                </div>
                <div>
                  <p className="text-xs md:text-sm font-bold text-gray-900">
                    {gpsActive ? 'GPS Signal Connected' : permissionDenied ? 'Location Permission Denied' : 'Awaiting GPS Lock'}
                  </p>
                  <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                    {coords
                      ? `Lat: ${coords.latitude.toFixed(4)}, Lng: ${coords.longitude.toFixed(4)}`
                      : 'Manual Station Mode Active'}
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  gpsActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {gpsActive ? 'LIVE 3D' : 'MANUAL'}
              </span>
            </div>

            {/* Railway Safety & Protocol Disclosure */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-xs space-y-3 text-amber-900 shadow-xs">
              <div className="flex items-center space-x-2 font-bold text-amber-800">
                <ShieldAlert size={18} />
                <span className="uppercase tracking-wider text-xs">Platform Safety Guidelines</span>
              </div>
              <ul className="text-xs space-y-1.5 list-disc list-inside text-amber-800/90 leading-relaxed">
                <li>Never walk across or cross railway tracks. Always use foot overbridges (FOB).</li>
                <li>Stand behind the yellow safety line until the train comes to a complete halt.</li>
                <li>Verify coach indicator boards along the platform for assigned drop coach.</li>
                <li>Wear your verified Jain Rail Bhojan Fleet uniform and photo badge at all times.</li>
              </ul>
            </div>
          </div>

        </div>
      </div>
    </DeliveryLayout>
  );
}

