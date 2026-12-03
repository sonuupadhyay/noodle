import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Hourglass,
  Clock,
  MapPin,
  CheckCircle2,
  PackageCheck,
  AlertCircle,
  RefreshCw,
  ChefHat
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function VendorTimer() {
  const [cookingOrders, setCookingOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCooking = async () => {
    try {
      const res = await api.get('/vendor/orders?status=cooking');
      if (res.success) {
        setCookingOrders(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCooking();
    const interval = setInterval(fetchCooking, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkPacked = async (id) => {
    try {
      const res = await api.post(`/vendor/orders/${id}/mark-packed`);
      if (res.success) {
        fetchCooking();
      }
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Active Cooking Timers & KOT Countdown</h1>
          <p className="text-xs text-gray-500">Live kitchen countdown for active home delivery orders</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : cookingOrders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-gray-200">
          <ChefHat size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No active dishes currently on the stove.</p>
          <p className="text-xs text-gray-400 mt-1">When you accept an order and click "Start Cooking", its real-time countdown timer will run here.</p>
          <Link to="/vendor/orders" className="mt-3 inline-block px-4 py-2 bg-maroon text-white font-bold rounded-xl shadow">
            Go to Orders Queue →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cookingOrders.map((ord) => (
            <div key={ord._id} className="bg-white rounded-3xl border-2 border-orange-300 shadow-md p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-900 uppercase">
                      Cooking Active
                    </span>
                    <h3 className="font-bold text-base text-gray-900 mt-1">{ord.orderNumber}</h3>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#8F2638] text-sm">{ord.deliveryAddress?.city || 'Delivery'}</span>
                    <span className="text-[10px] text-gray-500 block">{ord.deliveryAddress?.locality} • {ord.deliveryAddress?.pincode}</span>
                  </div>
                </div>

                <div className="p-3 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] space-y-1 text-[11px]">
                  <p className="font-bold text-[#8F2638] flex items-center gap-1"><MapPin size={12} /> {ord.deliveryAddress?.recipientName || 'Customer'}</p>
                  <p className="text-gray-600">
                    Estimated Delivery: <strong className="text-gray-900">{ord.estimatedDeliveryAt ? new Date(ord.estimatedDeliveryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : `${ord.estimatedDeliveryMinutes || 35} mins`}</strong>
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Items in Kitchen:</span>
                  <div className="space-y-1">
                    {ord.items?.map((item, i) => (
                      <div key={i} className="flex justify-between items-center py-0.5 text-gray-800 font-semibold">
                        <span>{item.quantity}x {item.name || item.foodName}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual Timer Progress Bar */}
                <div className="space-y-1 pt-2">
                  <div className="flex justify-between text-[10px] text-gray-500 font-bold">
                    <span>Cooking Window</span>
                    <span className="text-orange-700">Deadline: 20 mins</span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-orange-500 to-green-600 h-full w-2/3 rounded-full animate-pulse" />
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleMarkPacked(ord._id)}
                className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center space-x-1.5 transition"
              >
                <PackageCheck size={14} />
                <span>Mark Food Packed & Sealed</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

