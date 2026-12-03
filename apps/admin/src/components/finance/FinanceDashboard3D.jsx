import React, { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { getSocket, subscribeToRealtimeUpdates } from '../../services/socket';
import ThreeDChart from '../ThreeDChart';
import {
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Percent,
  Layers,
  Bike,
  RefreshCw,
  Calendar,
  BarChart3,
  Activity
} from 'lucide-react';

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7days', label: 'Last 7 Days' },
  { id: 'last30days', label: 'Last 30 Days' },
  { id: 'thismonth', label: 'This Month' },
  { id: 'lastmonth', label: 'Last Month' },
  { id: 'thisyear', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' }
];

const fmtPaise = (paise) => `₹${((Number(paise || 0)) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function FinanceDashboard3D({ onNavigateTab, legacySummary = {}, pendingVendorSettlements = [] }) {
  const [period, setPeriod] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [growthGranularity, setGrowthGranularity] = useState('daily');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveBadge, setLiveBadge] = useState(false);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ period });
      if (period === 'custom' && customStart) qs.set('startDate', customStart);
      if (period === 'custom' && customEnd) qs.set('endDate', customEnd);
      const res = await api.get(`/admin/finance/dashboard?${qs.toString()}`);
      setDashboard(res?.data ?? res);
    } catch (err) {
      setError(err?.message || 'Unable to load real-time finance analytics.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  useEffect(() => {
    const triggerSync = () => {
      setLiveBadge(true);
      loadDashboard(true);
      setTimeout(() => setLiveBadge(false), 3000);
    };

    const unsub = subscribeToRealtimeUpdates(triggerSync);
    const sock = getSocket();
    if (sock) {
      sock.on('finance:updated', triggerSync);
      sock.on('REFUND_COMPLETED', triggerSync);
    }
    return () => {
      if (typeof unsub === 'function') unsub();
      if (sock) {
        sock.off('finance:updated', triggerSync);
        sock.off('REFUND_COMPLETED', triggerSync);
      }
    };
  }, [loadDashboard]);

  const k = dashboard?.kpis || {};
  const ch = dashboard?.charts || {};

  const kpiCards = [
    { label: 'Gross Food Volume (GFV)', value: fmtPaise(k.grossFoodVolumePaise), sub: 'Captured non-cancelled meals', color: 'text-slate-900', icon: DollarSign, bg: 'bg-slate-100' },
    { label: 'Total Platform Revenue', value: fmtPaise(k.totalPlatformRevenuePaise), sub: `Commission (${dashboard?.activeCommissionPercent ?? 20}%) + Fees`, color: 'text-maroon', icon: TrendingUp, bg: 'bg-red-50' },
    { label: 'Total Vendor Payables', value: fmtPaise(k.totalVendorPayablesPaise), sub: 'Delivered kitchen share earned', color: 'text-emerald-700', icon: ArrowUpRight, bg: 'bg-emerald-50' },
    { label: 'Total Fleet Payables', value: fmtPaise(k.totalFleetPayablesPaise), sub: 'Delivered partner share earned', color: 'text-blue-700', icon: Bike, bg: 'bg-blue-50' },
    { label: 'Total Delivery Charges', value: fmtPaise(k.totalDeliveryChargesPaise), sub: 'Collected doorstep delivery fees', color: 'text-[#8F2638]', icon: ArrowDownLeft, bg: 'bg-[#FCE8E8]' },
    { label: 'Total Platform Fees', value: fmtPaise(k.totalPlatformFeesPaise), sub: 'Platform technology fees', color: 'text-violet-700', icon: Layers, bg: 'bg-violet-50' },
    { label: 'Total Commission Revenue', value: fmtPaise(k.totalCommissionRevenuePaise), sub: 'Platform cut from kitchens', color: 'text-amber-700', icon: Percent, bg: 'bg-amber-50' },
    { label: 'Total Customer Refunds', value: fmtPaise(k.totalCustomerRefundsPaise), sub: 'Approved & processed refunds', color: 'text-rose-700', icon: RotateCcw, bg: 'bg-rose-50' },
    { label: 'Pending Vendor Payments', value: fmtPaise(k.pendingVendorPaymentsPaise), sub: 'Unsettled vendor payable balance', color: 'text-orange-700', icon: AlertTriangle, bg: 'bg-orange-50' },
    { label: 'Completed Vendor Payments', value: fmtPaise(k.completedVendorPaymentsPaise), sub: 'Paid via UTR / bank transfer', color: 'text-emerald-800', icon: CheckCircle2, bg: 'bg-emerald-50' },
    { label: 'Pending Fleet Payments', value: fmtPaise(k.pendingFleetPaymentsPaise), sub: 'Unsettled runner payable balance', color: 'text-amber-800', icon: Bike, bg: 'bg-amber-50' },
    { label: 'Total Transactions', value: String(k.totalTransactions ?? 0), sub: 'All payment gateway & order txns', color: 'text-slate-900', icon: CreditCard, bg: 'bg-slate-100' },
    { label: 'Failed Transactions', value: String(k.failedTransactions ?? 0), sub: 'Gateway declined or failed', color: 'text-rose-700', icon: AlertTriangle, bg: 'bg-rose-50' },
    { label: "Today's Revenue", value: fmtPaise(k.todaysRevenuePaise), sub: 'Platform earnings today', color: 'text-teal-700', icon: Activity, bg: 'bg-teal-50' },
    { label: 'Monthly Revenue', value: fmtPaise(k.monthlyRevenuePaise), sub: 'Current calendar month revenue', color: 'text-[#8F2638]', icon: Calendar, bg: 'bg-[#FCE8E8]' },
    { label: 'Net Profit & Loss', value: fmtPaise(k.netProfitAndLossPaise), sub: 'Revenue minus refunds & subsidies', color: (k.netProfitAndLossPaise || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700', icon: BarChart3, bg: 'bg-slate-100' }
  ];

  const growthData = ch.revenueGrowth?.[growthGranularity] || [];

  return (
    <div className="space-y-6">
      {/* Date Filters & Live Sync Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                period === p.id ? 'bg-maroon text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
          {period === 'custom' && (
            <div className="flex items-center gap-2 ml-2">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs" />
              <span className="text-xs text-slate-500">to</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
            liveBadge ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-slate-50 text-slate-600 border-slate-200'
          }`}>
            <span className={`w-2 h-2 rounded-full ${liveBadge ? 'bg-emerald-500 animate-ping' : 'bg-emerald-500'}`} />
            {liveBadge ? 'LIVE UPDATE RECEIVED' : 'REAL-TIME SYNCED'}
          </span>
          <button
            type="button"
            onClick={() => loadDashboard(false)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>
      )}

      {/* 16 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-maroon/40 transition">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{c.label}</p>
                  <p className={`text-lg font-black mt-1 ${c.color}`}>{c.value}</p>
                  <p className="text-[10px] text-slate-500 mt-1">{c.sub}</p>
                </div>
                <div className={`p-2 rounded-xl ${c.bg} ${c.color} shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive WebGL Three.js 3D Financial Visualizations */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Interactive 3D Financial Intelligence (WebGL / Three.js)</h2>
            <p className="text-xs text-slate-500">Drag to rotate, scroll to zoom, hover for exact figures, or toggle the underlying audit table. Strictly backed by MongoDB records.</p>
          </div>
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
            {['daily', 'weekly', 'monthly', 'yearly'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrowthGranularity(g)}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize ${growthGranularity === g ? 'bg-maroon text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* 1. 3D Revenue Growth Chart & 9. Revenue Forecasting Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ThreeDChart
            type="3d-column"
            title={`1. 3D Revenue Growth (${growthGranularity.toUpperCase()})`}
            subtitle="Gross food volume vs Platform commission & revenue"
            data={growthData}
            series={[
              { key: 'grossVolume', name: 'Gross Volume (₹)', color: '#1d4ed8' },
              { key: 'platformRevenue', name: 'Platform Revenue (₹)', color: '#10b981' }
            ]}
            valuePrefix="₹"
            height={330}
          />
          <ThreeDChart
            type="3d-surface"
            title="9. Historical Performance vs Projected Revenue Forecast"
            subtitle="Deterministic linear trend projection (+3 future periods from historical DB series)"
            data={ch.revenueForecast || []}
            series={[
              { key: 'actualRevenue', name: 'Historical Actual (₹)', color: '#1d4ed8' },
              { key: 'projectedRevenue', name: 'Projected Trend (₹)', color: '#f59e0b' }
            ]}
            valuePrefix="₹"
            height={330}
          />
        </div>

        {/* 2. Vendor Earnings & 3. Fleet Earnings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ThreeDChart
            type="3d-bar"
            title="2. 3D Vendor Earnings Comparison"
            subtitle="Kitchen-wise gross food sales vs net vendor earnings"
            data={ch.vendorEarnings || []}
            series={[
              { key: 'grossSales', name: 'Gross Sales (₹)', color: '#C94C5A' },
              { key: 'vendorEarnings', name: 'Vendor Net Earnings (₹)', color: '#10b981' }
            ]}
            valuePrefix="₹"
            height={320}
            onItemClick={() => onNavigateTab?.('vendor-payables')}
          />
          <ThreeDChart
            type="3d-bar"
            title="3. 3D Delivery Fleet Earnings"
            subtitle="Partner-wise earned vs settled vs pending payouts"
            data={ch.fleetEarnings || []}
            series={[
              { key: 'earned', name: 'Total Earned (₹)', color: '#6366f1' },
              { key: 'settled', name: 'Settled (₹)', color: '#10b981' },
              { key: 'pending', name: 'Pending (₹)', color: '#f59e0b' }
            ]}
            valuePrefix="₹"
            height={320}
            onItemClick={() => onNavigateTab?.('delivery-payables')}
          />
        </div>

        {/* 4. Commission Distribution & 5. Payment Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ThreeDChart
            type="3d-column"
            title="4. 3D Commission Distribution"
            subtitle="Platform commission retained vs kitchen earnings share"
            data={ch.commissionDistribution || []}
            series={[
              { key: 'platformCommission', name: 'Platform Commission (₹)', color: '#991b1b' },
              { key: 'vendorEarnings', name: 'Vendor Share (₹)', color: '#16a34a' }
            ]}
            valuePrefix="₹"
            height={310}
            onItemClick={() => onNavigateTab?.('commission')}
          />
          <ThreeDChart
            type="3d-donut"
            title="5. 3D Payment Status Distribution"
            subtitle="Captured, Pending, Processing, Failed & Refunded amount share"
            data={(ch.paymentStatus || []).filter((s) => s.amount > 0 || s.count > 0)}
            series={[{ key: 'amount', name: 'Transaction Value (₹)', color: '#1d4ed8' }]}
            valuePrefix="₹"
            height={310}
            onItemClick={() => onNavigateTab?.('payments')}
          />
        </div>

        {/* 6. Refund Analytics, 7. Profit & Loss, 8. Transaction Volume */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <ThreeDChart
            type="3d-bar"
            title="6. 3D Refund Analytics"
            subtitle="Approved/processed refund volume over time"
            data={ch.refundAnalytics || []}
            series={[{ key: 'refundedAmount', name: 'Refunded (₹)', color: '#e11d48' }]}
            valuePrefix="₹"
            height={300}
            onItemClick={() => onNavigateTab?.('refunds')}
          />
          <ThreeDChart
            type="3d-column"
            title="7. 3D Profit & Loss Analytics"
            subtitle="Platform revenue vs payouts/refunds vs net P&L"
            data={ch.profitAndLoss || []}
            series={[
              { key: 'platformRevenue', name: 'Platform Revenue (₹)', color: '#10b981' },
              { key: 'netProfit', name: 'Net Profit (₹)', color: '#1d4ed8' }
            ]}
            valuePrefix="₹"
            height={300}
          />
          <ThreeDChart
            type="3d-bar"
            title="8. 3D Transaction Volume Analysis"
            subtitle="Order/payment volume count & value"
            data={ch.transactionVolume || []}
            series={[
              { key: 'transactions', name: 'Txns Count', color: '#8b5cf6' }
            ]}
            height={300}
            onItemClick={() => onNavigateTab?.('payments')}
          />
        </div>
      </div>

      {/* Operational Quick Feeds (Preserved Existing Cards + Honest Ledger Display) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <h3 className="font-bold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
            <CheckCircle2 size={16} className="text-green-600" />
            <span>Pending Vendor Payout Clearances</span>
          </h3>
          <div className="mt-3 space-y-2">
            {pendingVendorSettlements.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">All vendor settlement batches are cleared!</p>
            ) : (
              pendingVendorSettlements.slice(0, 5).map((s) => (
                <div key={s._id} className="p-3 bg-cream/30 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{s.vendor?.kitchenName || 'Partner Kitchen'}</p>
                    <span className="text-[10px] text-slate-500">Batch: {s.settlementBatchId || s.settlementId}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-700">{fmtPaise(s.netPayablePaise)}</p>
                    <button
                      type="button"
                      onClick={() => onNavigateTab?.('vendor-payables')}
                      className="text-[10px] text-maroon font-bold hover:underline"
                    >
                      Review & Clear →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
              <span>Latest General Ledger Postings</span>
            </h3>
            <button type="button" onClick={() => onNavigateTab?.('ledgers')} className="text-[11px] font-bold text-blue-600 hover:underline">
              Full Double-Entry Ledger →
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {(legacySummary.ledgers || []).slice(0, 5).map((l) => {
              const isCredit = l.direction === 'CREDIT' || Boolean(l.creditPaise);
              const amt = l.amountPaise ?? (isCredit ? l.creditPaise : l.debitPaise) ?? 0;
              return (
                <div key={l._id} className="p-2.5 border rounded-xl flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-400">{new Date(l.createdAt).toLocaleDateString('en-IN')}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-700">{l.entryType}</span>
                    </div>
                    <p className="font-medium text-slate-800 truncate">{l.description}</p>
                  </div>
                  <span className={`font-bold font-mono shrink-0 ${isCredit ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {isCredit ? `+${fmtPaise(amt)}` : `-${fmtPaise(amt)}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
