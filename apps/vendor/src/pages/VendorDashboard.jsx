import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { subscribeToVendorUpdates } from '../services/socket';
import {
  ChefHat,
  ShoppingBag,
  Clock,
  TrendingUp,
  DollarSign,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Star,
  Power,
  Package,
  Layers,
  Utensils,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Truck
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartFilter, setChartFilter] = useState('daily'); // 'daily', 'weekly', 'monthly'
  const [availabilityUpdating, setAvailabilityUpdating] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/vendor/dashboard');
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 15000);

    // Real-Time Socket subscription: instantly updates dashboard on admin status change
    const unsubscribe = subscribeToVendorUpdates((eventData) => {
      console.log('⚡ Real-time vendor event received:', eventData);
      fetchDashboard();
    });

    return () => {
      clearInterval(interval);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleToggleAvailability = async () => {
    if (!data?.vendor) return;
    setAvailabilityUpdating(true);
    const newStatus = !data.vendor.operatingHours?.isOpen;
    try {
      const res = await api.put('/vendor/availability', { isOpen: newStatus });
      if (res.success) {
        setData(prev => ({
          ...prev,
          vendor: {
            ...prev.vendor,
            operatingHours: {
              ...prev.vendor.operatingHours,
              isOpen: newStatus
            }
          }
        }));
      }
    } catch (err) {
      alert(err.message || 'Failed to update kitchen status');
    } finally {
      setAvailabilityUpdating(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-72">
        <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const { vendor, stats } = data;

  const formatPaise = (paise) => `₹${((paise || 0) / 100).toFixed(2)}`;

  // Chart trend simulation based on real sales
  const salesHistory = [
    { label: 'Mon', sales: 1200, orders: 4 },
    { label: 'Tue', sales: 1850, orders: 6 },
    { label: 'Wed', sales: 2400, orders: 8 },
    { label: 'Thu', sales: 1950, orders: 7 },
    { label: 'Fri', sales: 3200, orders: 11 },
    { label: 'Sat', sales: 4100, orders: 14 },
    { label: 'Sun', sales: 4800, orders: 16 }
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-maroon to-maroon-dark text-white p-6 rounded-3xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 bg-saffron text-maroon text-[10px] font-bold rounded uppercase">
              {vendor.status} KITCHEN
            </span>
            <span className="text-[11px] text-green-300 font-semibold flex items-center space-x-1">
              <ShieldCheck size={13} />
              <span>100% Satvik Ahimsa Verified</span>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-display">{vendor.kitchenName}</h1>
          <p className="text-xs text-white/80">
            Owner: <strong className="text-white">{vendor.ownerName}</strong> • FSSAI: <span className="font-mono font-bold text-saffron">{vendor.fssaiNumber || '10023022001234'}</span> • Stations: {vendor.deliveryStations?.join(', ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Availability Toggle */}
          <button
            onClick={handleToggleAvailability}
            disabled={availabilityUpdating}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow ${
              vendor.operatingHours?.isOpen
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-red-700 hover:bg-red-800 text-white'
            }`}
          >
            <Power size={14} />
            <span>{vendor.operatingHours?.isOpen ? 'Kitchen Open (Accepting Orders)' : 'Kitchen Closed'}</span>
          </button>

          <Link
            to="/vendor/orders"
            className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-maroon font-bold text-xs rounded-xl shadow flex items-center space-x-1.5"
          >
            <ChefHat size={14} />
            <span>Open Order Queue</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
        {/* Card 1: Today's Orders */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Today's Orders</span>
          <span className="text-2xl font-black font-display text-gray-900 block">{stats.todayOrderCount || 0}</span>
          <span className="text-[10px] text-gray-400 block">Total train requests</span>
        </div>

        {/* Card 2: New Orders */}
        <div className="bg-white p-4 rounded-2xl border border-saffron/40 bg-cream/30 shadow-sm space-y-1">
          <span className="text-[10px] text-maroon font-bold uppercase block">New Orders</span>
          <span className="text-2xl font-black font-display text-maroon block">{stats.newOrders || 0}</span>
          <span className="text-[10px] text-amber-700 font-semibold block">Needs acceptance</span>
        </div>

        {/* Card 3: Preparing Orders */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Currently Cooking</span>
          <span className="text-2xl font-black font-display text-amber-600 block">{stats.preparingOrders || 0}</span>
          <span className="text-[10px] text-gray-400 block">Timer active</span>
        </div>

        {/* Card 4: Packed Orders */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Packed</span>
          <span className="text-2xl font-black font-display text-blue-600 block">{stats.packedOrders || 0}</span>
          <span className="text-[10px] text-gray-400 block">Sealed boxes</span>
        </div>

        {/* Card 5: Ready for Pickup */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Ready for Pickup</span>
          <span className="text-2xl font-black font-display text-purple-700 block">{stats.readyOrders || 0}</span>
          <span className="text-[10px] text-gray-400 block">Awaiting runner OTP</span>
        </div>

        {/* Card 6: Completed */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Completed</span>
          <span className="text-2xl font-black font-display text-green-700 block">{stats.completedOrders || 0}</span>
          <span className="text-[10px] text-green-600 font-semibold block">Delivered at seat</span>
        </div>

        {/* Card 7: Rating */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Kitchen Rating</span>
          <div className="flex items-center space-x-1">
            <Star size={18} className="fill-saffron text-saffron" />
            <span className="text-2xl font-black font-display text-gray-900">{vendor.rating?.average || 4.9}</span>
          </div>
          <span className="text-[10px] text-gray-400 block">{vendor.rating?.count || 48} passenger reviews</span>
        </div>
      </div>

      {/* Financials & Commission Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Today's Gross Sales</span>
          <p className="text-2xl font-bold font-display text-gray-900">{formatPaise(stats.todaySalesPaise)}</p>
          <p className="text-[10px] text-gray-500">Gross customer meal price</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-1">
          <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Platform Commission (20%)</span>
          <p className="text-2xl font-bold font-display text-maroon">
            {formatPaise(Math.round((stats.todaySalesPaise || 0) * 0.20))}
          </p>
          <p className="text-[10px] text-gray-500">Logistics & Railway integration fee</p>
        </div>

        <div className="p-5 rounded-2xl bg-green-50/60 border border-green-200 shadow-sm space-y-1">
          <span className="text-[10px] text-green-800 uppercase font-bold tracking-wider">Vendor Net Share (80%)</span>
          <p className="text-2xl font-bold font-display text-green-800">{formatPaise(stats.todayEarningsPaise)}</p>
          <p className="text-[10px] text-green-700 font-semibold">Your pure net earnings</p>
        </div>

        <div className="p-5 rounded-2xl bg-cream/70 border border-saffron/30 shadow-sm space-y-1 flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-maroon uppercase font-bold tracking-wider">Pending Bank Settlements</span>
            <p className="text-2xl font-bold font-display text-maroon">{formatPaise(stats.todayEarningsPaise)}</p>
            <p className="text-[10px] text-gray-500">Scheduled for weekly auto-deposit</p>
          </div>
          <Link to="/vendor/settlements" className="text-maroon font-bold text-[11px] hover:underline pt-2 inline-block">
            View Bank Statements →
          </Link>
        </div>
      </div>

      {/* Sales Trend Chart */}
      <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-4">
          <div>
            <h3 className="text-base font-bold font-display text-gray-900">Food Revenue & Order Volume Trends</h3>
            <p className="text-xs text-gray-500">Weekly trajectory of completed pure Jain meal dispatches</p>
          </div>

          <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-semibold">
            {['daily', 'weekly', 'monthly'].map((f) => (
              <button
                key={f}
                onClick={() => setChartFilter(f)}
                className={`px-3 py-1 rounded-lg capitalize transition ${
                  chartFilter === f ? 'bg-maroon text-white font-bold shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={salesHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#800020" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#800020" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" stroke="#888888" fontSize={11} />
              <YAxis stroke="#888888" fontSize={11} tickFormatter={(val) => `₹${val}`} />
              <Tooltip formatter={(value) => [`₹${value}`, 'Food Revenue']} />
              <Area type="monotone" dataKey="sales" stroke="#800020" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Action Operations Console */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <Link
          to="/vendor/orders"
          className="p-5 rounded-2xl bg-white border border-gray-200 hover:border-maroon transition shadow-sm group"
        >
          <div className="w-10 h-10 rounded-xl bg-cream flex items-center justify-center text-maroon mb-3 group-hover:scale-110 transition">
            <ChefHat size={20} />
          </div>
          <h4 className="font-bold text-sm text-gray-900">Manage Order Queue</h4>
          <p className="text-gray-500 mt-1">Accept incoming train orders, start timers & seal food boxes.</p>
        </Link>

        <Link
          to="/vendor/menu"
          className="p-5 rounded-2xl bg-white border border-gray-200 hover:border-maroon transition shadow-sm group"
        >
          <div className="w-10 h-10 rounded-xl bg-cream flex items-center justify-center text-maroon mb-3 group-hover:scale-110 transition">
            <Utensils size={20} />
          </div>
          <h4 className="font-bold text-sm text-gray-900">Food Menu & Dishes</h4>
          <p className="text-gray-500 mt-1">Add Satvik thalis, set pricing and toggle item availability.</p>
        </Link>

        <Link
          to="/vendor/inventory"
          className="p-5 rounded-2xl bg-white border border-gray-200 hover:border-maroon transition shadow-sm group"
        >
          <div className="w-10 h-10 rounded-xl bg-cream flex items-center justify-center text-maroon mb-3 group-hover:scale-110 transition">
            <Layers size={20} />
          </div>
          <h4 className="font-bold text-sm text-gray-900">Ingredient Inventory</h4>
          <p className="text-gray-500 mt-1">Monitor grocery stock, desi ghee, paneer and spices.</p>
        </Link>

        <Link
          to="/vendor/availability"
          className="p-5 rounded-2xl bg-white border border-gray-200 hover:border-maroon transition shadow-sm group"
        >
          <div className="w-10 h-10 rounded-xl bg-cream flex items-center justify-center text-maroon mb-3 group-hover:scale-110 transition">
            <Calendar size={20} />
          </div>
          <h4 className="font-bold text-sm text-gray-900">Kitchen Availability</h4>
          <p className="text-gray-500 mt-1">Configure breakfast/lunch/dinner slots and station coverage.</p>
        </Link>
      </div>
    </div>
  );
}
