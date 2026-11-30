import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getSocket } from '../services/socket';
import {
  exportTableToExcel,
  exportTableToCSV,
  exportMasterAnalyticsWorkbook
} from '../utils/excelExport';
import { exportReportToPDF } from '../utils/pdfExport';
import ThreeDChart from '../components/ThreeDChart';
import {
  FileText,
  Download,
  Calendar,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Percent,
  CheckCircle2,
  XCircle,
  Train,
  Building,
  Printer,
  FileSpreadsheet,
  Users,
  Bike,
  BarChart3,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Search,
  Filter,
  Eye,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ShieldCheck,
  Clock
} from 'lucide-react';

export default function ReportsView() {
  const location = useLocation();
  const navigate = useNavigate();

  // Primary state
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('last30days');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [stationFilter, setStationFilter] = useState('ALL');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [showKpiCockpit, setShowKpiCockpit] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  // Pagination for active tab table
  const [page, setPage] = useState(1);
  const limit = 15;

  // Sync tab with URL query parameter
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = [
      'overview',
      'vendor-reg',
      'vendor-sales',
      'vendor-perf',
      'periodic',
      'station',
      'train',
      'delivery',
      'customer-growth',
      'excel-export',
      'food-analytics',
      'commission',
      'vendor-settlement',
      'delivery-earnings',
      'cancellation',
      'refund',
      'reviews',
      'financial'
    ];
    if (tab && validTabs.includes(tab)) return tab;
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    const t = getTabFromUrl();
    setActiveTab(t);
    setPage(1);
    setSearchQuery('');
  }, [location.search]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    setPage(1);
    setSearchQuery('');
    if (tabKey === 'overview') {
      navigate('/admin/reports');
    } else {
      navigate(`/admin/reports?tab=${tabKey}`);
    }
  };

  // Fetch Master Comprehensive Report Data from Backend
  const fetchReports = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      q.append('range', range);
      q.append('tab', activeTab);
      if (range === 'custom') {
        if (customStart) q.append('startDate', customStart);
        if (customEnd) q.append('endDate', customEnd);
      }
      if (stationFilter !== 'ALL') q.append('station', stationFilter);
      if (cityFilter !== 'ALL') q.append('city', cityFilter);
      if (statusFilter !== 'ALL') q.append('orderStatus', statusFilter);

      const res = await api.get(`/admin/reports?${q.toString()}`);
      if (res.success && res.data) {
        setReports(res.data);
        setLastRefreshed(new Date());
      }
    } catch (err) {
      console.error('Failed to load enterprise reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [range, customStart, customEnd, activeTab, stationFilter, cityFilter, statusFilter]);

  // Real-time synchronization via Socket.IO
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleRealtimeChange = () => {
      fetchReports();
    };

    const socketEvents = [
      'order_created',
      'order_status_updated',
      'order_cancelled',
      'order_delivered',
      'vendor_status_updated',
      'vendor_settled',
      'review_submitted',
      'refund_processed'
    ];

    socketEvents.forEach(evt => socket.on(evt, handleRealtimeChange));

    // Optional 60s fallback polling if autoRefresh is active
    let interval = null;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchReports();
      }, 60000);
    }

    return () => {
      socketEvents.forEach(evt => socket.off(evt, handleRealtimeChange));
      if (interval) clearInterval(interval);
    };
  }, [range, customStart, customEnd, activeTab, stationFilter, cityFilter, statusFilter, autoRefresh]);

  // Tab definitions
  const tabs = [
    { id: 'overview', label: '50. Business Overview', icon: BarChart3 },
    { id: 'vendor-reg', label: '51. Vendor Registration', icon: Users },
    { id: 'vendor-sales', label: '52. Vendor Sales', icon: ShoppingBag },
    { id: 'vendor-perf', label: '53. Vendor Performance', icon: TrendingUp },
    { id: 'periodic', label: '54. Periodic Reports', icon: Calendar },
    { id: 'station', label: '55. Station Reports', icon: Building },
    { id: 'train', label: '56. Train Reports', icon: Train },
    { id: 'delivery', label: '57. Delivery Fleet & Success', icon: Bike },
    { id: 'customer-growth', label: '58. Customer Growth', icon: Users },
    { id: 'excel-export', label: '59. Excel Export Center', icon: Download },
    { id: 'food-analytics', label: '60. Food & Menu Analytics', icon: Layers },
    { id: 'commission', label: '61. Commission Reports', icon: Percent },
    { id: 'vendor-settlement', label: '62. Vendor Settlement Reports', icon: DollarSign },
    { id: 'delivery-earnings', label: '63. Delivery Earnings', icon: DollarSign },
    { id: 'cancellation', label: '64. Cancellation Reports', icon: XCircle },
    { id: 'refund', label: '65. Refund Reports', icon: ArrowUpRight },
    { id: 'reviews', label: '66. Rating & Review Reports', icon: CheckCircle2 },
    { id: 'financial', label: '67. Monthly Financials', icon: FileText }
  ];

  // Date range options (Section 18)
  const dateRangeOptions = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'last7days', label: 'Last 7 Days' },
    { id: 'last30days', label: 'Last 30 Days' },
    { id: 'thisWeek', label: 'This Week' },
    { id: 'previousWeek', label: 'Previous Week' },
    { id: 'thisMonth', label: 'This Month' },
    { id: 'previousMonth', label: 'Previous Month' },
    { id: 'last90days', label: 'Last 3 Months' },
    { id: 'last6months', label: 'Last 6 Months' },
    { id: 'thisYear', label: 'This Year' },
    { id: 'previousYear', label: 'Previous Year' },
    { id: 'financialYear', label: 'Financial Year (FY)' },
    { id: 'custom', label: 'Custom Date Range...' }
  ];

  const currentTabInfo = reports?.tabData || {
    title: 'Platform Reports & Analytical Intelligence',
    subtitle: 'Comprehensive audit reports across all railway dining operations',
    records: [],
    columns: [],
    charts: []
  };

  // Filter & paginate current tab records
  const filteredRecords = useMemo(() => {
    let list = currentTabInfo.records || [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((r) =>
        Object.values(r).some((v) => String(v).toLowerCase().includes(q))
      );
    }
    return list;
  }, [currentTabInfo.records, searchQuery]);

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredRecords.slice(start, start + limit);
  }, [filteredRecords, page]);

  const totalPages = Math.ceil(filteredRecords.length / limit) || 1;

  // --------------------------------------------------------------------------
  // EXPORT HANDLERS (Section 19: CSV, Excel .xlsx, PDF)
  // --------------------------------------------------------------------------

  // 1. Master Excel Export
  const handleDownloadExcel = async () => {
    setIsExportingExcel(true);
    try {
      if (activeTab === 'excel-export') {
        const res = await api.get(`/admin/analytics/export?range=${range}`);
        if (res.success && res.data) {
          exportMasterAnalyticsWorkbook(res.data, range.toUpperCase());
        }
      } else {
        const exportCols = currentTabInfo.columns || [];
        const filename = `jain_rail_bhojan_${activeTab}_${range}.xlsx`;
        exportTableToExcel(filteredRecords, filename, activeTab.slice(0, 30), exportCols);
      }
    } catch (e) {
      console.error('Failed to export Excel file', e);
      alert('Error generating Excel file. Please try again.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  // 2. CSV Export
  const handleDownloadCSV = () => {
    if (!filteredRecords || filteredRecords.length === 0) {
      alert('No records available to export.');
      return;
    }
    const exportCols = currentTabInfo.columns || [];
    const filename = `jain_rail_bhojan_${activeTab}_${range}.csv`;
    exportTableToCSV(filteredRecords, filename, exportCols);
  };

  // 3. Branded PDF Export with 3D Chart Snapshot
  const handleDownloadPDF = () => {
    setIsExportingPDF(true);
    try {
      const canvasEl = document.querySelector('canvas');
      const selectedKpiSummary = [
        { label: 'Total Orders', value: reports?.kpis?.totalOrders?.value || '0' },
        { label: 'Food Sales', value: `₹${reports?.kpis?.totalFoodSales?.value || '0.00'}` },
        { label: 'Platform Comm.', value: `₹${reports?.kpis?.platformCommission?.value || '0.00'}` },
        { label: 'Active Kitchens', value: reports?.kpis?.activeKitchens?.value || '3' }
      ];

      exportReportToPDF({
        reportTitle: currentTabInfo.title,
        reportSubtitle: currentTabInfo.subtitle,
        dateRangeLabel: dateRangeOptions.find((o) => o.id === range)?.label || range,
        filters: {
          Station: stationFilter,
          City: cityFilter,
          Status: statusFilter
        },
        kpis: selectedKpiSummary,
        columns: currentTabInfo.columns,
        rows: filteredRecords,
        chartCanvasElement: canvasEl,
        filename: `pavitra_jain_meals_${activeTab}_report.pdf`
      });
    } catch (e) {
      console.error('Failed to generate PDF', e);
      alert('Error generating PDF report.');
    } finally {
      setIsExportingPDF(false);
    }
  };

  if (loading && !reports) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <div className="w-10 h-10 border-4 border-maroon border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Loading Enterprise Intelligence Engine...</span>
      </div>
    );
  }

  const { summary, kpis } = reports || {};

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* 1. HEADER BAR: Title, Multi-Filter Toolbar & Export Actions       */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-50 text-brand-700 border border-brand-200">
                ERP BI Suite
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Platform Reports & Analytical Intelligence
              </h1>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Downloadable audit reports: daily sales, station demand, vendor commission, cancellations and verified meal reviews
            </p>
          </div>

          {/* Master Export & Print Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Export Excel (.xlsx) */}
            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={isExportingExcel}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50"
              title="Download formatted Excel workbook"
            >
              <FileSpreadsheet size={15} className={isExportingExcel ? 'animate-spin' : ''} />
              <span>{isExportingExcel ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
            </button>

            {/* Export CSV */}
            <button
              type="button"
              onClick={handleDownloadCSV}
              className="flex items-center space-x-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl shadow-2xs transition active:scale-95 cursor-pointer"
              title="Download standard CSV dataset"
            >
              <Download size={15} />
              <span>Export CSV</span>
            </button>

            {/* Print / Export PDF */}
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isExportingPDF}
              className="flex items-center space-x-1.5 px-3.5 py-2 border border-brand-700 text-brand-700 hover:bg-brand-50 font-bold text-xs rounded-xl shadow-2xs transition active:scale-95 cursor-pointer disabled:opacity-50"
              title="Generate branded PDF audit document with 3D chart snapshot"
            >
              <Printer size={15} className={isExportingPDF ? 'animate-spin' : ''} />
              <span>{isExportingPDF ? 'Rendering PDF...' : 'Print / PDF'}</span>
            </button>
          </div>
        </div>

        {/* Multi-Dimensional Filters Bar (Section 18) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
          {/* Date Range Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Date Period
            </label>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full px-3 py-1.5 font-bold border border-slate-300 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer text-xs"
            >
              {dateRangeOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Station Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Railway Station
            </label>
            <select
              value={stationFilter}
              onChange={(e) => setStationFilter(e.target.value)}
              className="w-full px-3 py-1.5 font-semibold border border-slate-300 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer text-xs"
            >
              <option value="ALL">All Stations (National)</option>
              <option value="JBP">JBP • Jabalpur Jn</option>
              <option value="BPL">BPL • Bhopal Jn</option>
              <option value="ET">ET • Itarsi Jn</option>
              <option value="VGLJ">VGLJ • V Lakshmibai Jhansi</option>
              <option value="GWL">GWL • Gwalior Jn</option>
              <option value="AGC">AGC • Agra Cantt</option>
              <option value="NDLS">NDLS • New Delhi</option>
              <option value="KOTA">KOTA • Kota Jn</option>
              <option value="INDB">INDB • Indore Jn</option>
            </select>
          </div>

          {/* City Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Hub City
            </label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full px-3 py-1.5 font-semibold border border-slate-300 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer text-xs"
            >
              <option value="ALL">All Cities</option>
              <option value="Jabalpur">Jabalpur</option>
              <option value="Bhopal">Bhopal</option>
              <option value="Jhansi">Jhansi</option>
              <option value="Itarsi">Itarsi</option>
              <option value="Indore">Indore</option>
            </select>
          </div>

          {/* Order Status Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Order Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-1.5 font-semibold border border-slate-300 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="DELIVERED">Delivered Only</option>
              <option value="CANCELLED">Cancelled / Rejected</option>
              <option value="IN_TRANSIT">Live Deliveries</option>
              <option value="ORDER_PLACED">Placed / Preparing</option>
            </select>
          </div>

          {/* Real-Time Auto-Refresh & Refresh Button */}
          <div className="flex items-end space-x-2">
            <button
              type="button"
              onClick={fetchReports}
              disabled={loading}
              className="flex-1 py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 text-xs"
              title="Manual Data Sync"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? 'Syncing...' : 'Sync Now'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`p-1.5 rounded-xl border text-xs transition cursor-pointer ${
                autoRefresh ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
              title={autoRefresh ? 'Auto-refresh active (every 60s)' : 'Auto-refresh paused'}
            >
              <Sparkles size={16} />
            </button>
          </div>

          {/* Sync Timestamp indicator */}
          <div className="flex flex-col justify-end text-[10px] text-slate-400 font-medium">
            <span>Last Synced:</span>
            <span className="font-mono text-slate-600 font-bold">
              {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        </div>

        {/* Custom Start & End Date Pickers (Section 18) */}
        {range === 'custom' && (
          <div className="flex items-center space-x-3 pt-2 border-t border-slate-100 animate-in fade-in duration-200">
            <span className="text-xs font-bold text-slate-700">Custom Date Span:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
            />
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 2. EXECUTIVE KPI COCKPIT: Complete 26 Database Metrics (Section 1) */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div
          onClick={() => setShowKpiCockpit(!showKpiCockpit)}
          className="p-4 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/60 transition"
        >
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
              26
            </div>
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                Executive KPI Cockpit (26 Real-Time Financial & Operational Metrics)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Live aggregations calculated from actual MongoDB orders, kitchens, passengers and settlement ledgers
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
            <span>{showKpiCockpit ? 'Collapse KPIs' : 'Expand 26 KPIs'}</span>
            {showKpiCockpit ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </div>

        {showKpiCockpit && kpis && (
          <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3 text-xs animate-in fade-in duration-200">
            {Object.entries(kpis).map(([key, item]) => {
              const isPositiveChange = item.change?.startsWith('+');
              const isNeutral = item.change === '0.0%';
              return (
                <div
                  key={key}
                  className="p-3 bg-slate-50/70 hover:bg-white rounded-xl border border-slate-200/80 hover:border-brand-300 hover:shadow-xs transition-all duration-150 flex flex-col justify-between"
                  title={`${item.label}: actual database value`}
                >
                  <span className="text-[10px] font-bold text-slate-500 line-clamp-1">
                    {item.label}
                  </span>
                  <div className="my-1.5">
                    <span className="text-base sm:text-lg font-black text-slate-900 font-mono tracking-tight">
                      {item.unit || ''}{typeof item.value === 'number' ? item.value.toLocaleString('en-IN') : item.value}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span
                      className={`font-bold flex items-center ${
                        isNeutral
                          ? 'text-slate-400'
                          : isPositiveChange
                          ? 'text-emerald-700'
                          : 'text-red-600'
                      }`}
                    >
                      {isPositiveChange ? (
                        <ArrowUpRight size={12} className="mr-0.5" />
                      ) : !isNeutral ? (
                        <ArrowDownRight size={12} className="mr-0.5" />
                      ) : null}
                      {item.change}
                    </span>
                    <span className="text-[9px] text-slate-400">vs prev</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 3. SCROLLABLE NAVIGATION TABS (All 17 Modules Preserved & Extended)*/}
      {/* ------------------------------------------------------------------ */}
      <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none border-b border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl transition whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                isActive
                  ? 'bg-brand-700 text-white font-bold shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 4. ACTIVE TAB 3D VISUALIZATIONS SECTION (Section 2: Mandatory 3D)  */}
      {/* ------------------------------------------------------------------ */}
      {currentTabInfo.charts && currentTabInfo.charts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 flex items-center space-x-2">
              <Sparkles size={14} className="text-brand-600" />
              <span>Interactive 3D Analytical Models ({currentTabInfo.charts.length} Views)</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-medium">
              360° rotation enabled • Real WebGL meshes
            </span>
          </div>

          <div
            className={`grid grid-cols-1 ${
              currentTabInfo.charts.length >= 2 ? 'lg:grid-cols-2' : ''
            } gap-4`}
          >
            {currentTabInfo.charts.map((chart) => (
              <ThreeDChart
                key={chart.id}
                type={chart.type}
                title={chart.title}
                subtitle={chart.subtitle}
                data={chart.data}
                series={chart.series}
                valuePrefix={chart.valuePrefix || ''}
                valueSuffix={chart.valueSuffix || ''}
                height={350}
              />
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 5. TAB DATA TABLE & DOWNLOAD AUDIT RECORDS                         */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden space-y-3">
        {/* Table Title and Actions */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="font-bold text-sm text-slate-900">{currentTabInfo.title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{currentTabInfo.subtitle}</p>
          </div>

          {/* Table Search & Tab-Specific Downloads */}
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search audit records..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500 w-44 sm:w-56"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadExcel}
              className="p-2 border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-700 transition cursor-pointer"
              title="Download table as Excel (.xlsx)"
            >
              <FileSpreadsheet size={15} className="text-emerald-700" />
            </button>
            <button
              type="button"
              onClick={handleDownloadCSV}
              className="p-2 border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-700 transition cursor-pointer"
              title="Download table as CSV"
            >
              <Download size={15} />
            </button>
          </div>
        </div>

        {/* Tabular Records */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                {currentTabInfo.columns?.map((col) => (
                  <th key={col.key} className="py-3 px-4 whitespace-nowrap">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={currentTabInfo.columns?.length || 5}
                    className="py-12 text-center text-slate-400 text-xs"
                  >
                    No matching audit records found in the selected date range.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    {currentTabInfo.columns?.map((col) => {
                      const val = row[col.key];
                      const isMoney = col.label?.includes('(₹)') || col.key?.toLowerCase().includes('sales') || col.key?.toLowerCase().includes('commission') || col.key?.toLowerCase().includes('revenue');
                      return (
                        <td
                          key={col.key}
                          className={`py-3 px-4 ${
                            isMoney
                              ? 'font-mono font-bold text-slate-900'
                              : 'font-medium text-slate-700'
                          }`}
                        >
                          {val !== undefined && val !== null ? String(val) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Bar */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/30">
          <span>
            Showing <strong className="text-slate-800">{filteredRecords.length > 0 ? (page - 1) * limit + 1 : 0}</strong> to{' '}
            <strong className="text-slate-800">{Math.min(page * limit, filteredRecords.length)}</strong> of{' '}
            <strong className="text-slate-800">{filteredRecords.length}</strong> entries
          </span>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
            >
              Previous
            </button>
            <span className="px-2 font-mono font-bold text-slate-800">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
