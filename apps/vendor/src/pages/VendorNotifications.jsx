import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Train,
  ShoppingBag,
  DollarSign,
  Info,
  Clock,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';

export default function VendorNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/notifications');
      if (res.success && res.data) {
        setNotifications(res.data);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'ORDER':
        return <ShoppingBag className="text-maroon" size={18} />;
      case 'TRAIN':
        return <Train className="text-blue-600" size={18} />;
      case 'PAYOUT':
        return <DollarSign className="text-green-700" size={18} />;
      case 'WARNING':
        return <AlertTriangle className="text-amber-600" size={18} />;
      default:
        return <Info className="text-gray-600" size={18} />;
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filterType === 'ALL') return true;
    return n.type === filterType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Operational Alerts & Notifications</h1>
          <p className="text-xs text-gray-500">
            Real-time alerts for incoming passenger orders, station runner dispatches, train timing updates, and bank payouts
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b pb-2 text-xs font-semibold overflow-x-auto">
        {['ALL', 'ORDER', 'TRAIN', 'PAYOUT'].map((type) => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3 py-1.5 rounded-lg transition ${
              filterType === type
                ? 'bg-maroon text-white font-bold'
                : 'bg-white border text-gray-600 hover:bg-gray-50'
            }`}
          >
            {type === 'ALL' ? 'All Alerts' : `${type} Alerts`}
          </button>
        ))}
      </div>

      {/* Notifications Feed */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white p-8 rounded-xl border text-center text-gray-400 text-sm">
            Loading notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-dashed border-gray-300 text-center">
            <Bell size={36} className="mx-auto text-gray-300 mb-2" />
            <h3 className="font-bold text-gray-800 text-sm">No new notifications</h3>
            <p className="text-xs text-gray-500 mt-1">
              Live operational alerts and train schedule updates will appear here in real-time.
            </p>
          </div>
        ) : (
          filteredNotifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-xl border transition flex items-start space-x-3.5 ${
                n.isRead ? 'bg-white border-gray-200' : 'bg-cream/40 border-saffron/40 shadow-xs'
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-white border border-gray-200 shadow-xs flex items-center justify-center shrink-0">
                {getNotificationIcon(n.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-gray-900 text-xs sm:text-sm">{n.title}</h4>
                  <span className="text-[10px] text-gray-400 shrink-0 flex items-center space-x-1">
                    <Clock size={11} />
                    <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </span>
                </div>

                <p className="text-xs text-gray-600 mt-1 leading-relaxed">{n.message}</p>

                {n.link && (
                  <Link
                    to={n.link}
                    className="inline-flex items-center space-x-1 text-xs font-bold text-maroon hover:underline mt-2"
                  >
                    <span>View Details</span>
                    <ArrowRight size={12} />
                  </Link>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

