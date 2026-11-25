import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
import {
  Users,
  Store,
  Bike,
  ShoppingBag,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  ArrowUpRight,
  Filter,
  RefreshCw,
  Radio,
  Train,
  Sparkles
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export default function DashboardView() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dateFilter, setDateFilter] = useState('last30days');
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [secondsAgo, setSecondsAgo] = useState(0);

  const filterRef = useRef(dateFilter);
  filterRef.current = dateFilter;

  const fetchDashboard = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get(`/admin/dashboard?range=${filterRef.current}`);
      if (res.success) {
        setStats(res.data);
        setLastUpdated(new Date());
        setSecondsAgo(0);
      }
    } catch (err) {
      console.error('Failed to load dashboard stats', err);
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  // Initial load & filter change
  useEffect(() => {
    fetchDashboard(false);
  }, [dateFilter]);

  // Dual-Layer Real-Time Mechanism:
  // Layer 1: WebSocket event subscription (instant broadcast)
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeUpdates(() => {
      console.log('⚡ Real-time event received! Auto-syncing dashboard KPIs...');
      fetchDashboard(true);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Layer 2: Fast background silent polling (every 4 seconds)
  useEffect(() => {
    const pollTimer = setInterval(() => {
      fetchDashboard(true);
    }, 4000);

    return () => clearInterval(pollTimer);
  }, []);

  // Seconds ago ticker
  useEffect(() => {
    const ticker = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  const formatPaise = (paise) => {
    return `₹${((paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  };

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <div className="w-10 h-10 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-semibold text-gray-500">Connecting to Real-Time Operations Stream...</p>
      </div>
    );
  }

  const { kpis = {}, charts = { dailyOrders: [], stationWiseOrders: [] } } = stats || {};

  return (
    <div className="space-y-6">
      {/* Top Welcome & Filter Ribbon */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h1 className="text-2xl font-bold font-display text-maroon">Central Operations Dashboard</h1>
            {/* Live Real-Time Indicator */}
            <div className="inline-flex items-center space-x-2 bg-emerald-50 border border-emerald-300 text-emerald-800 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
              </span>
              <span>LIVE REAL-TIME STREAM</span>
              <span className="text-[10px] text-emerald-700 font-medium">
                • {secondsAgo <= 1 ? 'Just now' : `${secondsAgo}s ago`}
              </span>
              <button
                onClick={() => fetchDashboard(false)}
                disabled={isRefreshing}
                title="Instant Sync"
                className="hover:text-emerald-950 transition ml-1"
              >
                <RefreshCw size={11} className={isRefreshing ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Real-time railway logistics, verified Jain kitchens, and live financial ledger control
          </p>
        </div>

        {/* Date Filter Buttons */}
        <div className="flex items-center bg-gray-100 p-1 rounded-xl space-x-1 text-xs font-semibold">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'last7days', label: 'Last 7 Days' },
            { id: 'last30days', label: 'Last 30 Days' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setDateFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg transition ${
                dateFilter === f.id
                  ? 'bg-maroon text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Gross Order Value */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden transition-all duration-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Gross Order Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{formatPaise(kpis.grossOrderValuePaise)}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-maroon/10 text-maroon flex items-center justify-center font-bold text-lg">
              ₹
            </div>
          </div>
          <div className="mt-3 flex items-center text-xs text-green-700">
            <TrendingUp size={14} className="mr-1" />
            <span className="font-semibold">Live Pure Food Sales (Indian Railways)</span>
          </div>
        </div>

        {/* Net Platform Revenue */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition-all duration-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Platform Revenue (Commission)</p>
              <p className="text-2xl font-bold text-green-700 mt-1">{formatPaise(kpis.netPlatformRevenuePaise)}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
              <DollarSign size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500 font-medium">Standard 20% platform share booked</p>
        </div>

        {/* Total & Active Orders */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition-all duration-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Today's Orders</p>
              <p className="text-2xl font-bold text-maroon mt-1">{kpis.todayOrders || 0}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-saffron/20 text-saffron-dark flex items-center justify-center">
              <ShoppingBag size={24} />
            </div>
          </div>
          <div className="mt-3 flex items-center space-x-3 text-xs">
            <span className="text-amber-600 font-semibold">{kpis.pendingOrders || 0} Cooking/Ready</span>
            <span className="text-green-700 font-semibold">{kpis.completedOrders || 0} Delivered</span>
          </div>
        </div>

        {/* Live Active Deliveries */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition-all duration-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Live Deliveries</p>
              <p className="text-2xl font-bold text-railBlue mt-1">{kpis.liveDeliveries || 0}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-railBlue flex items-center justify-center">
              <Truck size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500 font-medium">Currently in transit to station platform</p>
        </div>
      </div>

      {/* Network Scale Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Total Passengers</p>
          <p className="text-xl font-bold text-gray-800 mt-1">{kpis.totalCustomers || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Active Kitchens</p>
          <p className="text-xl font-bold text-green-700 mt-1">{kpis.activeKitchens || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Pending Kitchens</p>
          <p className="text-xl font-bold text-saffron-dark mt-1">{kpis.pendingVendors || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Delivery Partners</p>
          <p className="text-xl font-bold text-gray-800 mt-1">{kpis.totalDeliveryPartners || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Online Partners</p>
          <p className="text-xl font-bold text-green-700 mt-1">{kpis.onlineDeliveryPartners || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Vendor Payables</p>
          <p className="text-xl font-bold text-maroon mt-1">{formatPaise(kpis.vendorPayablesPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
          <p className="text-xs text-gray-500 font-medium">Delivery Payables</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatPaise(kpis.deliveryPayablesPaise)}</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Orders Trend */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-base">Daily Order Volume & Revenue Trend</h3>
              <p className="text-xs text-gray-500">Live pure Jain meals delivered across train stations</p>
            </div>
            <div className="text-[11px] text-gray-400 font-mono">
              Real-Time Feed
            </div>
          </div>

          {charts.dailyOrders && charts.dailyOrders.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.dailyOrders}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value, name) => [
                      name === 'revenue' ? `₹${value}` : value,
                      name === 'orders' ? 'Orders' : 'Gross Sales'
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="orders"
                    stroke="#0284C7"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#0284C7' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex flex-col items-center justify-center bg-gray-50/70 border border-dashed border-gray-200 rounded-xl p-6 text-center">
              <ShoppingBag size={36} className="text-gray-300 mb-2" />
              <p className="text-sm font-bold text-gray-700">Awaiting Live Train Orders</p>
              <p className="text-xs text-gray-500 max-w-sm mt-1">
                All dummy test data removed. As passengers place live Jain meal orders on trains, order volume & sales curves will stream here in real-time.
              </p>
            </div>
          )}
        </div>

        {/* Station-Wise Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-base">Top Railway Delivery Stations</h3>
            <p className="text-xs text-gray-500 mb-4">Demand hotspots along major train corridors</p>
            
            {charts.stationWiseOrders && charts.stationWiseOrders.length > 0 ? (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.stationWiseOrders} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="station" type="category" tick={{ fontSize: 11 }} width={55} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#E6A23C" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-60 flex flex-col items-center justify-center bg-gray-50/70 border border-dashed border-gray-200 rounded-xl p-6 text-center">
                <Train size={36} className="text-gray-300 mb-2" />
                <p className="text-sm font-bold text-gray-700">No Station Orders Yet</p>
                <p className="text-xs text-gray-500 max-w-xs mt-1">
                  Active delivery stations will rank here automatically once train passenger orders arrive.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
