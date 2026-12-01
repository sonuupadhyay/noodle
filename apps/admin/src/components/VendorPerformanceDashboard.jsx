import React, { useState, useEffect, useCallback } from 'react';
import * as XLSX from 'xlsx';
import api from '../services/api';
import { getSocket } from '../services/socket';
import ThreeDChart from './ThreeDChart';
import { exportTableToExcel, exportTableToCSV } from '../utils/excelExport';
import { exportReportToPDF } from '../utils/pdfExport';
import {
  TrendingUp,
  TrendingDown,
  Store,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Percent,
  Award,
  AlertTriangle,
  Star,
  RefreshCw,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
  Filter,
  Calendar,
  MapPin,
  Train,
  Users,
  Eye,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  BarChart3,
  Layers,
  ChefHat,
  CreditCard,
  ShieldCheck,
  Activity,
  ChevronLeft,
  ChevronRight,
  Maximize2
} from 'lucide-react';

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7days', label: 'Last 7 Days' },
  { id: 'last30days', label: 'Last 30 Days' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'lastWeek', label: 'Last Week' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'lastMonth', label: 'Last Month' },
  { id: 'thisQuarter', label: 'This Quarter' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'custom', label: 'Custom Date Range' }
];

const formatRupees = (valOrPaise, isPaise = false) => {
  const num = Number(valOrPaise) || 0;
  const rupees = isPaise ? num / 100 : num;
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

function MiniSparkline({ data = [], positive = true }) {
  if (!Array.isArray(data) || data.length < 2) {
    return (
      <div className="h-5 flex items-center">
        <div className="w-12 h-0.5 bg-slate-200 rounded-full" />
      </div>
    );
  }
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const width = 56;
  const height = 20;
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / span) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible shrink-0">
      <polyline
        fill="none"
        stroke={positive ? '#059669' : '#dc2626'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export default function VendorPerformanceDashboard({
  onInspectVendorKyc,
  onOpenVendorOrders,
  onSwitchToDirectory
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [liveUpdateBanner, setLiveUpdateBanner] = useState(null);

  // Filters & Table State
  const [range, setRange] = useState('last30days');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [vendorFilter, setVendorFilter] = useState('ALL');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [stationFilter, setStationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [performanceFilter, setPerformanceFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('grossFoodSalesPaise');
  const [sortOrder, setSortOrder] = useState('desc');
  const [rankingCriteria, setRankingCriteria] = useState('revenue');
  const [page, setPage] = useState(1);
  const limit = 15;

  // UI Sub-navigation for 3D Charts & Time Breakdown
  const [chartGroup, setChartGroup] = useState('ALL'); // 'ALL' | 'TRENDS' | 'VENDORS' | 'BREAKDOWN'
  const [timePeriodTab, setTimePeriodTab] = useState('hourly'); // hourly | daily | dayOfWeek | weekly | monthly | quarterly | yearly

  // Individual Vendor Performance Profile Modal
  const [profileVendorId, setProfileVendorId] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchBI = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const q = new URLSearchParams();
      q.append('range', range);
      if (range === 'custom') {
        if (customStart) q.append('startDate', customStart);
        if (customEnd) q.append('endDate', customEnd);
      }
      if (vendorFilter !== 'ALL') q.append('vendorId', vendorFilter);
      if (cityFilter !== 'ALL') q.append('city', cityFilter);
      if (stationFilter !== 'ALL') q.append('station', stationFilter);
      if (statusFilter !== 'ALL') q.append('status', statusFilter);
      if (performanceFilter !== 'ALL') q.append('performance', performanceFilter);
      if (search.trim()) q.append('search', search.trim());
      q.append('sortBy', sortBy);
      q.append('sortOrder', sortOrder);
      q.append('rankingCriteria', rankingCriteria);
      q.append('page', String(page));
      q.append('limit', String(limit));

      const res = await api.get(`/admin/analytics/vendor-performance-bi?${q.toString()}`);
      if (res.success && res.data) {
        setData(res.data);
        setLastUpdated(new Date());
        setError(null);
      }
    } catch (err) {
      console.error('Failed to load Vendor Performance BI:', err);
      setError(err.message || 'Unable to load vendor performance analytics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    range,
    customStart,
    customEnd,
    vendorFilter,
    cityFilter,
    stationFilter,
    statusFilter,
    performanceFilter,
    search,
    sortBy,
    sortOrder,
    rankingCriteria,
    page
  ]);

  useEffect(() => {
    fetchBI(false);
  }, [fetchBI]);

  const fetchVendorProfile = useCallback(async (vId) => {
    if (!vId) return;
    setProfileLoading(true);
    try {
      const q = new URLSearchParams();
      q.append('range', range);
      if (range === 'custom') {
        if (customStart) q.append('startDate', customStart);
        if (customEnd) q.append('endDate', customEnd);
      }
      const res = await api.get(`/admin/analytics/vendor-performance/${vId}?${q.toString()}`);
      if (res.success && res.data) {
        setProfileData(res.data);
      }
    } catch (err) {
      console.error('Error loading vendor performance profile:', err);
    } finally {
      setProfileLoading(false);
    }
  }, [range, customStart, customEnd]);

  const openVendorProfile = (vId) => {
    if (!vId) return;
    setProfileVendorId(vId);
    fetchVendorProfile(vId);
  };

  useEffect(() => {
    if (profileVendorId) {
      fetchVendorProfile(profileVendorId);
    }
  }, [profileVendorId, fetchVendorProfile]);

  // Real-time Socket.IO integration (Section 11)
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    setIsLiveConnected(socket.connected);
    const onConnect = () => setIsLiveConnected(true);
    const onDisconnect = () => setIsLiveConnected(false);

    const handleRealtimeEvent = (eventLabel) => {
      setLiveUpdateBanner(eventLabel);
      setTimeout(() => setLiveUpdateBanner(null), 4000);
      fetchBI(true);
      if (profileVendorId) fetchVendorProfile(profileVendorId);
    };

    const eventMappings = [
      ['order_created', 'New passenger order received'],
      ['order_updated', 'Order status updated'],
      ['order_status_updated', 'Kitchen / delivery milestone updated'],
      ['order_delivered', 'Order delivered & payable credited'],
      ['order_cancelled', 'Order cancelled / adjusted'],
      ['refund_processed', 'Refund processed'],
      ['commission_updated', 'Commission rule updated'],
      ['settlement_updated', 'Vendor settlement recorded'],
      ['VENDOR_SETTLEMENT_COMPLETED', 'Vendor payout completed'],
      ['review_created', 'New customer review submitted'],
      ['review_updated', 'Customer review updated'],
      ['vendor_rating_updated', 'Vendor rating recalculated'],
      ['vendor_status_updated', 'Vendor status updated']
    ];

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    eventMappings.forEach(([evt, msg]) => {
      socket.on(evt, () => handleRealtimeEvent(msg));
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      eventMappings.forEach(([evt]) => socket.off(evt));
    };
  }, [fetchBI, profileVendorId, fetchVendorProfile]);

  // Export Table Columns
  const vendorExportColumns = [
    { key: 'vendorCode', label: 'Vendor ID' },
    { key: 'kitchenName', label: 'Kitchen Name' },
    { key: 'ownerName', label: 'Owner Name' },
    { key: 'city', label: 'City' },
    { key: 'totalOrders', label: 'Total Orders' },
    { key: 'completedOrders', label: 'Completed Orders' },
    { key: 'cancelledOrders', label: 'Cancelled Orders' },
    { key: 'grossFoodSales', label: 'Gross Food Sales (INR)' },
    { key: 'discounts', label: 'Discounts (INR)' },
    { key: 'platformCommission', label: 'Platform Commission (INR)' },
    { key: 'vendorNetEarnings', label: 'Vendor Net Earnings (INR)' },
    { key: 'pendingSettlement', label: 'Pending Settlement (INR)' },
    { key: 'settledAmount', label: 'Settled Amount (INR)' },
    { key: 'averageRating', label: 'Average Rating' },
    { key: 'growthPct', label: 'Performance Growth (%)' }
  ];

  // Comprehensive Multi-Sheet Excel Export (Section 12)
  const handleExportMasterExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    const allRows = data.vendorsTable?.allFilteredRecords || [];

    // 1. Vendor Performance
    const perfSheet = XLSX.utils.json_to_sheet(
      allRows.map((r) => ({
        'Vendor ID': r.vendorCode,
        'Kitchen Name': r.kitchenName,
        'Owner Name': r.ownerName,
        City: r.city,
        Status: r.status,
        'Active Comm Rate %': r.activeCommissionRatePercent,
        'Total Orders': r.totalOrders,
        'Completed Orders': r.completedOrders,
        'Cancelled Orders': r.cancelledOrders,
        'Gross Food Sales (INR)': r.grossFoodSales,
        'Discounts (INR)': r.discounts,
        'Platform Commission (INR)': r.platformCommission,
        'Vendor Net Earnings (INR)': r.vendorNetEarnings,
        'Pending Settlement (INR)': r.pendingSettlement,
        'Settled Amount (INR)': r.settledAmount,
        'Average Rating': r.averageRating,
        'Growth %': r.growthPct
      }))
    );
    XLSX.utils.book_append_sheet(wb, perfSheet, 'Vendor Performance');

    // 2. Daily Vendor Sales
    const dailySheet = XLSX.utils.json_to_sheet(data.timeBreakdown?.daily || []);
    XLSX.utils.book_append_sheet(wb, dailySheet, 'Daily Sales');

    // 3. Weekly Revenue
    const weeklySheet = XLSX.utils.json_to_sheet(data.charts?.weeklyRevenue?.data || []);
    XLSX.utils.book_append_sheet(wb, weeklySheet, 'Weekly Sales');

    // 4. Monthly & Yearly Revenue
    const monthlySheet = XLSX.utils.json_to_sheet(data.charts?.monthlyRevenue?.data || []);
    XLSX.utils.book_append_sheet(wb, monthlySheet, 'Monthly Sales');

    // 5. Station-Wise Sales
    const stationSheet = XLSX.utils.json_to_sheet(data.charts?.stationSales?.data || []);
    XLSX.utils.book_append_sheet(wb, stationSheet, 'Station Wise Sales');

    // 6. Food Category Performance
    const catSheet = XLSX.utils.json_to_sheet(data.charts?.categoryPerformance?.data || []);
    XLSX.utils.book_append_sheet(wb, catSheet, 'Category Performance');

    const dateTag = new Date().toISOString().slice(0, 10);
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Vendor_Performance_BI_${range}_${dateTag}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const rows = data?.vendorsTable?.allFilteredRecords || [];
    exportTableToCSV(rows, `Vendor_Performance_${range}.csv`, vendorExportColumns);
  };

  const handleExportPDF = () => {
    const rows = data?.vendorsTable?.allFilteredRecords || [];
    const canvas = document.querySelector('.vendor-perf-3d-section canvas');
    const kpiSummary = data?.kpis
      ? [
          { label: 'Gross Food Sales', value: formatRupees(data.kpis.grossFoodSales?.value) },
          { label: 'Platform Commission', value: formatRupees(data.kpis.platformCommission?.value) },
          { label: 'Vendor Net Earnings', value: formatRupees(data.kpis.totalVendorEarnings?.value) },
          { label: 'Total Orders', value: String(data.kpis.totalOrders?.value || 0) }
        ]
      : [];

    exportReportToPDF({
      title: 'Vendor Sales Performance & Analytics Report',
      subtitle: `Jain Rail Bhojan • Period: ${DATE_PRESETS.find((d) => d.id === range)?.label || range}`,
      filename: `Vendor_Performance_BI_${range}.pdf`,
      filters: {
        dateRange: DATE_PRESETS.find((d) => d.id === range)?.label || range,
        station: stationFilter,
        city: cityFilter,
        status: statusFilter
      },
      kpis: kpiSummary,
      columns: vendorExportColumns.slice(0, 11),
      records: rows,
      chartCanvas: canvas
    });
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const kpisList = data?.kpis ? Object.entries(data.kpis) : [];
  const charts = data?.charts || {};
  const records = data?.vendorsTable?.records || [];
  const pagination = data?.vendorsTable?.pagination || { total: 0, page: 1, limit: 15, pages: 1 };

  const timeTabData = data?.timeBreakdown?.[timePeriodTab] || [];

  return (
    <div className="space-y-4">
      {/* ------------------------------------------------------------------ */}
      {/* 1. DASHBOARD HEADER (Section 2)                                    */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0C4A6E] to-[#0284C7] text-white flex items-center justify-center shrink-0 shadow-sm">
            <BarChart3 size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-sans text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Vendor Sales Performance & Analytics
              </h1>
              <span
                className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  isLiveConnected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span>{isLiveConnected ? 'REAL-TIME SOCKET SYNC' : 'LIVE ANALYTICS'}</span>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Updated: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Monitor real-time kitchen sales, revenue growth, order trends, vendor earnings and business performance across all railway stations.
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          {onSwitchToDirectory && (
            <button
              type="button"
              onClick={onSwitchToDirectory}
              className="px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>Kitchen Approvals & KYC</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fetchBI(false)}
            disabled={refreshing}
            className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-sky-600' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportMasterExcel}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 cursor-pointer"
          >
            <FileText size={14} className="text-red-600" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 cursor-pointer"
          >
            <Printer size={14} />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Live Socket Notification Banner */}
      {liveUpdateBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-between animate-fadeIn">
          <span className="flex items-center space-x-2">
            <Sparkles size={14} className="text-emerald-600" />
            <span>Live Update Received: {liveUpdateBanner} — KPIs & 3D charts synchronized automatically.</span>
          </span>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 2. ADVANCED DATE & SCOPE FILTERS (Section 4)                       */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 inline-flex items-center">
            <Calendar size={13} className="mr-1 text-sky-600" /> Period:
          </span>
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setRange(preset.id);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                range === preset.id
                  ? 'bg-[#0284C7] text-white font-bold shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="font-bold text-slate-700">Custom Range:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search vendor, owner, ID..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white focus:outline-none focus:border-sky-500 text-xs"
            />
          </div>

          <select
            value={vendorFilter}
            onChange={(e) => {
              setVendorFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium text-xs"
          >
            <option value="ALL">All Registered Vendors</option>
            {(data?.filtersMeta?.vendors || []).map((v) => (
              <option key={v._id} value={v._id}>
                {v.kitchenName} ({v.city})
              </option>
            ))}
          </select>

          <select
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium text-xs"
          >
            <option value="ALL">All Cities</option>
            {(data?.filtersMeta?.cities || []).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={stationFilter}
            onChange={(e) => {
              setStationFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium text-xs"
          >
            <option value="ALL">All Railway Stations</option>
            {(data?.filtersMeta?.stations || []).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <div className="flex items-center space-x-2">
            <select
              value={performanceFilter}
              onChange={(e) => {
                setPerformanceFilter(e.target.value);
                setPage(1);
              }}
              className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium text-xs"
            >
              <option value="ALL">All Performance</option>
              <option value="TOP">Top Revenue</option>
              <option value="GROWING">Growing (&gt;0%)</option>
              <option value="DECLINING">Declining (&lt;0%)</option>
              <option value="ZERO_SALES">Zero Sales</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium text-xs"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {error && !data && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs font-semibold">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white p-16 rounded-2xl border border-slate-200 text-center space-y-3">
          <RefreshCw size={32} className="mx-auto text-sky-600 animate-spin" />
          <p className="text-sm font-bold text-slate-800">Compiling Vendor Sales Performance & 3D Models...</p>
        </div>
      ) : (
        <>
          {/* ---------------------------------------------------------------- */}
          {/* 3. ALL 18 REAL-TIME KPI CARDS (Section 3)                        */}
          {/* ---------------------------------------------------------------- */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {kpisList.map(([key, item]) => (
              <div
                key={key}
                className="bg-white p-3.5 rounded-2xl border border-slate-200/80 hover:border-sky-300 shadow-2xs transition flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider line-clamp-2">
                    {item.label}
                  </span>
                </div>

                <div className="my-2 flex items-end justify-between gap-1">
                  <span className="text-base sm:text-lg font-black text-slate-900 font-mono tracking-tight leading-none">
                    {item.unit || ''}
                    {typeof item.value === 'number' ? item.value.toLocaleString('en-IN') : item.value}
                  </span>
                  <MiniSparkline data={item.trend} positive={item.isPositive} />
                </div>

                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-100">
                  <span
                    className={`inline-flex items-center font-bold ${
                      item.isPositive ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {item.isPositive ? <ArrowUpRight size={11} className="mr-0.5" /> : <ArrowDownRight size={11} className="mr-0.5" />}
                    {item.change}
                  </span>
                  <span className="text-slate-400 truncate max-w-[85px]" title={`Previous: ${item.unit || ''}${item.prevValue}`}>
                    prev: {item.unit || ''}{typeof item.prevValue === 'number' ? item.prevValue.toLocaleString('en-IN') : item.prevValue}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* 4. MANDATORY 10 INTERACTIVE 3D SALES ANALYTICS (Section 5)       */}
          {/* ---------------------------------------------------------------- */}
          <div className="space-y-3 vendor-perf-3d-section">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white px-4 py-3 rounded-2xl border border-slate-200/80">
              <div>
                <h2 className="font-sans text-sm font-extrabold text-slate-900 flex items-center space-x-2">
                  <Sparkles size={15} className="text-sky-600" />
                  <span>Interactive 3D Vendor Sales Visualizations (WebGL)</span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  Rotate 360°, Shift/Right-drag to pan, scroll to zoom, or click any vendor/station mesh to drill down
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'ALL', label: 'All 10 Charts' },
                  { id: 'TRENDS', label: 'Sales Trends (A-D)' },
                  { id: 'VENDORS', label: 'Vendor Share (E,I,J)' },
                  { id: 'BREAKDOWN', label: 'Stations & Mix (F-H)' }
                ].map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setChartGroup(grp.id)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      chartGroup === grp.id ? 'bg-white text-sky-700 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {grp.label}
                  </button>
                ))}
              </div>
            </div>

            {(chartGroup === 'ALL' || chartGroup === 'TRENDS') && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {charts.dailySalesTrend && (
                  <ThreeDChart {...charts.dailySalesTrend} height={330} />
                )}
                {charts.weeklyRevenue && (
                  <ThreeDChart {...charts.weeklyRevenue} height={330} />
                )}
                {charts.monthlyRevenue && (
                  <ThreeDChart {...charts.monthlyRevenue} height={330} />
                )}
                {charts.yearlyGrowth && (
                  <ThreeDChart {...charts.yearlyGrowth} height={330} />
                )}
              </div>
            )}

            {(chartGroup === 'ALL' || chartGroup === 'VENDORS') && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {charts.vendorComparison && (
                  <ThreeDChart
                    {...charts.vendorComparison}
                    height={330}
                    onItemClick={(item) => item?.vendorId && openVendorProfile(item.vendorId)}
                  />
                )}
                {charts.revenueContribution && (
                  <ThreeDChart
                    {...charts.revenueContribution}
                    height={330}
                    onItemClick={(item) => item?.vendorId && openVendorProfile(item.vendorId)}
                  />
                )}
                {charts.vendorGrowthComparison && (
                  <div className="lg:col-span-2">
                    <ThreeDChart
                      {...charts.vendorGrowthComparison}
                      height={320}
                      onItemClick={(item) => item?.vendorId && openVendorProfile(item.vendorId)}
                    />
                  </div>
                )}
              </div>
            )}

            {(chartGroup === 'ALL' || chartGroup === 'BREAKDOWN') && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {charts.stationSales && (
                  <ThreeDChart
                    {...charts.stationSales}
                    height={330}
                    onItemClick={(item) => item?.station && setStationFilter(item.station)}
                  />
                )}
                {charts.categoryPerformance && (
                  <ThreeDChart {...charts.categoryPerformance} height={330} />
                )}
                {charts.orderStatusDistribution && (
                  <ThreeDChart {...charts.orderStatusDistribution} height={320} />
                )}
                {charts.hourlyHeatmap && (
                  <ThreeDChart {...charts.hourlyHeatmap} height={320} />
                )}
              </div>
            )}
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* 5. TOP & LOWEST PERFORMING VENDORS (Section 8)                   */}
          {/* ---------------------------------------------------------------- */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-sans text-sm font-extrabold text-slate-900">
                  Top & Lowest Performing Kitchens
                </h2>
                <p className="text-[11px] text-slate-500">
                  Analytical ranking across selected date range (informational only — no automated suspensions)
                </p>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <span className="font-semibold text-slate-500">Rank By:</span>
                <select
                  value={rankingCriteria}
                  onChange={(e) => setRankingCriteria(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-bold text-slate-700 text-xs"
                >
                  <option value="revenue">Gross Food Revenue</option>
                  <option value="orders">Completed Orders</option>
                  <option value="growth">Revenue Growth %</option>
                  <option value="rating">Customer Ratings</option>
                  <option value="deliverySuccess">Delivery Success Rate</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top Performing */}
              <div className="border border-emerald-200/80 bg-emerald-50/25 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-emerald-800">
                    <Award size={15} className="text-emerald-600" />
                    <span>Top Performing Vendors</span>
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Leaderboard
                  </span>
                </div>
                {(data?.rankings?.topPerforming || []).map((v, idx) => (
                  <div
                    key={v.vendorId}
                    onClick={() => openVendorProfile(v.vendorId)}
                    className="bg-white p-3 rounded-xl border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-2 cursor-pointer transition shadow-2xs"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-black text-[11px] flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-xs truncate">{v.kitchenName}</p>
                        <p className="text-[10px] text-slate-500">
                          {v.city} • {v.completedOrders}/{v.totalOrders} orders • ⭐ {v.averageRating || 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-slate-900 text-xs">
                        {formatRupees(v.grossFoodSales)}
                      </p>
                      <p className={`text-[10px] font-bold ${v.growthPct >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {v.growthPct >= 0 ? '+' : ''}{v.growthPct}% growth
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Lowest Performing */}
              <div className="border border-amber-200/80 bg-amber-50/25 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-amber-900">
                    <AlertTriangle size={15} className="text-amber-600" />
                    <span>Needs Growth & Attention</span>
                  </span>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                    Growth Diagnostic
                  </span>
                </div>
                {(data?.rankings?.lowestPerforming || []).map((v) => (
                  <div
                    key={v.vendorId}
                    onClick={() => openVendorProfile(v.vendorId)}
                    className="bg-white p-3 rounded-xl border border-slate-200/80 hover:border-amber-300 flex items-center justify-between gap-2 cursor-pointer transition shadow-2xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="font-bold text-slate-900 text-xs truncate">{v.kitchenName}</p>
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-bold rounded">
                          {v.diagnosticTag}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {v.city} • {v.totalOrders} orders • Cancel: {v.cancellationRate}% • ⭐ {v.averageRating || 'N/A'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-slate-900 text-xs">
                        {formatRupees(v.grossFoodSales)}
                      </p>
                      <p className="text-[10px] text-slate-500">Click to audit</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* 6. SALES BREAKDOWN BY TIME (Section 9)                           */}
          {/* ---------------------------------------------------------------- */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-sans text-sm font-extrabold text-slate-900">
                  Sales Breakdown by Time Granularity
                </h2>
                <p className="text-[11px] text-slate-500">
                  {data?.timeBreakdown?.peakHour
                    ? `Peak Hour: ${data.timeBreakdown.peakHour.label} (${data.timeBreakdown.peakHour.orders} orders • ${formatRupees(data.timeBreakdown.peakHour.sales)})`
                    : 'Time-series sales aggregation'}
                  {data?.timeBreakdown?.lowDemandHour
                    ? ` • Low Demand: ${data.timeBreakdown.lowDemandHour.label} (${data.timeBreakdown.lowDemandHour.orders} orders)`
                    : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                {[
                  { id: 'hourly', label: 'Hour-wise' },
                  { id: 'dayOfWeek', label: 'Day-of-Week' },
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Week-wise' },
                  { id: 'monthly', label: 'Month-wise' },
                  { id: 'quarterly', label: 'Quarter-wise' },
                  { id: 'yearly', label: 'Year-wise' }
                ].map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setTimePeriodTab(tb.id)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      timePeriodTab === tb.id ? 'bg-white text-sky-700 font-bold shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-60 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 sticky top-0 text-slate-500 text-[11px] font-bold uppercase">
                  <tr>
                    <th className="py-2.5 px-4 border-b">Time Bucket</th>
                    <th className="py-2.5 px-4 border-b text-right">Orders</th>
                    <th className="py-2.5 px-4 border-b text-right">Gross Food Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {timeTabData.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="py-6 text-center text-slate-400">
                        No sales records for this time granularity in selected range.
                      </td>
                    </tr>
                  ) : (
                    timeTabData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-sky-50/30">
                        <td className="py-2 px-4 font-semibold text-slate-800">{row.fullLabel || row.label || row.date}</td>
                        <td className="py-2 px-4 text-right font-mono font-bold text-slate-700">{row.orders}</td>
                        <td className="py-2 px-4 text-right font-mono font-bold text-sky-700">
                          {formatRupees(row.grossFoodSales ?? row.grossSales ?? row.sales ?? 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* 7. INDIVIDUAL VENDOR SALES PERFORMANCE TABLE (Section 6)         */}
          {/* ---------------------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
              <div>
                <h2 className="font-sans text-sm font-extrabold text-slate-900">
                  Individual Vendor Sales Performance Ledger ({pagination.total} Kitchens)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Every registered kitchen (including zero-sales vendors) with active commission rules & settlement balances
                </p>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <span className="text-slate-500 font-semibold">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => handleSort(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700 text-xs"
                >
                  <option value="grossFoodSalesPaise">Revenue</option>
                  <option value="totalOrders">Total Orders</option>
                  <option value="completedOrders">Completed Orders</option>
                  <option value="averageRating">Customer Rating</option>
                  <option value="growthPct">Growth %</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-3 whitespace-nowrap">Vendor ID</th>
                    <th className="py-3 px-3 whitespace-nowrap">Kitchen Name</th>
                    <th className="py-3 px-3 whitespace-nowrap">Owner Name</th>
                    <th className="py-3 px-3 whitespace-nowrap">City</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap cursor-pointer" onClick={() => handleSort('totalOrders')}>Total Orders</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Completed</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Cancelled</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap cursor-pointer" onClick={() => handleSort('grossFoodSalesPaise')}>Gross Sales</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Discounts</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Commission</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Net Earnings</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Pending Sett.</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Settled Amt</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap cursor-pointer" onClick={() => handleSort('averageRating')}>Rating</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Performance</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan="16" className="py-10 text-center text-slate-400">
                        No vendors match your active filter criteria.
                      </td>
                    </tr>
                  ) : (
                    records.map((r) => (
                      <tr key={r.vendorId} className="hover:bg-sky-50/35 transition">
                        <td className="py-3 px-3 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">{r.vendorCode}</td>
                        <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                          <div>{r.kitchenName}</div>
                          <div className="text-[10px] font-normal text-slate-400">
                            Active Rule: {r.activeCommissionRatePercent}%
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{r.ownerName}</td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{r.city}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">{r.totalOrders}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">{r.completedOrders}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-red-600">{r.cancelledOrders}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">{formatRupees(r.grossFoodSales)}</td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-700 whitespace-nowrap">{formatRupees(r.discounts)}</td>
                        <td className="py-3 px-3 text-right font-mono text-amber-700 whitespace-nowrap">{formatRupees(r.platformCommission)}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-sky-700 whitespace-nowrap">{formatRupees(r.vendorNetEarnings)}</td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-amber-700 whitespace-nowrap">{formatRupees(r.pendingSettlement)}</td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-700 whitespace-nowrap">{formatRupees(r.settledAmount)}</td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                            ⭐ {r.averageRating || '0.0'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <span className={`font-mono font-bold text-[11px] ${r.growthPct >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                            {r.growthPct >= 0 ? '+' : ''}{r.growthPct}%
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openVendorProfile(r.vendorId)}
                            className="px-2.5 py-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-lg text-[11px] font-bold transition inline-flex items-center space-x-1 cursor-pointer"
                          >
                            <Eye size={12} />
                            <span>View Details</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> ({pagination.total} vendors)
              </span>
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  className="px-2.5 py-1 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 8. INDIVIDUAL VENDOR PERFORMANCE PROFILE MODAL (Section 7)         */}
      {/* ------------------------------------------------------------------ */}
      {profileVendorId && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex flex-col overflow-hidden animate-fadeIn">
          <header className="bg-gradient-to-r from-[#0C4A6E] via-[#075985] to-[#0284C7] text-white px-6 py-3.5 border-b border-amber-300/30 shadow-xl flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                <ChefHat size={21} className="text-amber-300" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-amber-300 bg-black/25 px-2 py-0.5 rounded">
                    Individual Vendor BI Profile
                  </span>
                  {profileData?.overview && (
                    <span className="text-[10px] font-mono bg-white/15 px-2 py-0.5 rounded">
                      {profileData.overview.vendorCode}
                    </span>
                  )}
                </div>
                <h2 className="font-sans text-lg font-extrabold text-white mt-0.5">
                  {profileData?.overview?.kitchenName || 'Loading Kitchen Profile...'}
                </h2>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {onInspectVendorKyc && (
                <button
                  type="button"
                  onClick={() => {
                    onInspectVendorKyc(profileVendorId);
                    setProfileVendorId(null);
                  }}
                  className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold transition border border-white/20 inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <ShieldCheck size={13} />
                  <span>Inspect KYC</span>
                </button>
              )}
              {onOpenVendorOrders && (
                <button
                  type="button"
                  onClick={() => onOpenVendorOrders(profileVendorId)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <ShoppingBag size={13} />
                  <span>Live Orders</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setProfileVendorId(null);
                  setProfileData(null);
                }}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/20 inline-flex items-center space-x-1 cursor-pointer"
              >
                <X size={15} />
                <span>Close</span>
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-5 sm:p-6 bg-slate-100 space-y-5">
            {profileLoading || !profileData ? (
              <div className="bg-white p-16 rounded-2xl text-center">
                <RefreshCw size={30} className="mx-auto text-sky-600 animate-spin mb-2" />
                <p className="text-xs font-bold text-slate-600">Loading deep kitchen analytics...</p>
              </div>
            ) : (
              <>
                {/* Overview Strip */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Owner</span>
                    <span className="font-bold text-slate-900">{profileData.overview.ownerName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">City</span>
                    <span className="font-bold text-slate-900">{profileData.overview.city}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Status</span>
                    <span className="font-bold text-emerald-700">{profileData.overview.approvalStatus}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Registered</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(profileData.overview.registrationDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Capacity</span>
                    <span className="font-bold text-slate-900">{profileData.overview.kitchenCapacityPerHour} orders/hr</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Active Comm.</span>
                    <span className="font-bold text-sky-700">{profileData.financialAnalytics.commissionRatePercent}% ({profileData.financialAnalytics.commissionSource})</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Operating Stations</span>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {profileData.overview.operatingStations.slice(0, 6).map((s) => (
                        <span key={s} className="px-1.5 py-0.5 bg-sky-50 text-sky-800 rounded text-[10px] font-mono font-bold">{s}</span>
                      ))}
                      {profileData.overview.operatingStations.length > 6 && (
                        <span className="text-[10px] text-slate-500">+{profileData.overview.operatingStations.length - 6}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sales + Order + Financial Breakdown Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                  {/* Sales Analytics */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5">
                    <h3 className="font-sans font-extrabold text-slate-900 border-b pb-2">Sales Analytics</h3>
                    {[
                      ['Today Sales', profileData.salesAnalytics.todaySalesPaise],
                      ['Yesterday Sales', profileData.salesAnalytics.yesterdaySalesPaise],
                      ['Weekly Sales (7d)', profileData.salesAnalytics.weeklySalesPaise],
                      ['Monthly Sales', profileData.salesAnalytics.monthlySalesPaise],
                      ['Yearly Sales', profileData.salesAnalytics.yearlySalesPaise],
                      ['Lifetime Total Sales', profileData.salesAnalytics.lifetimeSalesPaise]
                    ].map(([lbl, paise]) => (
                      <div key={lbl} className="flex justify-between">
                        <span className="text-slate-600">{lbl}</span>
                        <span className="font-mono font-bold text-slate-900">{formatRupees(paise, true)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Order & Customer Analytics */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5">
                    <h3 className="font-sans font-extrabold text-slate-900 border-b pb-2">Order & Customer Analytics</h3>
                    <div className="flex justify-between"><span className="text-slate-600">Total Orders</span><span className="font-mono font-bold">{profileData.orderAnalytics.totalOrders}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Completed / Pending</span><span className="font-mono font-bold text-emerald-700">{profileData.orderAnalytics.completedOrders} / {profileData.orderAnalytics.pendingOrders}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Cancelled / Refunded</span><span className="font-mono font-bold text-red-600">{profileData.orderAnalytics.cancelledOrders} / {profileData.orderAnalytics.refundedOrders}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Average Order Value</span><span className="font-mono font-bold">{formatRupees(profileData.orderAnalytics.averageOrderValuePaise, true)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Customers Served (Repeat)</span><span className="font-mono font-bold">{profileData.customerPerformance.totalCustomersServed} ({profileData.customerPerformance.repeatCustomers})</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Rating / Complaints</span><span className="font-mono font-bold">⭐ {profileData.customerPerformance.averageRating} • {profileData.customerPerformance.complaintsCount} tickets</span></div>
                  </div>

                  {/* Financial Analytics */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5">
                    <h3 className="font-sans font-extrabold text-slate-900 border-b pb-2">Financial Analytics (Authoritative)</h3>
                    <div className="flex justify-between"><span className="text-slate-600">Gross Food Sales</span><span className="font-mono font-bold">{formatRupees(profileData.financialAnalytics.grossFoodSalesPaise, true)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Discounts</span><span className="font-mono font-bold text-emerald-700">-{formatRupees(profileData.financialAnalytics.totalDiscountsPaise, true)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Commission Deducted</span><span className="font-mono font-bold text-amber-700">-{formatRupees(profileData.financialAnalytics.commissionDeductedPaise, true)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Refund Adjustments</span><span className="font-mono font-bold text-red-600">-{formatRupees(profileData.financialAnalytics.refundAdjustmentsPaise, true)}</span></div>
                    <div className="flex justify-between border-t pt-1.5"><span className="font-bold text-slate-900">Vendor Net Earnings</span><span className="font-mono font-extrabold text-sky-700">{formatRupees(profileData.financialAnalytics.vendorNetEarningsPaise, true)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-600">Pending / Completed Sett.</span><span className="font-mono font-bold">{formatRupees(profileData.financialAnalytics.pendingSettlementsPaise, true)} / {formatRupees(profileData.financialAnalytics.completedSettlementsPaise, true)}</span></div>
                  </div>
                </div>

                {/* Vendor-Specific 3D Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {profileData.charts?.dailySales && <ThreeDChart {...profileData.charts.dailySales} height={300} />}
                  {profileData.charts?.categoryBreakdown && <ThreeDChart {...profileData.charts.categoryBreakdown} height={300} />}
                  {profileData.charts?.orderStatus && <ThreeDChart {...profileData.charts.orderStatus} height={290} />}
                  {profileData.charts?.hourlyHeatmap && <ThreeDChart {...profileData.charts.hourlyHeatmap} height={290} />}
                </div>

                {/* Food Performance & Customer Reviews */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h3 className="font-sans font-extrabold text-slate-900">Food Item Performance ({profileData.foodPerformance.totalUnitsSold} units sold)</h3>
                      {profileData.foodPerformance.bestSellingFood && (
                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                          Top: {profileData.foodPerformance.bestSellingFood.name}
                        </span>
                      )}
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {profileData.foodPerformance.items.map((it) => (
                        <div key={it.foodId} className="py-2 flex justify-between items-center">
                          <div>
                            <p className="font-bold text-slate-800">{it.name}</p>
                            <p className="text-[10px] text-slate-400">{it.category} • ⭐ {it.rating || 'N/A'}</p>
                          </div>
                          <div className="text-right font-mono">
                            <p className="font-bold text-slate-900">{formatRupees(it.revenuePaise, true)}</p>
                            <p className="text-[10px] text-slate-500">{it.unitsSold} units</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                    <h3 className="font-sans font-extrabold text-slate-900 border-b pb-2">
                      Recent Passenger Feedback ({profileData.customerPerformance.reviewCount} reviews)
                    </h3>
                    {profileData.customerPerformance.reviews.length === 0 ? (
                      <p className="text-slate-400 py-8 text-center">No customer reviews submitted yet for this kitchen.</p>
                    ) : (
                      <div className="max-h-56 overflow-y-auto space-y-2.5">
                        {profileData.customerPerformance.reviews.map((rev) => (
                          <div key={rev._id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>{rev.customerName} • {rev.foodName}</span>
                              <span className="text-amber-600">⭐ {rev.rating}</span>
                            </div>
                            <p className="text-slate-600 mt-1">{rev.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
