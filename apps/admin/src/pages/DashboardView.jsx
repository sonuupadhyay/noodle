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
  FileSpreadsheet,
  Download,
  Calendar,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Award,
  BarChart3,
  Percent,
  ShieldCheck,
  Building2,
  Sparkles,
  ArrowUpDown,
  SlidersHorizontal,
  X,
  FileText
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
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import {
  exportTableToExcel,
  exportTableToCSV,
  exportMasterAnalyticsWorkbook
} from '../utils/excelExport';

export default function DashboardView() {
  // Navigation Sub-Tabs
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'registrations' | 'sales' | 'performance' | 'period' | 'export'

  // Global Date Filter State
  const [dateFilter, setDateFilter] = useState('last30days');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [showCustomPicker, setShowCustomPicker] = useState(false);

  // Vendor Isolation Selector
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [vendorsList, setVendorsList] = useState([]);

  // Live Refresh State
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [secondsAgo, setSecondsAgo] = useState(0);

  // Tab Data States
  const [overviewData, setOverviewData] = useState(null);
  const [registrationData, setRegistrationData] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [performanceData, setPerformanceData] = useState(null);
  const [periodReportData, setPeriodReportData] = useState(null);
  const [selectedPeriodType, setSelectedPeriodType] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'yearly'

  // Registration Table Filters & Pagination
  const [regSearch, setRegSearch] = useState('');
  const [regStatus, setRegStatus] = useState('ALL');
  const [regCity, setRegCity] = useState('ALL');
  const [regPage, setRegPage] = useState(1);
  const [regSortField, setRegSortField] = useState('createdAt');
  const [regSortOrder, setRegSortOrder] = useState('desc');

  // Sales Table Filters & Pagination
  const [salesSearch, setSalesSearch] = useState('');
  const [salesOrderStatus, setSalesOrderStatus] = useState('ALL');
  const [salesPaymentStatus, setSalesPaymentStatus] = useState('ALL');
  const [salesArea, setSalesArea] = useState('ALL');
  const [salesPage, setSalesPage] = useState(1);
  const [salesSortField, setSalesSortField] = useState('createdAt');
  const [salesSortOrder, setSalesSortOrder] = useState('desc');

  // Vendor Drill-down Modal State
  const [selectedVendorDetail, setSelectedVendorDetail] = useState(null);
  const [isExportingMaster, setIsExportingMaster] = useState(false);

  // Fetch initial vendors list for dropdown
  useEffect(() => {
    api.get('/admin/vendors')
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setVendorsList(res.data);
        }
      })
      .catch((err) => console.warn('Could not load vendors list for filter', err));
  }, []);

  // Build Query String for API requests
  const buildQueryParams = (extra = {}) => {
    const params = new URLSearchParams();
    params.set('range', dateFilter);
    if (dateFilter === 'custom') {
      if (customStartDate) params.set('startDate', customStartDate);
      if (customEndDate) params.set('endDate', customEndDate);
    }
    if (selectedVendorId) {
      params.set('vendorId', selectedVendorId);
    }
    Object.entries(extra).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, v);
      }
    });
    return params.toString();
  };

  // 1. Fetch Overview Tab
  const fetchOverview = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const q = buildQueryParams();
      const res = await api.get(`/admin/analytics/overview?${q}`);
      if (res.success && res.data) {
        setOverviewData(res.data);
        setLastUpdated(new Date());
        setSecondsAgo(0);
      }
    } catch (err) {
      console.error('Failed to load overview analytics', err);
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  // 2. Fetch Registration Analytics Tab
  const fetchRegistrations = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const q = buildQueryParams({
        search: regSearch,
        status: regStatus,
        city: regCity,
        page: regPage,
        limit: 15,
        sortField: regSortField,
        sortOrder: regSortOrder
      });
      const res = await api.get(`/admin/analytics/vendor-registrations?${q}`);
      if (res.success && res.data) {
        setRegistrationData(res.data);
      }
    } catch (err) {
      console.error('Failed to load registration analytics', err);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  // 3. Fetch Sales Analytics Tab
  const fetchSales = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const q = buildQueryParams({
        search: salesSearch,
        orderStatus: salesOrderStatus,
        paymentStatus: salesPaymentStatus,
        area: salesArea,
        page: salesPage,
        limit: 15,
        sortField: salesSortField,
        sortOrder: salesSortOrder
      });
      const res = await api.get(`/admin/analytics/vendor-sales?${q}`);
      if (res.success && res.data) {
        setSalesData(res.data);
      }
    } catch (err) {
      console.error('Failed to load sales analytics', err);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  // 4. Fetch Vendor Performance Tab
  const fetchPerformance = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const q = buildQueryParams();
      const res = await api.get(`/admin/analytics/vendor-performance?${q}`);
      if (res.success && res.data) {
        setPerformanceData(res.data);
      }
    } catch (err) {
      console.error('Failed to load performance analytics', err);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  // 5. Fetch Period Aggregated Reports Tab
  const fetchPeriodReports = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get(`/admin/analytics/period-reports?period=${selectedPeriodType}&limit=35`);
      if (res.success && res.data) {
        setPeriodReportData(res.data);
      }
    } catch (err) {
      console.error('Failed to load period reports', err);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  // Dispatch fetch according to active tab or global changes
  useEffect(() => {
    if (activeTab === 'overview') fetchOverview(false);
    else if (activeTab === 'registrations') fetchRegistrations(false);
    else if (activeTab === 'sales') fetchSales(false);
    else if (activeTab === 'performance') fetchPerformance(false);
    else if (activeTab === 'period') fetchPeriodReports(false);
  }, [
    activeTab,
    dateFilter,
    selectedVendorId,
    regPage,
    regStatus,
    regCity,
    regSortField,
    regSortOrder,
    salesPage,
    salesOrderStatus,
    salesPaymentStatus,
    salesArea,
    salesSortField,
    salesSortOrder,
    selectedPeriodType
  ]);

  // Dual-Layer Real-Time Mechanism:
  // Layer 1: WebSocket event subscription (instant broadcast)
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeUpdates(() => {
      console.log('⚡ Real-time event received! Auto-syncing analytics...');
      if (activeTab === 'overview') fetchOverview(true);
      else if (activeTab === 'registrations') fetchRegistrations(true);
      else if (activeTab === 'sales') fetchSales(true);
      else if (activeTab === 'performance') fetchPerformance(true);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [activeTab, dateFilter, selectedVendorId]);

  // Layer 2: Fast background silent polling (every 5 seconds)
  useEffect(() => {
    const pollTimer = setInterval(() => {
      if (activeTab === 'overview') fetchOverview(true);
    }, 5000);

    return () => clearInterval(pollTimer);
  }, [activeTab, dateFilter, selectedVendorId]);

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

  // Handle Master Excel Export
  const handleDownloadMasterExcel = async () => {
    setIsExportingMaster(true);
    try {
      const q = buildQueryParams();
      const res = await api.get(`/admin/analytics/export?${q}`);
      if (res.success && res.data) {
        const filterName = dateFilter.toUpperCase();
        exportMasterAnalyticsWorkbook(res.data, filterName);
      }
    } catch (err) {
      console.error('Failed to export master report', err);
      alert('Error generating Excel report. Please try again.');
    } finally {
      setIsExportingMaster(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Global Date Filter Controls */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold font-display text-maroon">Central Operations & Reporting ERP</h1>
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
                onClick={() => {
                  if (activeTab === 'overview') fetchOverview(false);
                  else if (activeTab === 'registrations') fetchRegistrations(false);
                  else if (activeTab === 'sales') fetchSales(false);
                  else if (activeTab === 'performance') fetchPerformance(false);
                  else if (activeTab === 'period') fetchPeriodReports(false);
                }}
                disabled={isRefreshing}
                title="Instant Sync"
                className="hover:text-emerald-950 transition ml-1"
              >
                <RefreshCw size={11} className={isRefreshing ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Real-time neighborhood logistics, verified restaurant partners, and live financial ledger control
          </p>
        </div>

        {/* Global Filter Buttons & Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Vendor Specific Filter */}
          <div className="relative">
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className="text-xs font-semibold px-3 py-1.5 border border-gray-300 rounded-xl bg-gray-50 text-gray-700 focus:outline-none focus:ring-1 focus:ring-maroon"
            >
              <option value="">All Kitchens / Vendors</option>
              {vendorsList.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.kitchenName} ({v.address?.city || 'City'})
                </option>
              ))}
            </select>
          </div>

          {/* Preset Date Range Buttons */}
          <div className="flex items-center bg-gray-100 p-1 rounded-xl flex-wrap gap-1 text-xs font-semibold">
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'thisWeek', label: 'This Week' },
              { id: 'last7days', label: 'Last 7 Days' },
              { id: 'thisMonth', label: 'This Month' },
              { id: 'last30days', label: 'Last 30 Days' },
              { id: 'thisYear', label: 'This Year' },
              { id: 'custom', label: 'Custom' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setDateFilter(f.id);
                  if (f.id === 'custom') {
                    setShowCustomPicker(true);
                  } else {
                    setShowCustomPicker(false);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg transition ${
                  dateFilter === f.id
                    ? 'bg-maroon text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Master Excel Export Button */}
          <button
            onClick={handleDownloadMasterExcel}
            disabled={isExportingMaster}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow-sm transition"
            title="Download complete 8-sheet Excel workbook with all filtered data"
          >
            <FileSpreadsheet size={14} className={isExportingMaster ? 'animate-spin' : ''} />
            <span>{isExportingMaster ? 'Compiling...' : 'Export Excel (.xlsx)'}</span>
          </button>
        </div>
      </div>

      {/* Custom Date Range Picker Modal/Bar */}
      {showCustomPicker && (
        <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-xl flex flex-wrap items-center gap-4 text-xs animate-fadeIn">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-gray-700">From Date:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2.5 py-1 border border-gray-300 rounded-lg bg-white"
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="font-bold text-gray-700">To Date:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2.5 py-1 border border-gray-300 rounded-lg bg-white"
            />
          </div>
          <button
            onClick={() => {
              if (activeTab === 'overview') fetchOverview(false);
              else if (activeTab === 'registrations') fetchRegistrations(false);
              else if (activeTab === 'sales') fetchSales(false);
              else if (activeTab === 'performance') fetchPerformance(false);
            }}
            className="px-4 py-1 bg-maroon text-white font-bold rounded-lg shadow-sm hover:bg-maroon-dark transition"
          >
            Apply Custom Range
          </button>
          <button
            onClick={() => setShowCustomPicker(false)}
            className="text-gray-500 hover:text-gray-700 font-semibold"
          >
            Hide
          </button>
        </div>
      )}

      {/* 2. Navigation Sub-Tabs Bar */}
      <div className="flex border-b border-gray-200 bg-white px-3 rounded-xl shadow-sm overflow-x-auto scrollbar-none">
        {[
          { id: 'overview', label: 'Business Overview', icon: BarChart3 },
          { id: 'registrations', label: 'Vendor Registration Reports', icon: Store },
          { id: 'sales', label: 'Vendor Sales Reports', icon: ShoppingBag },
          { id: 'performance', label: 'Vendor Performance & Growth', icon: Award },
          { id: 'period', label: 'Daily / Weekly / Monthly / Yearly', icon: Calendar },
          { id: 'export', label: 'Excel Export Center', icon: FileSpreadsheet }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-3.5 text-xs font-bold border-b-2 transition whitespace-nowrap ${
                isActive
                  ? 'border-maroon text-maroon bg-cream/30'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. TAB CONTENT VIEWS */}

      {/* ======================================================== */}
      {/* TAB 1: BUSINESS OVERVIEW                                */}
      {/* ======================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Main KPI Cards Grid */}
          {(() => {
            const kpis = overviewData?.kpis || {};
            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Gross Order Value */}
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition hover:shadow-md">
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
                      <span className="font-semibold">Live Pure Food Sales (Noodle Marketplace)</span>
                    </div>
                  </div>

                  {/* Platform Revenue */}
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition hover:shadow-md">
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

                  {/* Total Orders */}
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Order Volume</p>
                        <p className="text-2xl font-bold text-maroon mt-1">{kpis.totalOrders || 0}</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-saffron/20 text-saffron-dark flex items-center justify-center">
                        <ShoppingBag size={24} />
                      </div>
                    </div>
                    <div className="mt-3 flex items-center space-x-3 text-xs">
                      <span className="text-amber-600 font-semibold">{kpis.pendingOrders || 0} In-Kitchen</span>
                      <span className="text-green-700 font-semibold">{kpis.completedOrders || 0} Delivered</span>
                    </div>
                  </div>

                  {/* Live Deliveries */}
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm transition hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Live Deliveries</p>
                        <p className="text-2xl font-bold text-[#8F2638] mt-1">{kpis.liveDeliveries || 0}</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center">
                        <Truck size={24} />
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-gray-500 font-medium">Currently out for doorstep delivery</p>
                  </div>
                </div>

                {/* Scale & Network Overview Ribbon */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Customers</p>
                    <p className="text-xl font-bold text-gray-800 mt-1">{kpis.totalCustomers || 0}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Active Kitchens</p>
                    <p className="text-xl font-bold text-green-700 mt-1">{kpis.activeKitchens || 0}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Pending Kitchens</p>
                    <p className="text-xl font-bold text-amber-600 mt-1">{kpis.pendingVendors || 0}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Delivery Fleet</p>
                    <p className="text-xl font-bold text-gray-800 mt-1">{kpis.totalDeliveryPartners || 0}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Online Fleet</p>
                    <p className="text-xl font-bold text-green-700 mt-1">{kpis.onlineDeliveryPartners || 0}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Vendor Payables</p>
                    <p className="text-xl font-bold text-maroon mt-1">{formatPaise(kpis.vendorPayablesPaise)}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                    <p className="text-[11px] text-gray-500 font-medium uppercase">Fleet Payables</p>
                    <p className="text-xl font-bold text-emerald-700 mt-1">{formatPaise(kpis.deliveryPayablesPaise)}</p>
                  </div>
                </div>
              </>
            );
          })()}

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sales & Orders Trend */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Order Volume & Revenue Trend</h3>
                  <p className="text-xs text-gray-500">Live meals delivered across city neighborhoods ({dateFilter})</p>
                </div>
                <div className="text-[11px] text-gray-400 font-mono">Real-Time Feed</div>
              </div>

              {overviewData?.charts?.salesAndOrdersTrend?.length > 0 ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overviewData.charts.salesAndOrdersTrend}>
                      <defs>
                        <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C94C5A" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#C94C5A" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(value, name) => [name === 'sales' ? `₹${value}` : value, name === 'sales' ? 'Sales (₹)' : 'Orders']} />
                      <Legend />
                      <Area yAxisId="left" type="monotone" dataKey="sales" name="Sales (₹)" stroke="#C94C5A" fillOpacity={1} fill="url(#salesGrad)" />
                      <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#8F2638" strokeWidth={3} dot={{ r: 4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-72 flex flex-col items-center justify-center bg-[#FFF3F3]/60 border border-dashed border-[#F1D9DC] rounded-xl p-6 text-center">
                  <ShoppingBag size={36} className="text-[#E8A0A8] mb-2" />
                  <p className="text-sm font-bold text-gray-700">Awaiting Food Orders</p>
                  <p className="text-xs text-gray-500 max-w-sm mt-1">
                    No orders in this specific filter range. Live orders will populate automatically.
                  </p>
                </div>
              )}
            </div>

            {/* Area / City Distribution */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Top Delivery Cities & Areas</h3>
                <p className="text-xs text-gray-500 mb-4">Neighborhoods with highest food order demand</p>

                {overviewData?.charts?.areaDistribution?.length > 0 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overviewData.charts.areaDistribution} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="area" type="category" tick={{ fontSize: 11 }} width={75} />
                        <Tooltip formatter={(val, name) => [name === 'revenue' ? `₹${val}` : val, name === 'revenue' ? 'Revenue' : 'Deliveries']} />
                        <Bar dataKey="count" name="Deliveries" fill="#C94C5A" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center bg-[#FFF3F3]/60 border border-dashed border-[#F1D9DC] rounded-xl p-6 text-center">
                    <Building2 size={36} className="text-[#E8A0A8] mb-2" />
                    <p className="text-sm font-bold text-gray-700">No Area Orders Yet</p>
                    <p className="text-xs text-gray-500 max-w-xs mt-1">
                      Active delivery cities and PIN zones will rank here automatically.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: VENDOR REGISTRATION ANALYTICS                    */}
      {/* ======================================================== */}
      {activeTab === 'registrations' && (
        <div className="space-y-6">
          {/* Vendor Registration KPI Cards */}
          {(() => {
            const k = registrationData?.kpis || {};
            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Total Registered</p>
                  <p className="text-2xl font-black text-gray-900 mt-1">{k.totalRegisteredVendors || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">New In Period</p>
                  <p className="text-2xl font-black text-maroon mt-1">{k.newRegistrationsInPeriod || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Approved</p>
                  <p className="text-2xl font-black text-green-700 mt-1">{k.approvedVendors || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Pending Review</p>
                  <p className="text-2xl font-black text-amber-600 mt-1">{k.pendingApprovals || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Rejected</p>
                  <p className="text-2xl font-black text-red-600 mt-1">{k.rejectedApplications || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Suspended</p>
                  <p className="text-2xl font-black text-gray-500 mt-1">{k.suspendedVendors || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Active Kitchens</p>
                  <p className="text-2xl font-black text-emerald-700 mt-1">{k.activeVendors || 0}</p>
                </div>
              </div>
            );
          })()}

          {/* Registration Trend Chart */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Vendor Registration & Onboarding Trend</h3>
                <p className="text-xs text-gray-500">
                  Application submission velocity vs Approved onboarding ({dateFilter})
                </p>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <button
                  onClick={() => {
                    const records = registrationData?.registrationTrend || [];
                    exportTableToCSV(records, `vendor_registration_trend_${dateFilter}.csv`);
                  }}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 flex items-center space-x-1 font-semibold"
                >
                  <Download size={13} />
                  <span>Trend CSV</span>
                </button>
              </div>
            </div>

            {registrationData?.registrationTrend?.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={registrationData.registrationTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="registrations" name="New Registrations" fill="#C94C5A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="approved" name="Approved" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center bg-gray-50/70 border border-dashed border-gray-200 rounded-xl p-6 text-center">
                <Store size={36} className="text-gray-300 mb-2" />
                <p className="text-sm font-bold text-gray-700">No Registrations in Period</p>
              </div>
            )}
          </div>

          {/* Vendor Registration Excel Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Table Header Controls */}
            <div className="p-5 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-50/50">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Registered Vendor Master Directory (Excel-Style)</h3>
                <p className="text-xs text-gray-500">
                  Full verified restaurant profiles, contact numbers, cities, approvals, and sales volume
                </p>
              </div>

              {/* Table Toolbar */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Search Input */}
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search restaurant, owner, city..."
                    value={regSearch}
                    onChange={(e) => {
                      setRegSearch(e.target.value);
                      setRegPage(1);
                    }}
                    className="pl-9 pr-3 py-1.5 text-xs border border-gray-300 rounded-xl bg-white w-56 focus:outline-none focus:ring-1 focus:ring-maroon"
                  />
                  {regSearch && (
                    <button onClick={() => setRegSearch('')} className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600">
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Status Filter */}
                <select
                  value={regStatus}
                  onChange={(e) => {
                    setRegStatus(e.target.value);
                    setRegPage(1);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold border border-gray-300 rounded-xl bg-white focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="APPROVED">Approved</option>
                  <option value="PENDING_VERIFICATION">Pending Verification</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>

                {/* Export Buttons */}
                <button
                  onClick={() => {
                    const records = registrationData?.table?.records || [];
                    exportTableToExcel(records, `vendor_registrations_${dateFilter}.xlsx`, 'Vendors');
                  }}
                  className="px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1"
                >
                  <FileSpreadsheet size={13} />
                  <span>Export Excel</span>
                </button>
                <button
                  onClick={() => {
                    const records = registrationData?.table?.records || [];
                    exportTableToCSV(records, `vendor_registrations_${dateFilter}.csv`);
                  }}
                  className="px-3 py-1.5 border border-gray-300 hover:bg-gray-100 font-semibold text-xs rounded-xl transition flex items-center space-x-1 text-gray-700"
                >
                  <Download size={13} />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {/* Table Component */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-100/80 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[11px] sticky top-0">
                    <th className="py-3 px-4">Sr. No.</th>
                    <th className="py-3 px-4">Vendor ID</th>
                    <th className="py-3 px-4">Restaurant Name</th>
                    <th className="py-3 px-4">Owner Name</th>
                    <th className="py-3 px-4">Mobile Number</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Registration Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Total Orders</th>
                    <th className="py-3 px-4 text-right">Total Sales (₹)</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {registrationData?.table?.records?.length > 0 ? (
                    registrationData.table.records.map((row) => (
                      <tr key={row.vendorId} className="hover:bg-amber-50/40 transition">
                        <td className="py-3 px-4 font-mono font-medium text-gray-400">{row.srNo}</td>
                        <td className="py-3 px-4 font-mono font-bold text-gray-800">{row.vendorCode}</td>
                        <td className="py-3 px-4 font-bold text-maroon">{row.restaurantName}</td>
                        <td className="py-3 px-4 font-medium">{row.ownerName}</td>
                        <td className="py-3 px-4 font-mono text-gray-600">{row.mobileNumber}</td>
                        <td className="py-3 px-4 text-gray-500">{row.email}</td>
                        <td className="py-3 px-4 font-semibold">{row.city}</td>
                        <td className="py-3 px-4 text-gray-500">
                          {row.registrationDate ? new Date(row.registrationDate).toLocaleDateString('en-IN') : 'N/A'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              row.status === 'APPROVED'
                                ? 'bg-green-100 text-green-800'
                                : row.status === 'PENDING_VERIFICATION' || row.status === 'UNDER_REVIEW'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-gray-800">{row.totalOrders}</td>
                        <td className="py-3 px-4 text-right font-black text-gray-900">₹{row.totalSalesRupees}</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => setSelectedVendorDetail(row)}
                            className="p-1 hover:bg-gray-200 rounded text-maroon transition"
                            title="View Vendor Performance Profile"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="12" className="py-10 text-center text-gray-400">
                        No vendor registrations match your search or filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {registrationData?.table?.pagination && (
              <div className="p-4 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
                <span>
                  Showing {registrationData.table.records.length} of {registrationData.table.pagination.total} records
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setRegPage((p) => Math.max(1, p - 1))}
                    disabled={regPage <= 1}
                    className="p-1.5 border rounded-lg hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-3 font-semibold">
                    Page {regPage} of {registrationData.table.pagination.pages || 1}
                  </span>
                  <button
                    onClick={() => setRegPage((p) => Math.min(registrationData.table.pagination.pages || 1, p + 1))}
                    disabled={regPage >= (registrationData.table.pagination.pages || 1)}
                    className="p-1.5 border rounded-lg hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: VENDOR SALES ANALYTICS                           */}
      {/* ======================================================== */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          {/* Sales KPI Cards */}
          {(() => {
            const k = salesData?.kpis || {};
            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Total Sales</p>
                  <p className="text-xl font-black text-gray-900 mt-1">{formatPaise(k.totalVendorSalesPaise)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Completed Orders</p>
                  <p className="text-xl font-black text-green-700 mt-1">{k.totalCompletedOrders || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Average Order Value</p>
                  <p className="text-xl font-black text-maroon mt-1">{formatPaise(k.averageOrderValuePaise)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Top Vendor</p>
                  <p className="text-sm font-bold text-emerald-800 mt-1 truncate" title={k.highestPerformingVendor?.name}>
                    {k.highestPerformingVendor?.name || 'N/A'}
                  </p>
                  <p className="text-[10px] text-gray-500">{formatPaise(k.highestPerformingVendor?.salesPaise)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Lowest Vendor</p>
                  <p className="text-sm font-bold text-gray-600 mt-1 truncate" title={k.lowestPerformingVendor?.name}>
                    {k.lowestPerformingVendor?.name || 'N/A'}
                  </p>
                  <p className="text-[10px] text-gray-500">{formatPaise(k.lowestPerformingVendor?.salesPaise)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Platform Commission</p>
                  <p className="text-xl font-black text-green-700 mt-1">{formatPaise(k.totalVendorCommissionPaise)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Vendor Payables</p>
                  <p className="text-xl font-black text-maroon mt-1">{formatPaise(k.totalVendorPayablesPaise)}</p>
                </div>
              </div>
            );
          })()}

          {/* Sales Graphs (Trend & Top Vendors Comparison) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sales Trend Chart */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-gray-900 text-base mb-1">Sales & Revenue Trend</h3>
              <p className="text-xs text-gray-500 mb-4">Total gross sales over time ({dateFilter})</p>
              {salesData?.charts?.salesTrend?.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesData.charts.salesTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => [`₹${val}`, 'Sales']} />
                      <Area type="monotone" dataKey="sales" stroke="#C94C5A" fill="#C94C5A" fillOpacity={0.2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400 text-xs">No sales data in period</div>
              )}
            </div>

            {/* Top Vendors Comparison Bar Chart */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-gray-900 text-base mb-1">Top Vendors by Sales Volume</h3>
              <p className="text-xs text-gray-500 mb-4">Leading partner restaurants contributing to marketplace order volume</p>
              {salesData?.charts?.topVendors?.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesData.charts.topVendors} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={95} />
                      <Tooltip formatter={(val, name) => [name === 'sales' ? `₹${val}` : val, name === 'sales' ? 'Sales' : 'Orders']} />
                      <Bar dataKey="sales" fill="#10B981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400 text-xs">No vendor rankings available</div>
              )}
            </div>
          </div>

          {/* Vendor Sales Excel Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-50/50">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Complete Order Sales Ledger (Excel-Style)</h3>
                <p className="text-xs text-gray-500">
                  Comprehensive order records with food subtotal, delivery charges, discounts, taxes, and vendor payables
                </p>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Search order ID, customer, locality, city..."
                  value={salesSearch}
                  onChange={(e) => {
                    setSalesSearch(e.target.value);
                    setSalesPage(1);
                  }}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-xl bg-white w-48 focus:outline-none"
                />

                <select
                  value={salesOrderStatus}
                  onChange={(e) => {
                    setSalesOrderStatus(e.target.value);
                    setSalesPage(1);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold border border-gray-300 rounded-xl bg-white focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="PAYMENT_CONFIRMED">Payment Confirmed</option>
                  <option value="PREPARING">Preparing</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>

                <button
                  onClick={() => {
                    const records = salesData?.table?.records || [];
                    exportTableToExcel(records, `vendor_sales_ledger_${dateFilter}.xlsx`, 'Sales');
                  }}
                  className="px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1"
                >
                  <FileSpreadsheet size={13} />
                  <span>Export Excel</span>
                </button>
                <button
                  onClick={() => {
                    const records = salesData?.table?.records || [];
                    exportTableToCSV(records, `vendor_sales_ledger_${dateFilter}.csv`);
                  }}
                  className="px-3 py-1.5 border border-gray-300 hover:bg-gray-100 font-semibold text-xs rounded-xl transition flex items-center space-x-1 text-gray-700"
                >
                  <Download size={13} />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-100/80 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[11px] sticky top-0">
                    <th className="py-3 px-3">Sr.</th>
                    <th className="py-3 px-3">Order ID</th>
                    <th className="py-3 px-3">Restaurant</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">City / PIN</th>
                    <th className="py-3 px-3 text-right">Subtotal</th>
                    <th className="py-3 px-3 text-right">Discount</th>
                    <th className="py-3 px-3 text-right">Delivery</th>
                    <th className="py-3 px-3 text-right">Platform</th>
                    <th className="py-3 px-3 text-right">Tax</th>
                    <th className="py-3 px-3 text-right font-black">Grand Total</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right font-black text-maroon">Vendor Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {salesData?.table?.records?.length > 0 ? (
                    salesData.table.records.map((row) => (
                      <tr key={row.orderId} className="hover:bg-amber-50/40 transition">
                        <td className="py-3 px-3 text-gray-400 font-mono">{row.srNo}</td>
                        <td className="py-3 px-3 font-mono font-bold text-gray-900">{row.orderId}</td>
                        <td className="py-3 px-3 font-semibold text-maroon truncate max-w-[140px]">{row.restaurantName}</td>
                        <td className="py-3 px-3">{row.customerName}</td>
                        <td className="py-3 px-3 text-gray-500 whitespace-nowrap">
                          {row.orderDate ? new Date(row.orderDate).toLocaleDateString('en-IN') : ''}
                        </td>
                        <td className="py-3 px-3 font-semibold text-gray-600">{row.city || row.locality || row.area || 'Local'}</td>
                        <td className="py-3 px-3 text-right">₹{row.foodSubtotal}</td>
                        <td className="py-3 px-3 text-right text-green-700">-₹{row.discount}</td>
                        <td className="py-3 px-3 text-right">₹{row.deliveryCharge}</td>
                        <td className="py-3 px-3 text-right">₹{row.platformFee}</td>
                        <td className="py-3 px-3 text-right">₹{row.tax}</td>
                        <td className="py-3 px-3 text-right font-bold text-gray-900">₹{row.grandTotal}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              row.orderStatus === 'DELIVERED'
                                ? 'bg-green-100 text-green-800'
                                : row.orderStatus === 'CANCELLED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {row.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-black text-maroon">₹{row.vendorPayable}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="14" className="py-10 text-center text-gray-400">
                        No orders found matching the filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {salesData?.table?.pagination && (
              <div className="p-4 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
                <span>
                  Showing {salesData.table.records.length} of {salesData.table.pagination.total} records
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setSalesPage((p) => Math.max(1, p - 1))}
                    disabled={salesPage <= 1}
                    className="p-1.5 border rounded-lg hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-3 font-semibold">
                    Page {salesPage} of {salesData.table.pagination.pages || 1}
                  </span>
                  <button
                    onClick={() => setSalesPage((p) => Math.min(salesData.table.pagination.pages || 1, p + 1))}
                    disabled={salesPage >= (salesData.table.pagination.pages || 1)}
                    className="p-1.5 border rounded-lg hover:bg-gray-100 disabled:opacity-40"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: COMBINED VENDOR PERFORMANCE & GROWTH             */}
      {/* ======================================================== */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          {/* Performance KPIs */}
          {(() => {
            const k = performanceData?.kpis || {};
            const act = performanceData?.activationTrends || {};
            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">New Registrations</p>
                  <p className="text-2xl font-black text-gray-900 mt-1">{k.newRegistrations || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Approved Registrations</p>
                  <p className="text-2xl font-black text-green-700 mt-1">{k.approvedRegistrations || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Vendors with Sales</p>
                  <p className="text-2xl font-black text-maroon mt-1">{k.vendorsGeneratingSales || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Zero Sales Vendors</p>
                  <p className="text-2xl font-black text-amber-600 mt-1">{k.vendorsWithZeroSales || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">Sales by New Vendors</p>
                  <p className="text-xl font-black text-emerald-800 mt-1">{formatPaise(k.totalSalesByNewVendorsPaise)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                  <p className="text-[11px] font-bold text-gray-400 uppercase">New Vendor Share</p>
                  <p className="text-2xl font-black text-[#8F2638] mt-1">{act.newVendorSalesSharePercent || 0}%</p>
                </div>
              </div>
            );
          })()}

          {/* Revenue Contribution & Performance Matrix */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Vendor Performance & Revenue Contribution</h3>
                <p className="text-xs text-gray-500">Ranking of kitchens by completed sales volume and percentage contribution</p>
              </div>
              <button
                onClick={() => {
                  const records = performanceData?.performanceList || [];
                  exportTableToExcel(records, `vendor_performance_${dateFilter}.xlsx`, 'Performance');
                }}
                className="px-3.5 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1"
              >
                <FileSpreadsheet size={13} />
                <span>Export Performance Matrix</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-100/80 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Restaurant Name</th>
                    <th className="py-3 px-4">Owner Name</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Registration Date</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-right">Total Revenue (₹)</th>
                    <th className="py-3 px-4">Revenue Contribution</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {performanceData?.performanceList?.length > 0 ? (
                    performanceData.performanceList.map((p, idx) => (
                      <tr key={p.vendorId} className="hover:bg-amber-50/40 transition">
                        <td className="py-3 px-4 font-bold text-gray-500">#{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-maroon">{p.restaurantName}</td>
                        <td className="py-3 px-4">{p.ownerName}</td>
                        <td className="py-3 px-4 font-semibold">{p.city}</td>
                        <td className="py-3 px-4 text-gray-500">
                          {p.registrationDate ? new Date(p.registrationDate).toLocaleDateString('en-IN') : 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-center font-bold">{p.orders}</td>
                        <td className="py-3 px-4 text-right font-black text-gray-900">₹{p.salesRupees}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-24 bg-gray-200 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-maroon h-2 rounded-full"
                                style={{ width: `${Math.min(100, Math.max(0, p.revenueContributionPercent))}%` }}
                              />
                            </div>
                            <span className="font-bold text-[11px] text-gray-700">{p.revenueContributionPercent}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => setSelectedVendorDetail(p)}
                            className="p-1 hover:bg-gray-200 rounded text-maroon transition"
                            title="View Drilldown"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" className="py-10 text-center text-gray-400">
                        No performance records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: DAILY / WEEKLY / MONTHLY / YEARLY REPORTS        */}
      {/* ======================================================== */}
      {activeTab === 'period' && (
        <div className="space-y-6">
          {/* Period Selector Ribbon */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-gray-900 text-base">Period-Aggregated Executive Reports</h3>
              <p className="text-xs text-gray-500">Historical financial reconciliation and settlement summaries</p>
            </div>

            <div className="flex items-center space-x-2">
              <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-bold">
                {[
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                  { id: 'yearly', label: 'Yearly' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedPeriodType(t.id)}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      selectedPeriodType === t.id
                        ? 'bg-maroon text-white shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  const records = periodReportData?.records || [];
                  exportTableToExcel(records, `${selectedPeriodType}_report.xlsx`, selectedPeriodType);
                }}
                className="px-3.5 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1"
              >
                <FileSpreadsheet size={13} />
                <span>Export {selectedPeriodType.toUpperCase()} Excel</span>
              </button>
            </div>
          </div>

          {/* Period Records Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-100/80 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4 text-center">Total Orders</th>
                    <th className="py-3 px-4 text-center">Delivered</th>
                    <th className="py-3 px-4 text-center">Cancelled</th>
                    <th className="py-3 px-4 text-right">Gross Sales (₹)</th>
                    <th className="py-3 px-4 text-right text-green-700">Platform Commission (₹)</th>
                    <th className="py-3 px-4 text-right text-maroon">Vendor Payables (₹)</th>
                    <th className="py-3 px-4 text-right text-emerald-700">Delivery Payables (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {periodReportData?.records?.length > 0 ? (
                    periodReportData.records.map((r) => (
                      <tr key={r.period} className="hover:bg-amber-50/40 transition">
                        <td className="py-3 px-4 font-bold text-gray-900">{r.period}</td>
                        <td className="py-3 px-4 text-center font-bold text-gray-800">{r.totalOrders}</td>
                        <td className="py-3 px-4 text-center text-green-700 font-semibold">{r.completedOrders}</td>
                        <td className="py-3 px-4 text-center text-red-600 font-semibold">{r.cancelledOrders}</td>
                        <td className="py-3 px-4 text-right font-black text-gray-900">₹{r.grossSalesRupees}</td>
                        <td className="py-3 px-4 text-right font-black text-green-700">₹{r.platformCommissionRupees}</td>
                        <td className="py-3 px-4 text-right font-black text-maroon">₹{r.vendorPayablesRupees}</td>
                        <td className="py-3 px-4 text-right font-black text-emerald-700">₹{r.deliveryPayablesRupees}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="py-10 text-center text-gray-400">
                        No records available for the selected period breakdown.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 6: EXCEL EXPORT CENTER                              */}
      {/* ======================================================== */}
      {activeTab === 'export' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-maroon/90 to-maroon text-white p-6 rounded-2xl shadow-md">
            <h2 className="text-xl font-bold font-display">Master Excel & CSV Export Workstation</h2>
            <p className="text-xs text-cream/90 mt-1 max-w-2xl">
              Download complete, audit-ready Excel (.xlsx) workbooks containing multiple sheets for Executive Summaries,
              Vendor Registrations, Sales Breakdown, Performance Matrices, and Historical Periods.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={handleDownloadMasterExcel}
                disabled={isExportingMaster}
                className="px-5 py-2.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center space-x-2"
              >
                <FileSpreadsheet size={16} className={isExportingMaster ? 'animate-spin' : ''} />
                <span>{isExportingMaster ? 'Generating Master Workbook...' : 'Download Master Workbook (.xlsx)'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Vendor Registrations Directory',
                desc: 'Export verified kitchen details, owner information, FSSAI licenses, and city locations.',
                fn: async () => {
                  const q = buildQueryParams({ limit: 1000 });
                  const res = await api.get(`/admin/analytics/vendor-registrations?${q}`);
                  if (res.success && res.data) {
                    exportTableToExcel(res.data.table.records, `vendor_registrations_${dateFilter}.xlsx`, 'Registrations');
                  }
                }
              },
              {
                title: 'Complete Order Sales Ledger',
                desc: 'Detailed line-item financial ledger with prices, food subtotal, commissions, and taxes.',
                fn: async () => {
                  const q = buildQueryParams({ limit: 1000 });
                  const res = await api.get(`/admin/analytics/vendor-sales?${q}`);
                  if (res.success && res.data) {
                    exportTableToExcel(res.data.table.records, `order_sales_ledger_${dateFilter}.xlsx`, 'Sales');
                  }
                }
              },
              {
                title: 'Vendor Performance Rankings',
                desc: 'Sales contribution percentages, newly registered vendor revenues, and conversion rates.',
                fn: async () => {
                  const q = buildQueryParams();
                  const res = await api.get(`/admin/analytics/vendor-performance?${q}`);
                  if (res.success && res.data) {
                    exportTableToExcel(res.data.performanceList, `vendor_performance_${dateFilter}.xlsx`, 'Performance');
                  }
                }
              },
              {
                title: 'Daily Historical Breakdown',
                desc: 'Daily aggregations of order counts, gross revenue, commissions, and payable ledgers.',
                fn: async () => {
                  const res = await api.get('/admin/analytics/period-reports?period=daily&limit=60');
                  if (res.success && res.data) {
                    exportTableToExcel(res.data.records, 'daily_reports.xlsx', 'Daily');
                  }
                }
              },
              {
                title: 'Monthly Financial Summary',
                desc: 'Month-on-month revenue trajectories and vendor payout reconciliation sheets.',
                fn: async () => {
                  const res = await api.get('/admin/analytics/period-reports?period=monthly&limit=24');
                  if (res.success && res.data) {
                    exportTableToExcel(res.data.records, 'monthly_reports.xlsx', 'Monthly');
                  }
                }
              },
              {
                title: 'Yearly Executive Audit',
                desc: 'Annual business totals, year-over-year expansion metrics, and platform commission logs.',
                fn: async () => {
                  const res = await api.get('/admin/analytics/period-reports?period=yearly&limit=5');
                  if (res.success && res.data) {
                    exportTableToExcel(res.data.records, 'yearly_reports.xlsx', 'Yearly');
                  }
                }
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm mb-1">{item.title}</h4>
                  <p className="text-xs text-gray-500">{item.desc}</p>
                </div>
                <button
                  onClick={item.fn}
                  className="mt-4 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-lg transition flex items-center justify-center space-x-1"
                >
                  <Download size={13} />
                  <span>Download Excel (.xlsx)</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drilldown Vendor Modal */}
      {selectedVendorDetail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-maroon">{selectedVendorDetail.restaurantName}</h3>
                <p className="text-xs text-gray-500">Vendor ID: {selectedVendorDetail.vendorCode || selectedVendorDetail.vendorId}</p>
              </div>
              <button
                onClick={() => setSelectedVendorDetail(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-gray-50 p-2.5 rounded-lg">
                <span className="text-gray-400 text-[10px] font-bold uppercase">Owner Name</span>
                <p className="font-semibold text-gray-800 mt-0.5">{selectedVendorDetail.ownerName}</p>
              </div>
              <div className="bg-gray-50 p-2.5 rounded-lg">
                <span className="text-gray-400 text-[10px] font-bold uppercase">City & State</span>
                <p className="font-semibold text-gray-800 mt-0.5">{selectedVendorDetail.city}</p>
              </div>
              <div className="bg-gray-50 p-2.5 rounded-lg">
                <span className="text-gray-400 text-[10px] font-bold uppercase">Total Orders</span>
                <p className="font-black text-gray-900 mt-0.5">{selectedVendorDetail.totalOrders || selectedVendorDetail.orders || 0}</p>
              </div>
              <div className="bg-gray-50 p-2.5 rounded-lg">
                <span className="text-gray-400 text-[10px] font-bold uppercase">Total Revenue</span>
                <p className="font-black text-maroon mt-0.5">₹{selectedVendorDetail.totalSalesRupees || selectedVendorDetail.salesRupees || '0.00'}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <button
                onClick={() => {
                  setSelectedVendorId(selectedVendorDetail.vendorId);
                  setSelectedVendorDetail(null);
                  setActiveTab('sales');
                }}
                className="px-3.5 py-1.5 bg-maroon text-white font-bold text-xs rounded-xl hover:bg-maroon-dark transition"
              >
                Filter All Dashboard Views to this Vendor
              </button>
              <button
                onClick={() => setSelectedVendorDetail(null)}
                className="px-3 py-1.5 text-xs text-gray-500 font-semibold hover:text-gray-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
