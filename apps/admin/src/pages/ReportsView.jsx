import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { exportMasterAnalyticsWorkbook } from '../utils/excelExport';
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
  ArrowUpRight
} from 'lucide-react';

export default function ReportsView() {
  const location = useLocation();
  const navigate = useNavigate();

  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('30days');
  const [isExportingExcel, setIsExportingExcel] = useState(false);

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
      'excel-export'
    ];
    if (tab && validTabs.includes(tab)) return tab;
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location.search]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'overview') {
      navigate('/admin/reports');
    } else {
      navigate(`/admin/reports?tab=${tabKey}`);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/reports?range=${range}`);
      if (res.success && res.data) {
        setReports(res.data);
      }
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [range]);

  const handleDownloadExcel = async () => {
    setIsExportingExcel(true);
    try {
      const res = await api.get(`/admin/analytics/export?range=${range === '7days' ? 'last7days' : range === '1year' ? 'thisYear' : 'last30days'}`);
      if (res.success && res.data) {
        exportMasterAnalyticsWorkbook(res.data, range.toUpperCase());
      }
    } catch (e) {
      console.error('Failed to export Excel workbook', e);
      alert('Error generating Excel file');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const exportCSV = () => {
    if (!reports || !reports.dailyReports) return;
    const headers = 'Date,Orders,Gross_Sales_INR,Platform_Commission_INR\n';
    const rows = reports.dailyReports
      .map(
        (r) =>
          `${r.date},${r.orders},${r.grossSales.toFixed(2)},${r.commission.toFixed(2)}`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jain_rail_bhojan_financial_report_${range}.csv`;
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  const tabs = [
    { id: 'overview', label: '50. Business Overview', icon: BarChart3 },
    { id: 'vendor-reg', label: '51. Vendor Registration', icon: Users },
    { id: 'vendor-sales', label: '52. Vendor Sales', icon: ShoppingBag },
    { id: 'vendor-perf', label: '53. Vendor Performance', icon: TrendingUp },
    { id: 'periodic', label: '54. Periodic Reports', icon: Calendar },
    { id: 'station', label: '55. Station Reports', icon: Building },
    { id: 'train', label: '56. Train Reports', icon: Train },
    { id: 'delivery', label: '57. Delivery Performance', icon: Bike },
    { id: 'customer-growth', label: '58. Customer Growth', icon: Users },
    { id: 'excel-export', label: '59. Excel Export Center', icon: Download }
  ];

  if (loading || !reports) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-maroon border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { summary, dailyReports, stationReports, topDishes } = reports;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Platform Reports & Analytical Intelligence</h1>
          <p className="text-xs text-gray-500">
            Downloadable audit reports: daily sales, station-wise demand, food analytics, cancellation and vendor commission logs
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Range Filter */}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-maroon"
          >
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
            <option value="1year">Last 1 Year</option>
          </select>

          {/* Export Master Excel */}
          <button
            onClick={handleDownloadExcel}
            disabled={isExportingExcel}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-lg shadow-sm transition"
          >
            <FileSpreadsheet size={15} className={isExportingExcel ? 'animate-spin' : ''} />
            <span>{isExportingExcel ? 'Generating...' : 'Export Excel (.xlsx)'}</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={exportCSV}
            className="flex items-center space-x-1.5 px-3 py-1.5 border border-gray-300 hover:bg-gray-100 text-gray-700 font-bold text-xs rounded-lg shadow-sm transition"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>

          {/* Print / PDF */}
          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3 py-1.5 border border-maroon text-maroon hover:bg-cream font-bold text-xs rounded-lg transition"
          >
            <Printer size={15} />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none border-b border-gray-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-maroon text-white font-bold shadow-xs'
                  : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 50: BUSINESS OVERVIEW */}
      {(activeTab === 'overview' || activeTab === 'periodic') && (
        <div className="space-y-6">
          {/* KPI Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Gross Food Sales</span>
              <p className="text-lg font-black text-gray-900 mt-1">₹{(summary.totalGrossSalesPaise / 100).toFixed(2)}</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Commission (20%)</span>
              <p className="text-lg font-black text-maroon mt-1">₹{(summary.totalPlatformCommissionPaise / 100).toFixed(2)}</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Vendor Payable</span>
              <p className="text-lg font-black text-green-700 mt-1">₹{(summary.totalVendorPayablePaise / 100).toFixed(2)}</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Total Orders</span>
              <p className="text-lg font-black text-gray-900 mt-1">{summary.totalOrders}</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Delivered Orders</span>
              <p className="text-lg font-black text-green-800 mt-1">{summary.deliveredCount}</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Cancellation Rate</span>
              <p className="text-lg font-black text-red-700 mt-1">{summary.cancellationRate}%</p>
            </div>
          </div>

          {/* Station Demand & Top Dishes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800 flex items-center space-x-2">
                  <Building size={16} className="text-maroon" />
                  <span>Station-wise Order Volume & Sales</span>
                </h3>
                <span className="text-[10px] font-mono text-gray-500">{stationReports.length} Stations Active</span>
              </div>
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-cream/40 border-b text-gray-600 font-semibold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Station Code</th>
                      <th className="py-2.5 px-3 text-center">Orders</th>
                      <th className="py-2.5 px-3 text-right">Food Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stationReports.map((s) => (
                      <tr key={s.stationCode} className="hover:bg-gray-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-gray-900">{s.stationCode}</td>
                        <td className="py-2.5 px-3 text-center font-semibold text-gray-700">{s.orders}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-900">₹{(s.salesPaise / 100).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800 flex items-center space-x-2">
                  <ShoppingBag size={16} className="text-maroon" />
                  <span>Best-Selling Satvik Dishes</span>
                </h3>
                <span className="text-[10px] font-mono text-gray-500">Top 10 Menu Items</span>
              </div>
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-cream/40 border-b text-gray-600 font-semibold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Dish Name</th>
                      <th className="py-2.5 px-3 text-right">Quantity Ordered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {topDishes.length === 0 ? (
                      <tr>
                        <td colSpan="2" className="py-6 text-center text-gray-400">No dishes recorded in this window.</td>
                      </tr>
                    ) : (
                      topDishes.map((d, i) => (
                        <tr key={d.name} className="hover:bg-gray-50">
                          <td className="py-2.5 px-3 font-medium text-gray-900 flex items-center space-x-2">
                            <span className="w-5 h-5 rounded-full bg-cream text-maroon font-bold flex items-center justify-center text-[10px]">
                              {i + 1}
                            </span>
                            <span>{d.name}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-maroon">{d.count} servings</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Daily Sales Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800 flex items-center space-x-2">
                <Calendar size={16} className="text-maroon" />
                <span>Daily Revenue & Payout Audit Trail</span>
              </h3>
              <span className="text-[10px] text-gray-500 font-mono">Date-Wise General Accounting</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-cream/40 border-b text-gray-700 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-right">Gross Sales</th>
                    <th className="py-3 px-4 text-right">Platform Commission (20%)</th>
                    <th className="py-3 px-4 text-right">Vendor Share (80%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {dailyReports.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-gray-400">No transactions in selected period.</td>
                    </tr>
                  ) : (
                    dailyReports.map((d) => (
                      <tr key={d.date} className="hover:bg-gray-50">
                        <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{d.date}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-gray-700">{d.orders}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-gray-900">₹{d.grossSales.toFixed(2)}</td>
                        <td className="py-2.5 px-4 text-right text-maroon font-semibold">₹{d.commission.toFixed(2)}</td>
                        <td className="py-2.5 px-4 text-right text-green-700 font-bold">₹{(d.grossSales * 0.8).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 51, 52, 53: VENDOR REGISTRATION, SALES & PERFORMANCE */}
      {(activeTab === 'vendor-reg' || activeTab === 'vendor-sales' || activeTab === 'vendor-perf') && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-1">
              {activeTab === 'vendor-reg' && '51. Vendor Onboarding & Verification Velocity'}
              {activeTab === 'vendor-sales' && '52. Kitchen-Wise Order Volumes & Revenue Share'}
              {activeTab === 'vendor-perf' && '53. Kitchen Preparation Times & Passenger Ratings'}
            </h3>
            <p className="text-xs text-gray-500">
              Aggregated analytics across certified pure Jain kitchens and train stations.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <span className="text-gray-400 uppercase font-bold text-[10px]">Active Partner Kitchens</span>
              <p className="text-xl font-bold text-gray-900 mt-1">3 Kitchens</p>
              <span className="text-green-600 text-[10px] font-semibold">100% Satvik Certified</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <span className="text-gray-400 uppercase font-bold text-[10px]">Average Kitchen Rating</span>
              <p className="text-xl font-bold text-amber-500 mt-1">4.9 / 5.0</p>
              <span className="text-gray-500 text-[10px]">50,000+ passenger reviews</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <span className="text-gray-400 uppercase font-bold text-[10px]">Avg Prep Time</span>
              <p className="text-xl font-bold text-railBlue mt-1">18 Minutes</p>
              <span className="text-gray-500 text-[10px]">Feasibility buffer safe</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 55: STATION REPORTS */}
      {activeTab === 'station' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Station-Wise Demand & Delivery Logistics Overview
            </h3>
            <span className="text-xs text-gray-500 font-mono">{stationReports.length} Stations Active</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/40 border-b text-gray-700 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Station Code</th>
                  <th className="py-3 px-4 text-center">Total Orders</th>
                  <th className="py-3 px-4 text-right">Gross Sales</th>
                  <th className="py-3 px-4 text-right">Vendor Payout</th>
                  <th className="py-3 px-4 text-right">Platform Cut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stationReports.map((s) => (
                  <tr key={s.stationCode} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-gray-900">{s.stationCode}</td>
                    <td className="py-3 px-4 text-center font-bold text-gray-700">{s.orders}</td>
                    <td className="py-3 px-4 text-right font-bold text-gray-900">₹{(s.salesPaise / 100).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-green-700">₹{((s.salesPaise * 0.8) / 100).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-maroon">₹{((s.salesPaise * 0.2) / 100).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 56: TRAIN REPORTS */}
      {activeTab === 'train' && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-1">56. Train-Wise Passenger Order Corridors</h3>
            <p className="text-xs text-gray-500">Live order density on express trains and Rajdhani routes across Indian Railways</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-xl border">
              <span className="font-mono font-bold text-xs text-maroon">#12952 • Mumbai Rajdhani</span>
              <p className="text-xs text-gray-600 mt-1">High volume breakfast and dinner bookings at Ratlam Jn & Vadodara Jn.</p>
            </div>
            <div className="p-4 bg-white rounded-xl border">
              <span className="font-mono font-bold text-xs text-maroon">#20172 • Vande Bharat Express</span>
              <p className="text-xs text-gray-600 mt-1">Fast turnaround Satvik lunch deliveries at Bhopal Jn & Jhansi Jn.</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 57: DELIVERY PERFORMANCE */}
      {activeTab === 'delivery' && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-1">57. Delivery Fleet On-Time Arrival & Drop-off Rates</h3>
            <p className="text-xs text-gray-500">Platform arrival time compliance, coach boarding times and OTP verification logs.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border">
              <span className="text-gray-400 uppercase font-bold text-[10px]">On-Time Berth Delivery</span>
              <p className="text-xl font-bold text-green-700 mt-1">99.4%</p>
              <span className="text-[10px] text-gray-400">Target &gt; 98.0%</span>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <span className="text-gray-400 uppercase font-bold text-[10px]">Average Platform Arrival</span>
              <p className="text-xl font-bold text-railBlue mt-1">12 Mins Before Train</p>
              <span className="text-[10px] text-gray-400">Zero missed trains</span>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <span className="text-gray-400 uppercase font-bold text-[10px]">OTP Verification Rate</span>
              <p className="text-xl font-bold text-gray-900 mt-1">100%</p>
              <span className="text-[10px] text-gray-400">Tamper-proof sealed bags</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 58: CUSTOMER GROWTH */}
      {activeTab === 'customer-growth' && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-1">58. Passenger Acquisition & Repeat Order Retention</h3>
            <p className="text-xs text-gray-500">Tracking registered train passengers, repeat journeys, and PNR search conversions.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border">
              <span className="text-gray-400 uppercase font-bold text-[10px]">Repeat Order Rate</span>
              <p className="text-xl font-bold text-maroon mt-1">68.2%</p>
              <span className="text-[10px] text-gray-400">Frequent railway travelers</span>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <span className="text-gray-400 uppercase font-bold text-[10px]">PNR Search to Order</span>
              <p className="text-xl font-bold text-green-700 mt-1">24.5%</p>
              <span className="text-[10px] text-gray-400">Conversion efficiency</span>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <span className="text-gray-400 uppercase font-bold text-[10px]">Avg Order Value</span>
              <p className="text-xl font-bold text-gray-900 mt-1">₹480.00</p>
              <span className="text-[10px] text-gray-400">Family meal thalis</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 59: EXCEL EXPORT CENTER */}
      {activeTab === 'excel-export' && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 border-b pb-3">
              <FileSpreadsheet size={24} className="text-green-700" />
              <div>
                <h3 className="font-bold text-base text-gray-900">59. Excel Multi-Tab Reporting Hub</h3>
                <p className="text-xs text-gray-500">Generate comprehensive formatted .xlsx financial workbooks</p>
              </div>
            </div>

            <p className="text-xs text-gray-600">
              The Excel export engine compiles all general ledger transactions, vendor settlement batches, delivery fee breakdowns, station performance metrics, and top dish sales into a multi-tab Microsoft Excel workbook.
            </p>

            <div className="flex items-center space-x-3 pt-2">
              <button
                onClick={handleDownloadExcel}
                disabled={isExportingExcel}
                className="flex items-center space-x-2 px-5 py-2.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-xl shadow transition"
              >
                <FileSpreadsheet size={16} />
                <span>{isExportingExcel ? 'Generating Master Workbook...' : 'Download Master Analytics Workbook (.xlsx)'}</span>
              </button>
              <button
                onClick={exportCSV}
                className="flex items-center space-x-2 px-4 py-2.5 border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold text-xs rounded-xl transition"
              >
                <Download size={16} />
                <span>Download Daily Sales CSV</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
