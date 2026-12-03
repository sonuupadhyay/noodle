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
  Truck,
  FileSpreadsheet,
  AlertOctagon,
  Bike,
  Hourglass,
  PackageCheck,
  RefreshCw,
  ExternalLink,
  MapPin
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
  Bar,
  Cell
} from 'recharts';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartFilter, setChartFilter] = useState('daily'); // 'daily', 'weekly', 'monthly'
  const [dateRange, setDateRange] = useState('today'); // 'today', 'yesterday', 'last7days', 'last30days', 'thisMonth', 'thisYear', 'custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [availabilityUpdating, setAvailabilityUpdating] = useState(false);

  const fetchDashboard = async (range = dateRange, start = customStart, end = customEnd) => {
    try {
      let query = `?range=${range}`;
      if (range === 'custom' && start && end) {
        query += `&startDate=${start}&endDate=${end}`;
      }
      const res = await api.get(`/vendor/dashboard${query}`);
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load vendor dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(dateRange);
    const interval = setInterval(() => fetchDashboard(dateRange), 12000);

    const unsubscribe = subscribeToVendorUpdates((eventData) => {
      console.log('⚡ Real-time vendor event received:', eventData);
      fetchDashboard(dateRange);
    });

    return () => {
      clearInterval(interval);
      if (unsubscribe) unsubscribe();
    };
  }, [dateRange]);

  const handleRangeChange = (range) => {
    if (range === 'custom') {
      setShowCustomModal(true);
    } else {
      setDateRange(range);
      fetchDashboard(range);
    }
  };

  const applyCustomRange = (e) => {
    e.preventDefault();
    if (!customStart || !customEnd) return;
    setDateRange('custom');
    setShowCustomModal(false);
    fetchDashboard('custom', customStart, customEnd);
  };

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
      <div className="flex flex-col items-center justify-center h-80 space-y-3">
        <div className="w-9 h-9 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-gray-500 font-semibold">Loading Live Kitchen Operations & Analytics...</p>
      </div>
    );
  }

  const { vendor, stats, charts = {}, recentOrders = [], recentSettlements = [] } = data;

  const formatPaise = (paise) => `₹${((paise || 0) / 100).toFixed(2)}`;

  // Chart data
  const chartData = charts.daily && charts.daily.length > 0
    ? charts.daily
    : [
        { label: 'Mon', sales: 1200, orders: 4 },
        { label: 'Tue', sales: 1850, orders: 6 },
        { label: 'Wed', sales: 2400, orders: 8 },
        { label: 'Thu', sales: 1950, orders: 7 },
        { label: 'Fri', sales: 3200, orders: 11 },
        { label: 'Sat', sales: 4100, orders: 14 },
        { label: 'Sun', sales: 4800, orders: 16 }
      ];

  const dateFilterButtons = [
    { id: 'today', label: "Today" },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'last7days', label: 'Last 7 Days' },
    { id: 'last30days', label: 'Last 30 Days' },
    { id: 'thisMonth', label: 'This Month' },
    { id: 'thisYear', label: 'This Year' },
    { id: 'custom', label: 'Custom Date' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white p-6 rounded-3xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold rounded uppercase">
              {vendor.status || 'APPROVED'} KITCHEN
            </span>
            <span className="text-[11px] text-[#FCE8E8] font-semibold flex items-center space-x-1">
              <ShieldCheck size={13} />
              <span>100% Satvik Ahimsa Verified</span>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-display">{vendor.kitchenName}</h1>
          <p className="text-xs text-white/85">
            Owner: <strong className="text-white">{vendor.ownerName}</strong> • FSSAI: <span className="font-mono font-bold text-[#FCE8E8]">{vendor.fssaiLicense || vendor.fssaiNumber || '10023022001234'}</span> • Cities: {vendor.serviceCities?.join(', ') || vendor.address?.city || 'Local Hub'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Availability Toggle */}
          <button
            onClick={handleToggleAvailability}
            disabled={availabilityUpdating}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow ${
              vendor.operatingHours?.isOpen
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#651B2B] hover:bg-[#24151A] text-white'
            }`}
          >
            <Power size={14} />
            <span>{vendor.operatingHours?.isOpen ? 'Kitchen Open (Accepting Orders)' : 'Kitchen Closed'}</span>
          </button>

          <Link
            to="/vendor/orders"
            className="px-4 py-2 bg-[#FCE8E8] hover:bg-white text-[#8F2638] font-bold text-xs rounded-xl shadow flex items-center space-x-1.5"
          >
            <ChefHat size={14} />
            <span>Open Order Queue</span>
          </Link>
        </div>
      </div>

      {/* Date Range Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-[#F1D9DC] shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <Calendar size={15} className="text-[#C94C5A]" />
          <span className="font-bold text-gray-700">Analytics Filter:</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {dateFilterButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => handleRangeChange(btn.id)}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition ${
                dateRange === btn.id
                  ? 'bg-[#C94C5A] text-white shadow-xs'
                  : 'bg-[#FFF3F3] hover:bg-[#FCE8E8] text-[#66565A]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2 text-gray-500 font-mono text-[11px]">
          <span>Fleet: {stats.activePartnersCount || 0} Online Riders</span>
        </div>
      </div>

      {/* Custom Date Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <h3 className="font-bold text-sm text-gray-900">Custom Date Range</h3>
            <form onSubmit={applyCustomRange} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 font-bold mb-1">Start Date</label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full p-2 border rounded-lg text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-600 font-bold mb-1">End Date</label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full p-2 border rounded-lg text-xs"
                  required
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="px-3 py-1.5 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#C94C5A] text-white font-bold rounded-lg shadow"
                >
                  Apply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8 Operational Order Status Cards (1 to 8) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
        {/* 1. Today's Orders */}
        <Link to="/vendor/orders" className="bg-white p-3.5 rounded-2xl border border-[#F1D9DC] shadow-xs hover:border-[#C94C5A] transition block">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Today's Orders</span>
          <span className="text-xl font-black font-display text-gray-900 block mt-0.5">{stats.todayOrderCount || 0}</span>
          <span className="text-[10px] text-gray-400 block truncate">Total orders today</span>
        </Link>

        {/* 2. New Orders */}
        <Link to="/vendor/orders?tab=new" className="bg-white p-3.5 rounded-2xl border border-amber-300 bg-amber-50/40 shadow-xs hover:border-amber-400 transition block">
          <span className="text-[10px] text-amber-900 font-bold uppercase block">New Orders</span>
          <span className="text-xl font-black font-display text-amber-700 block mt-0.5">{stats.newOrders || 0}</span>
          <span className="text-[10px] text-amber-800 font-semibold block truncate">Needs acceptance</span>
        </Link>

        {/* 3. Upcoming Orders */}
        <Link to="/vendor/orders?tab=upcoming" className="bg-white p-3.5 rounded-2xl border border-[#F1D9DC] bg-[#FFF3F3] shadow-xs hover:border-[#C94C5A] transition block">
          <span className="text-[10px] text-[#8F2638] font-bold uppercase block">Upcoming</span>
          <span className="text-xl font-black font-display text-[#8F2638] block mt-0.5">{stats.upcomingOrders || 0}</span>
          <span className="text-[10px] text-[#66565A] block truncate">Queued in kitchen</span>
        </Link>

        {/* 4. Active Orders */}
        <Link to="/vendor/orders?tab=active" className="bg-white p-3.5 rounded-2xl border border-orange-200 bg-orange-50/40 shadow-xs hover:border-orange-400 transition block">
          <span className="text-[10px] text-orange-900 font-bold uppercase block">Active Orders</span>
          <span className="text-xl font-black font-display text-orange-700 block mt-0.5">{stats.activeOrders || 0}</span>
          <span className="text-[10px] text-orange-800 font-semibold block truncate">In live pipeline</span>
        </Link>

        {/* 5. Cooking Orders */}
        <Link to="/vendor/orders?tab=cooking" className="bg-white p-3.5 rounded-2xl border border-red-200 bg-red-50/40 shadow-xs hover:border-red-400 transition block">
          <span className="text-[10px] text-red-900 font-bold uppercase block">Cooking</span>
          <span className="text-xl font-black font-display text-red-700 block mt-0.5">{stats.preparingOrders || 0}</span>
          <span className="text-[10px] text-red-800 font-semibold block truncate">Timer active</span>
        </Link>

        {/* 6. Packed Orders */}
        <Link to="/vendor/orders?tab=packed" className="bg-white p-3.5 rounded-2xl border border-blue-200 bg-blue-50/40 shadow-xs hover:border-blue-400 transition block">
          <span className="text-[10px] text-blue-900 font-bold uppercase block">Packed</span>
          <span className="text-xl font-black font-display text-blue-700 block mt-0.5">{stats.packedOrders || 0}</span>
          <span className="text-[10px] text-gray-500 block truncate">Sealed boxes</span>
        </Link>

        {/* 7. Completed Orders */}
        <Link to="/vendor/orders?tab=completed" className="bg-white p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-xs hover:border-emerald-400 transition block">
          <span className="text-[10px] text-emerald-900 font-bold uppercase block">Completed</span>
          <span className="text-xl font-black font-display text-emerald-700 block mt-0.5">{stats.completedOrders || 0}</span>
          <span className="text-[10px] text-emerald-800 font-semibold block truncate">Delivered to customer</span>
        </Link>

        {/* 8. Cancelled Orders */}
        <Link to="/vendor/orders?tab=cancelled" className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs hover:border-red-400 transition block">
          <span className="text-[10px] text-gray-500 font-bold uppercase block">Cancelled</span>
          <span className="text-xl font-black font-display text-gray-700 block mt-0.5">{stats.cancelledOrders || 0}</span>
          <span className="text-[10px] text-gray-400 block truncate">Rejected / Failed</span>
        </Link>
      </div>

      {/* Financials & Commission Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-xs space-y-1">
          <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">
            {dateRange === 'today' ? "Today's Food Sales" : "Selected Period Sales"}
          </span>
          <p className="text-2xl font-bold font-display text-gray-900">
            {formatPaise(dateRange === 'today' ? stats.todaySalesPaise : (stats.rangeSalesPaise || stats.totalSalesPaise))}
          </p>
          <p className="text-[10px] text-gray-500">Gross customer meal price (100%)</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-xs space-y-1">
          <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Platform Commission (20%)</span>
          <p className="text-2xl font-bold font-display text-maroon">
            {formatPaise(dateRange === 'today' ? stats.todayCommissionPaise : (stats.rangeCommissionPaise || stats.totalCommissionPaise))}
          </p>
          <p className="text-[10px] text-gray-500">Delivery logistics & marketplace fee</p>
        </div>

        <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-xs space-y-1">
          <span className="text-[10px] text-emerald-800 uppercase font-bold tracking-wider">Net Vendor Earnings (80%)</span>
          <p className="text-2xl font-bold font-display text-emerald-800">
            {formatPaise(dateRange === 'today' ? stats.todayEarningsPaise : (stats.rangeEarningsPaise || stats.totalEarningsPaise))}
          </p>
          <p className="text-[10px] text-emerald-700 font-semibold">Your pure net earnings</p>
        </div>

        <div className="p-5 rounded-2xl bg-cream/70 border border-saffron/30 shadow-xs space-y-1 flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-maroon uppercase font-bold tracking-wider">Pending Bank Settlements</span>
            <p className="text-2xl font-bold font-display text-maroon">{formatPaise(stats.pendingSettlementsPaise)}</p>
            <p className="text-[10px] text-gray-500">Scheduled for weekly auto-deposit</p>
          </div>
          <Link to="/vendor/settlements" className="text-maroon font-bold text-[11px] hover:underline pt-2 inline-flex items-center space-x-1">
            <span>View Bank Statements</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* Analytics Row: Sales Graph + Order Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-4">
            <div>
              <h3 className="text-base font-bold font-display text-gray-900">Food Revenue & Order Volume Trends</h3>
              <p className="text-xs text-gray-500">Trajectory of completed pure Jain meal orders across your delivery zones</p>
            </div>

            <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-semibold">
              {['daily', 'weekly', 'monthly'].map((f) => (
                <button
                  key={f}
                  onClick={() => setChartFilter(f)}
                  className={`px-3 py-1 rounded-lg capitalize transition ${
                    chartFilter === f ? 'bg-maroon text-white font-bold shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C94C5A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C94C5A" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="label" stroke="#888888" fontSize={11} />
                <YAxis stroke="#888888" fontSize={11} tickFormatter={(val) => `₹${val}`} />
                <Tooltip formatter={(value) => [`₹${value}`, 'Food Revenue']} />
                <Area type="monotone" dataKey="sales" stroke="#C94C5A" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Breakdown (1 Col) */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="border-b pb-3">
            <h3 className="text-base font-bold font-display text-gray-900">Order Status Distribution</h3>
            <p className="text-xs text-gray-500">Live breakdown of kitchen orders</p>
          </div>

          <div className="space-y-3 my-auto">
            {(charts.statusDistribution || []).map((st) => {
              const total = stats.totalOrderCount || 1;
              const pct = Math.round((st.count / total) * 100);
              return (
                <div key={st.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700">{st.name}</span>
                    <span className="font-mono text-gray-900 font-bold">{st.count} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: st.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-600">Customer Complaints:</span>
            <span className="font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
              {stats.complaintsCount || 0} Open
            </span>
          </div>
        </div>
      </div>

      {/* Insights: Best-Selling Dishes & Locality Sales */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Best-Selling Food Items */}
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="text-sm font-bold font-display text-gray-900">Top Best-Selling Satvik Dishes</h3>
              <p className="text-[11px] text-gray-500">Most requested dishes by customers</p>
            </div>
            <Link to="/vendor/menu" className="text-[#8F2638] font-bold hover:underline">
              Manage Menu →
            </Link>
          </div>

          {(!charts.bestSellingItems || charts.bestSellingItems.length === 0) ? (
            <div className="p-8 text-center text-gray-400">
              <Utensils size={32} className="mx-auto text-gray-300 mb-2" />
              <p>No dish order history yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {charts.bestSellingItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC]">
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-[#FCE8E8] text-[#8F2638] font-bold flex items-center justify-center text-xs">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-gray-900">{item.name}</p>
                      <span className="text-[10px] text-gray-500 font-mono">{item.quantity} portions delivered</span>
                    </div>
                  </div>
                  <span className="font-bold font-mono text-gray-900">₹{item.revenueRupees}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Locality / Area Sales */}
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="text-sm font-bold font-display text-gray-900">Locality & Area Deliveries</h3>
              <p className="text-[11px] text-gray-500">Customer demand across your serviceable areas</p>
            </div>
            <Link to="/vendor/availability" className="text-[#8F2638] font-bold hover:underline">
              Service Areas →
            </Link>
          </div>

          {(!charts.areaWiseSales || charts.areaWiseSales.length === 0) ? (
            <div className="p-8 text-center text-gray-400">
              <MapPin size={32} className="mx-auto text-gray-300 mb-2" />
              <p>No area deliveries recorded yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(charts.areaWiseSales || []).map((st, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC]">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-xl bg-[#FCE8E8] text-[#8F2638] font-bold flex items-center justify-center text-xs">
                      <MapPin size={14} />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{st.area || st.locality || 'Local Area'} {st.city ? `• ${st.city}` : ''}</p>
                      <span className="text-[10px] text-gray-500 font-mono">{st.orders} deliveries</span>
                    </div>
                  </div>
                  <span className="font-bold font-mono text-emerald-700">₹{st.salesRupees}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-3xl border border-[#F1D9DC] shadow-xs overflow-hidden">
        <div className="p-5 border-b flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-gray-900 font-display">Recent Kitchen Orders</h3>
            <p className="text-xs text-gray-500">Live orders currently in active or completed workflow</p>
          </div>
          <Link to="/vendor/orders" className="text-xs font-bold text-[#8F2638] hover:underline">
            View All Orders →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FFF3F3] border-b border-[#F1D9DC] text-gray-600 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Customer & Area</th>
                <th className="py-3 px-4">PIN Code</th>
                <th className="py-3 px-4">Dishes</th>
                <th className="py-3 px-4">Net Payout</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">
                    No orders recorded yet. When customers place orders, they will appear here live.
                  </td>
                </tr>
              ) : (
                recentOrders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-[#FFF3F3]/50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-gray-900">#{ord.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-800">{ord.deliveryAddress?.recipientName || 'Customer'}</p>
                      <span className="text-[10px] text-gray-500">{ord.deliveryAddress?.locality || ''}, {ord.deliveryAddress?.city || ''}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-gray-800">
                      {ord.deliveryAddress?.pincode || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-gray-700">
                      {(ord.items || []).map(it => `${it.quantity}x ${it.name}`).join(', ')}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                      ₹{ord.vendorEarningsRupees}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ord.orderStatus === 'DELIVERED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.orderStatus === 'CANCELLED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/vendor/orders?tab=${ord.orderStatus === 'DELIVERED' ? 'completed' : 'active'}`}
                        className="text-[#8F2638] hover:underline font-bold"
                      >
                        Details →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
