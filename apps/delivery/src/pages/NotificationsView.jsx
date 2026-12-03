import React, { useState, useEffect } from 'react';
import api from '../services/api';
import DeliveryLayout from '../components/DeliveryLayout';
import { Bell, ShoppingBag, MapPin, DollarSign, AlertTriangle } from 'lucide-react';

export default function NotificationsView() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/delivery/notifications')
      .then((res) => {
        if (res.success) setNotifications(res.data || []);
      })
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DeliveryLayout>
      <div className="p-4 space-y-4">
        <div>
          <h1 className="text-base font-extrabold text-gray-900 font-display">
            Fleet Notifications
          </h1>
          <p className="text-xs text-gray-500">Live order assignments, doorstep dispatch alerts &amp; payout receipts</p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-gray-400">Loading alerts...</div>
        ) : notifications.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-dashed border-[#F1D9DC] text-center space-y-2">
            <Bell size={32} className="mx-auto text-gray-300" />
            <p className="text-xs font-bold text-gray-700">No New Notifications</p>
            <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
              Real-time delivery dispatch updates and order announcements will arrive here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {notifications.map((n) => (
              <div
                key={n._id}
                className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm flex items-start space-x-3"
              >
                <div className="w-8 h-8 rounded-xl bg-maroon/10 text-maroon flex items-center justify-center shrink-0 mt-0.5">
                  <Bell size={16} />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-gray-900">{n.title}</h3>
                  <p className="text-[11px] text-gray-600 mt-0.5">{n.message}</p>
                  <span className="text-[9px] text-gray-400 mt-1 block">
                    {new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}

