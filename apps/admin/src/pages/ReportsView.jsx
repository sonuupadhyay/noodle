import React, { useState, useEffect } from 'react';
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
  FileSpreadsheet
} from 'lucide-react';

export default function ReportsView() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('30days');
  const [isExportingExcel, setIsExportingExcel] = useState(false);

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
          <h1 className="text-xl font-bold font-display text-maroon">Platform Reports & Financial Reconciliation</h1>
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

      {/* Grid: Station Demand & Top Selling Dishes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Station-wise Demand */}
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

        {/* Top Selling Satvik Dishes */}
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

      {/* Daily Sales & Orders Audit Log */}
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
  );
}

