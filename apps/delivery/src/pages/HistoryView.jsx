import React, { useState, useEffect } from 'react';
import api from '../services/api';
import DeliveryLayout from '../components/DeliveryLayout';
import { ShoppingBag, Train, CheckCircle2, XCircle, Clock, MapPin } from 'lucide-react';

export default function HistoryView() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/delivery/history')
      .then((res) => {
        if (res.success) setHistory(res.data || []);
      })
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DeliveryLayout>
      <div className="p-4 space-y-4">
        <div>
          <h1 className="text-base font-extrabold text-gray-900 font-display">
            Delivery History Log
          </h1>
          <p className="text-xs text-gray-500">All past completed and reported passenger drops</p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-gray-400">Loading history...</div>
        ) : history.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-dashed border-gray-200 text-center space-y-2">
            <ShoppingBag size={32} className="mx-auto text-gray-300" />
            <p className="text-xs font-bold text-gray-700">No Past Deliveries</p>
            <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
              Completed train deliveries and earned payouts will be archived here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {history.map((ord) => {
              const isDelivered = ord.orderStatus === 'DELIVERED';
              return (
                <div
                  key={ord._id}
                  className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-xs text-gray-900">
                        #{ord.orderNumber}
                      </span>
                      <p className="text-[11px] text-railBlue font-bold">
                        Train {ord.trainNumber} • {ord.deliveryStationCode}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        isDelivered
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {ord.orderStatus.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-600 border-t border-gray-100 pt-2">
                    <div>
                      <span className="font-semibold text-gray-800">{ord.passengerName}</span>
                      <p className="text-[10px] text-gray-400">Coach {ord.coach}, Seat {ord.seat}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-emerald-700">
                        +₹{((ord.pricing?.deliveryPartnerPayablePaise ?? ord.deliveryEarningPaise ?? ord.pricing?.deliveryFeePaise ?? 0) / 100).toFixed(2)}
                      </span>
                      <p className="text-[9px] text-gray-400">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}

