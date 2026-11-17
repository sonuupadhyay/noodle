import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  MapPin,
  Truck,
  Train,
  Store,
  Clock,
  Phone,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

export default function LiveDeliveriesView() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLiveDeliveries = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/deliveries/live');
      if (res.success) {
        setDeliveries(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveDeliveries();
    const interval = setInterval(fetchLiveDeliveries, 15000); // 15s live refresh
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Live Operations & Station Logistics Map</h1>
          <p className="text-xs text-gray-500">Real-time tracking of active orders, partner transit & train arrival times</p>
        </div>

        <button
          onClick={fetchLiveDeliveries}
          className="inline-flex items-center space-x-2 px-3 py-1.5 bg-white border border-gray-300 text-xs font-semibold rounded-lg hover:bg-gray-50 shadow-sm"
        >
          <RefreshCw size={14} />
          <span>Refresh Live GPS</span>
        </button>
      </div>

      {deliveries.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-200 shadow-sm">
          <Truck size={36} className="mx-auto text-gray-400 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No deliveries currently in active transit.</p>
          <p className="text-xs text-gray-500 mt-1">Orders in 'PICKED_UP', 'IN_TRANSIT', and 'ARRIVED_AT_STATION' appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {deliveries.map((ord) => (
            <div key={ord._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4 relative overflow-hidden">
              <div className="flex justify-between items-start">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-railBlue/10 text-railBlue uppercase">
                    {ord.orderStatus.replace(/_/g, ' ')}
                  </span>
                  <h3 className="font-bold text-gray-900 text-sm mt-1">{ord.orderNumber}</h3>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-maroon">{ord.trainNumber}</p>
                  <p className="text-[10px] text-gray-500">{ord.deliveryStationCode} (ETA {ord.expectedArrival})</p>
                </div>
              </div>

              {/* Progress Flow Card */}
              <div className="p-3 bg-cream/60 rounded-xl border border-saffron/20 text-xs space-y-2">
                <div className="flex items-center space-x-2">
                  <Store size={15} className="text-maroon shrink-0" />
                  <span className="truncate text-gray-700 font-medium">Kitchen: {ord.vendor?.kitchenName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Truck size={15} className="text-railBlue shrink-0" />
                  <span className="truncate text-gray-700 font-medium">Partner: {ord.deliveryPartner?.fullName || 'Transit Partner'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Train size={15} className="text-green-700 shrink-0" />
                  <span className="truncate text-gray-700 font-medium">Passenger: {ord.passengerName} (Coach {ord.coach}, Seat {ord.seat})</span>
                </div>
              </div>

              {/* Passenger Delivery OTP Indicator (Admin Oversight) */}
              <div className="flex justify-between items-center text-xs pt-1 border-t border-gray-100">
                <span className="text-gray-500">Live Delivery OTP:</span>
                <span className="font-mono font-bold text-maroon px-2 py-0.5 bg-maroon/5 rounded border border-maroon/20">
                  {ord.deliveryOTP?.devDisplayOtp || '••••'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

