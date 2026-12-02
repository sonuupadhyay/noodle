import React, { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { exportTableToCSV, exportTableToExcel } from '../../utils/excelExport';
import { exportReportToPDF } from '../../utils/pdfExport';
import {
  Search,
  Eye,
  X,
  FileDown,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Plus,
  Trash2,
  Save,
  Layers,
  Bike,
  CheckCircle2,
  CreditCard
} from 'lucide-react';

const fmt = (paise) => `₹${((Number(paise || 0)) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ============================================================================
 * MODULE 40: PAYMENTS & TRANSACTIONS MANAGEMENT
 * ============================================================================ */
export function PaymentsTransactionsPanel() {
  const [data, setData] = useState({ transactions: [], allTransactions: [], summary: {}, pagination: { page: 1, totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [gateway, setGateway] = useState('ALL');
  const [method, setMethod] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [inspectTx, setInspectTx] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status, gateway, method, limit: '100' });
      if (search.trim()) qs.set('search', search.trim());
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      const res = await api.get(`/admin/finance/payments?${qs.toString()}`);
      setData(res?.data ?? res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, status, gateway, method, startDate, endDate]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const txRows = data?.transactions || [];
  const exportCols = [
    { key: 'transactionId', label: 'Transaction ID' },
    { key: 'orderNumber', label: 'Order ID' },
    { key: 'customerName', label: 'Customer' },
    { key: 'vendorName', label: 'Vendor' },
    { key: 'partnerName', label: 'Delivery Partner' },
    { key: 'amountRupees', label: 'Amount (Rs)' },
    { key: 'commissionRupees', label: 'Commission (Rs)' },
    { key: 'deliveryRupees', label: 'Delivery Fee (Rs)' },
    { key: 'vendorPayableRupees', label: 'Vendor Payable (Rs)' },
    { key: 'gateway', label: 'Gateway' },
    { key: 'method', label: 'Method' },
    { key: 'paymentStatus', label: 'Payment Status' },
    { key: 'refundStatus', label: 'Refund Status' },
    { key: 'timestamp', label: 'Timestamp' }
  ];

  const mappedExport = (data?.allTransactions || txRows).map((t) => ({
    transactionId: t.transactionId,
    orderNumber: t.orderNumber,
    customerName: t.customer?.name || 'Passenger',
    vendorName: t.vendor?.kitchenName || 'Kitchen',
    partnerName: t.deliveryPartner?.fullName || 'Unassigned',
    amountRupees: ((t.amountPaise || 0) / 100).toFixed(2),
    commissionRupees: ((t.commissionPaise || 0) / 100).toFixed(2),
    deliveryRupees: ((t.deliveryChargesPaise || 0) / 100).toFixed(2),
    vendorPayableRupees: ((t.vendorPayablePaise || 0) / 100).toFixed(2),
    gateway: t.gateway,
    method: t.method,
    paymentStatus: t.paymentStatus,
    refundStatus: t.refundStatus,
    timestamp: t.timestamp ? new Date(t.timestamp).toLocaleString('en-IN') : ''
  }));

  const downloadReceipt = (tx) => {
    exportReportToPDF({
      reportTitle: `Payment & Tax Receipt • ${tx.transactionId}`,
      reportSubtitle: `Order #${tx.orderNumber} | Gateway Ref: ${tx.gatewayPaymentId || 'N/A'}`,
      dateRangeLabel: tx.timestamp ? new Date(tx.timestamp).toLocaleString('en-IN') : 'Recent',
      kpis: [
        { label: 'Amount Paid', value: fmt(tx.amountPaise) },
        { label: 'Payment Status', value: tx.paymentStatus },
        { label: 'Method', value: `${tx.method} (${tx.gateway})` },
        { label: 'Refund Status', value: tx.refundStatus }
      ],
      columns: [
        { key: 'component', label: 'Financial Component' },
        { key: 'amount', label: 'Amount (INR)' }
      ],
      rows: [
        { component: 'Eligible Food Subtotal', amount: fmt(tx.foodSubtotalPaise) },
        { component: `Platform Commission (${tx.commissionPercent || 0}%)`, amount: fmt(tx.commissionPaise) },
        { component: 'Vendor Kitchen Payable', amount: fmt(tx.vendorPayablePaise) },
        { component: 'Delivery Charges', amount: fmt(tx.deliveryChargesPaise) },
        { component: 'Delivery Fleet Payable', amount: fmt(tx.fleetPayablePaise) },
        { component: 'Platform Fee', amount: fmt(tx.platformFeePaise) },
        { component: 'Tax / GST', amount: fmt(tx.taxPaise) },
        { component: 'Total Transaction Captured', amount: fmt(tx.amountPaise) }
      ],
      filename: `Receipt_${tx.transactionId}.pdf`
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Captured Value</p>
          <p className="text-xl font-black text-emerald-700 mt-1">{fmt(data?.summary?.totalCapturedPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Successful Transactions</p>
          <p className="text-xl font-black text-slate-900 mt-1">{data?.summary?.successfulCount ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Failed Transactions</p>
          <p className="text-xl font-black text-rose-600 mt-1">{data?.summary?.failedCount ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Refunded / Partial</p>
          <p className="text-xl font-black text-amber-700 mt-1">{data?.summary?.refundedCount ?? 0}</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Txn ID, Order, Customer, Vendor..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 outline-none"
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="ALL">All Statuses</option>
            <option value="Initiated">Initiated</option>
            <option value="Processing">Processing</option>
            <option value="Successful">Successful</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Refunded">Refunded</option>
            <option value="Partially Refunded">Partially Refunded</option>
          </select>
          <select value={gateway} onChange={(e) => setGateway(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="ALL">All Gateways</option>
            <option value="RAZORPAY">Razorpay</option>
            <option value="RAZORPAY_MOCK">Razorpay Sandbox</option>
            <option value="CASHFREE">Cashfree</option>
            <option value="PHONEPE">PhonePe</option>
          </select>
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="ALL">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="NETBANKING">Netbanking</option>
            <option value="WALLET">Wallet</option>
          </select>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs" />
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={loadPayments} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50 flex items-center gap-1">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button type="button" onClick={() => exportTableToCSV(mappedExport, 'Payments_Transactions.csv', exportCols)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> CSV
          </button>
          <button type="button" onClick={() => exportTableToExcel(mappedExport, 'Payments_Transactions.xlsx', 'Payments', exportCols)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-1">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-cream/60 border-b text-slate-700 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-3 px-3">Txn ID & Gateway Ref</th>
                <th className="py-3 px-3">Order & Time</th>
                <th className="py-3 px-3">Customer / Vendor / Runner</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3 text-right">Comm / Delivery</th>
                <th className="py-3 px-3 text-right">Vendor / Fleet Pay</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {txRows.length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-slate-400">No payment transactions match the selected filters.</td></tr>
              ) : txRows.map((tx) => (
                <tr key={tx.transactionId + tx.orderNumber} className="hover:bg-slate-50">
                  <td className="py-3 px-3">
                    <div className="font-mono font-bold text-slate-900">{tx.transactionId}</div>
                    <div className="text-[10px] text-slate-500">{tx.gateway} • {tx.method} • {tx.gatewayPaymentId || 'No ref'}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-maroon">#{tx.orderNumber}</div>
                    <div className="text-[10px] text-slate-500">{tx.timestamp ? new Date(tx.timestamp).toLocaleString('en-IN') : '--'}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{tx.customer?.name} ({tx.customer?.phone})</div>
                    <div className="text-[10px] text-slate-500">
                      Kitchen: {tx.vendor?.kitchenName} • Fleet: {tx.deliveryPartner?.fullName || 'Unassigned'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-black text-slate-900">{fmt(tx.amountPaise)}</td>
                  <td className="py-3 px-3 text-right font-mono text-[11px]">
                    <div className="text-amber-700">Comm: {fmt(tx.commissionPaise)}</div>
                    <div className="text-slate-600">Del: {fmt(tx.deliveryChargesPaise)}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[11px]">
                    <div className="text-emerald-700">V: {fmt(tx.vendorPayablePaise)}</div>
                    <div className="text-blue-700">F: {fmt(tx.fleetPayablePaise)}</div>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      tx.paymentStatus === 'Successful' ? 'bg-emerald-100 text-emerald-800'
                        : tx.paymentStatus === 'Failed' ? 'bg-rose-100 text-rose-800'
                        : tx.paymentStatus === 'Refunded' ? 'bg-purple-100 text-purple-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {tx.paymentStatus}
                    </span>
                    {tx.refundStatus !== 'NONE' && (
                      <div className="text-[10px] text-rose-600 font-semibold mt-0.5">{tx.refundStatus}</div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                    <button type="button" onClick={() => setInspectTx(tx)} className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> Inspect
                    </button>
                    <button type="button" onClick={() => downloadReceipt(tx)} className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold inline-flex items-center gap-1">
                      <FileDown className="w-3 h-3" /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Inspection Modal/Drawer */}
      {inspectTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl p-6 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <span className="text-[10px] font-bold text-maroon uppercase">Transaction Audit Inspection</span>
                  <h3 className="text-lg font-extrabold text-slate-900">{inspectTx.transactionId}</h3>
                </div>
                <button type="button" onClick={() => setInspectTx(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div><span className="text-slate-500 block">Order ID</span><strong>#{inspectTx.orderNumber}</strong></div>
                <div><span className="text-slate-500 block">Gateway Ref</span><strong className="font-mono">{inspectTx.gatewayPaymentId || '--'}</strong></div>
                <div><span className="text-slate-500 block">Customer</span><strong>{inspectTx.customer?.name}</strong></div>
                <div><span className="text-slate-500 block">Vendor Kitchen</span><strong>{inspectTx.vendor?.kitchenName}</strong></div>
                <div><span className="text-slate-500 block">Delivery Partner</span><strong>{inspectTx.deliveryPartner?.fullName || 'Unassigned'}</strong></div>
                <div><span className="text-slate-500 block">Status</span><strong>{inspectTx.paymentStatus} / Refund: {inspectTx.refundStatus}</strong></div>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y text-xs">
                <div className="p-3 flex justify-between"><span>Food Subtotal</span><strong>{fmt(inspectTx.foodSubtotalPaise)}</strong></div>
                <div className="p-3 flex justify-between"><span>Platform Commission ({inspectTx.commissionPercent}%)</span><strong className="text-amber-700">{fmt(inspectTx.commissionPaise)}</strong></div>
                <div className="p-3 flex justify-between"><span>Vendor Payable Share</span><strong className="text-emerald-700">{fmt(inspectTx.vendorPayablePaise)}</strong></div>
                <div className="p-3 flex justify-between"><span>Delivery Charges</span><strong>{fmt(inspectTx.deliveryChargesPaise)}</strong></div>
                <div className="p-3 flex justify-between"><span>Fleet Payable</span><strong className="text-blue-700">{fmt(inspectTx.fleetPayablePaise)}</strong></div>
                <div className="p-3 flex justify-between"><span>Platform Technology Fee</span><strong>{fmt(inspectTx.platformFeePaise)}</strong></div>
                <div className="p-3 flex justify-between"><span>Tax / GST</span><strong>{fmt(inspectTx.taxPaise)}</strong></div>
                <div className="p-3 flex justify-between bg-slate-50 font-bold text-sm"><span>Total Captured Amount</span><span>{fmt(inspectTx.amountPaise)}</span></div>
              </div>
            </div>

            <div className="pt-4 border-t flex justify-end gap-2">
              <button type="button" onClick={() => downloadReceipt(inspectTx)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5">
                <FileDown className="w-4 h-4" /> Download PDF Receipt
              </button>
              <button type="button" onClick={() => setInspectTx(null)} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * MODULE 41 EXTENDED: CATEGORY COMMISSION RULES & TRANSACTION BREAKDOWN
 * ============================================================================ */
export function CategoryCommissionRulesExtension() {
  const [extData, setExtData] = useState({ categories: [], categoryRules: [], commissionTransactions: [] });
  const [form, setForm] = useState({
    categoryId: '',
    ratePercent: 18,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveUntil: '',
    reason: ''
  });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      const res = await api.get('/admin/finance/commissions/extended');
      setExtData(res?.data ?? res);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCategoryRule = async (e) => {
    e.preventDefault();
    if (!form.categoryId) return;
    setSaving(true);
    try {
      await api.post('/admin/finance/commissions/category', form);
      setForm((f) => ({ ...f, categoryId: '', reason: '' }));
      loadData();
    } catch (err) {
      alert(err?.message || 'Failed to save category commission rule.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRule = async (categoryId) => {
    if (!window.confirm('Remove category-specific commission rule?')) return;
    await api.delete(`/admin/finance/commissions/category/${categoryId}`);
    loadData();
  };

  return (
    <div className="space-y-6 mt-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Category-Specific Commission Rules (Effective Date Scoped)</h3>
            <p className="text-xs text-slate-500">Applies cleanly to future eligible orders without altering past financial snapshots.</p>
          </div>
        </div>

        <form onSubmit={handleSaveCategoryRule} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Food Category</label>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" required>
              <option value="">Select Category...</option>
              {(extData.categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Rate (%)</label>
            <input type="number" step="0.5" min="0" max="100" value={form.ratePercent} onChange={(e) => setForm({ ...form, ratePercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" required />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Effective From</label>
            <input type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Effective Until</label>
            <input type="date" value={form.effectiveUntil} onChange={(e) => setForm({ ...form, effectiveUntil: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
          </div>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-maroon text-white text-xs font-bold hover:bg-red-900 flex items-center justify-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Save Rule
          </button>
        </form>

        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-slate-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Commission %</th>
                <th className="py-2.5 px-3">Effective From</th>
                <th className="py-2.5 px-3">Effective Until</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(extData.categoryRules || []).length === 0 ? (
                <tr><td colSpan={5} className="py-5 text-center text-slate-400">No category-specific overrides active.</td></tr>
              ) : extData.categoryRules.map((r) => (
                <tr key={r.category}>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{r.categoryName}</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-maroon">{r.ratePercent}%</td>
                  <td className="py-2.5 px-3 font-mono">{r.effectiveFrom ? new Date(r.effectiveFrom).toLocaleDateString('en-IN') : '--'}</td>
                  <td className="py-2.5 px-3 font-mono">{r.effectiveUntil ? new Date(r.effectiveUntil).toLocaleDateString('en-IN') : 'Indefinite'}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button type="button" onClick={() => handleRemoveRule(r.category)} className="text-rose-600 hover:underline font-bold inline-flex items-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b flex items-center justify-between">
          <h4 className="font-bold text-xs uppercase text-slate-800">Commission Transaction Breakdown History ({extData.commissionTransactions?.length || 0})</h4>
        </div>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-slate-700 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-4">Order #</th>
                <th className="py-2.5 px-4">Vendor</th>
                <th className="py-2.5 px-4 text-right">Food Base</th>
                <th className="py-2.5 px-4 text-center">Rate</th>
                <th className="py-2.5 px-4 text-right">Commission</th>
                <th className="py-2.5 px-4 text-right">Vendor Share</th>
                <th className="py-2.5 px-4">Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(extData.commissionTransactions || []).map((c) => (
                <tr key={c._id}>
                  <td className="py-2 px-4 font-mono font-bold text-maroon">#{c.order?.orderNumber || '--'}</td>
                  <td className="py-2 px-4 font-semibold">{c.vendor?.kitchenName || 'Kitchen'}</td>
                  <td className="py-2 px-4 text-right font-mono">{fmt(c.foodAmountPaise)}</td>
                  <td className="py-2 px-4 text-center font-bold">{c.commissionRatePercent}%</td>
                  <td className="py-2 px-4 text-right font-mono text-amber-700 font-bold">{fmt(c.commissionAmountPaise)}</td>
                  <td className="py-2 px-4 text-right font-mono text-emerald-700 font-bold">{fmt(c.vendorSharePaise)}</td>
                  <td className="py-2 px-4 text-[10px] text-slate-500">{c.calculationBasis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export { default as PlatformFeesPanel } from './PlatformFeesPanel';

/* ============================================================================
 * MODULE 43: DELIVERY CHARGES CONFIGURATION & CONNECTED REPORTS
 * ============================================================================ */
export function DeliveryChargesPanel({ onConfigSaved }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    mode: 'FIXED',
    defaultFixedRupees: 50,
    baseDistanceKm: 2,
    perKmRupees: 10,
    partnerShareMode: 'FULL_FEE',
    partnerFixedRupees: 50,
    partnerSharePercent: 100,
    additionalAdjustmentsRupees: 0,
    reason: ''
  });
  const [stationCode, setStationCode] = useState('');
  const [stationCharge, setStationCharge] = useState(50);
  const [trainNo, setTrainNo] = useState('');
  const [trainSurcharge, setTrainSurcharge] = useState(20);

  const loadDelivery = async () => {
    try {
      const res = await api.get('/admin/finance/delivery-charges');
      const d = res?.data ?? res;
      setData(d);
      if (d?.config) {
        setForm({
          mode: d.config.mode || 'FIXED',
          defaultFixedRupees: (d.config.defaultFixedPaise ?? 5000) / 100,
          baseDistanceKm: d.config.baseDistanceKm ?? 2,
          perKmRupees: (d.config.perKmPaise ?? 1000) / 100,
          partnerShareMode: d.config.partnerShareMode || 'FULL_FEE',
          partnerFixedRupees: (d.config.partnerFixedPaise ?? 5000) / 100,
          partnerSharePercent: d.config.partnerSharePercent ?? 100,
          additionalAdjustmentsRupees: (d.config.additionalAdjustmentsPaise ?? 0) / 100,
          reason: ''
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { loadDelivery(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/admin/finance/delivery-charges', {
        ...form,
        stationCharges: data?.config?.stationCharges || [],
        trainCharges: data?.config?.trainCharges || []
      });
      loadDelivery();
      onConfigSaved?.();
      alert('Delivery charge configuration saved.');
    } catch (err) {
      alert(err?.message || 'Failed to update delivery charge rules.');
    }
  };

  const addStationRule = async () => {
    if (!stationCode.trim()) return;
    const next = [
      ...(data?.config?.stationCharges || []).filter((s) => s.stationCode !== stationCode.trim().toUpperCase()),
      { stationCode: stationCode.trim().toUpperCase(), chargePaise: Math.round(Number(stationCharge) * 100), enabled: true }
    ];
    await api.put('/admin/finance/delivery-charges', { ...form, stationCharges: next, reason: `Station charge added for ${stationCode.toUpperCase()}` });
    setStationCode('');
    loadDelivery();
  };

  const addTrainRule = async () => {
    if (!trainNo.trim()) return;
    const next = [
      ...(data?.config?.trainCharges || []).filter((t) => t.trainNumber !== trainNo.trim()),
      { trainNumber: trainNo.trim(), surchargePaise: Math.round(Number(trainSurcharge) * 100), enabled: true }
    ];
    await api.put('/admin/finance/delivery-charges', { ...form, trainCharges: next, reason: `Train surcharge added for ${trainNo}` });
    setTrainNo('');
    loadDelivery();
  };

  const orderCols = [
    { key: 'orderNumber', label: 'Order #' },
    { key: 'stationCode', label: 'Station' },
    { key: 'trainNumber', label: 'Train' },
    { key: 'vendorName', label: 'Vendor' },
    { key: 'partnerName', label: 'Delivery Partner' },
    { key: 'deliveryChargeRupees', label: 'Customer Charge' },
    { key: 'partnerEarningRupees', label: 'Partner Earning' },
    { key: 'settlementStatus', label: 'Settlement Status' }
  ];

  const mappedExport = (data?.orders || []).map((o) => ({
    ...o,
    deliveryChargeRupees: ((o.deliveryChargePaise || 0) / 100).toFixed(2),
    partnerEarningRupees: ((o.partnerEarningPaise || 0) / 100).toFixed(2)
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Charged (Paid Orders)</p>
          <p className="text-xl font-black text-slate-900 mt-1">{fmt(data?.summary?.totalChargedPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Partner Earnings Earned</p>
          <p className="text-xl font-black text-emerald-700 mt-1">{fmt(data?.summary?.totalPartnerEarnedPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Platform Margin / Diff</p>
          <p className="text-xl font-black text-blue-700 mt-1">{fmt(data?.summary?.platformMarginPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Linked Assignments</p>
          <p className="text-xl font-black text-slate-900 mt-1">{data?.assignmentsCount ?? 0} assignments</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-900 border-b pb-2 flex items-center gap-2">
          <Bike className="w-4 h-4 text-maroon" /> Delivery Charge & Partner Earning Formula
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Charging Model</label>
            <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="FIXED">Fixed Per Order</option>
              <option value="DISTANCE_BASED">Distance-Based (Base +/km)</option>
              <option value="STATION_BASED">Station-Specific Overrides</option>
              <option value="TRAIN_BASED">Train-Specific Surcharges</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Default Fixed Charge (₹)</label>
            <input type="number" min="0" value={form.defaultFixedRupees} onChange={(e) => setForm({ ...form, defaultFixedRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Base Km / Extra ₹/km</label>
            <div className="flex gap-1.5">
              <input type="number" min="0" value={form.baseDistanceKm} onChange={(e) => setForm({ ...form, baseDistanceKm: e.target.value })} className="w-1/2 px-2 py-2 rounded-xl border border-slate-300" placeholder="Km" />
              <input type="number" min="0" value={form.perKmRupees} onChange={(e) => setForm({ ...form, perKmRupees: e.target.value })} className="w-1/2 px-2 py-2 rounded-xl border border-slate-300" placeholder="₹/km" />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Partner Payout Share Mode</label>
            <select value={form.partnerShareMode} onChange={(e) => setForm({ ...form, partnerShareMode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="FULL_FEE">100% of Delivery Fee</option>
              <option value="FIXED">Fixed ₹ Payout</option>
              <option value="PERCENT">Percentage (%) of Fee</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Partner Fixed (₹) / Share (%)</label>
            <div className="flex gap-1.5">
              <input type="number" min="0" value={form.partnerFixedRupees} onChange={(e) => setForm({ ...form, partnerFixedRupees: e.target.value })} className="w-1/2 px-2 py-2 rounded-xl border border-slate-300" />
              <input type="number" min="0" max="100" value={form.partnerSharePercent} onChange={(e) => setForm({ ...form, partnerSharePercent: e.target.value })} className="w-1/2 px-2 py-2 rounded-xl border border-slate-300" />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Handling Adjustment (₹)</label>
            <input type="number" value={form.additionalAdjustmentsRupees} onChange={(e) => setForm({ ...form, additionalAdjustmentsRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div className="md:col-span-2 flex items-end gap-2">
            <input type="text" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for update..." className="flex-1 px-3 py-2 rounded-xl border border-slate-300" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-maroon text-white font-bold">Save Policy</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t text-xs">
          <div className="space-y-2">
            <p className="font-bold text-slate-700">Station-Specific Delivery Charges</p>
            <div className="flex gap-2">
              <input type="text" value={stationCode} onChange={(e) => setStationCode(e.target.value.toUpperCase())} placeholder="Station Code (e.g. BPL)" className="px-3 py-1.5 rounded-lg border border-slate-300 font-mono uppercase w-40" />
              <input type="number" min="0" value={stationCharge} onChange={(e) => setStationCharge(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 w-24" />
              <button type="button" onClick={addStationRule} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold">Set Station Fee</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(data?.config?.stationCharges || []).map((s, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-mono text-[11px]">
                  {s.stationCode}: {fmt(s.chargePaise)}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-slate-700">Train-Specific Surcharges</p>
            <div className="flex gap-2">
              <input type="text" value={trainNo} onChange={(e) => setTrainNo(e.target.value)} placeholder="Train No (e.g. 12952)" className="px-3 py-1.5 rounded-lg border border-slate-300 font-mono w-40" />
              <input type="number" min="0" value={trainSurcharge} onChange={(e) => setTrainSurcharge(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 w-24" />
              <button type="button" onClick={addTrainRule} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold">Add Train Surcharge</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(data?.config?.trainCharges || []).map((t, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[11px]">
                  {t.trainNumber}: +{fmt(t.surchargePaise)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b flex items-center justify-between">
          <h4 className="font-bold text-xs uppercase text-slate-800">Order-Wise Delivery Charges & Partner Reconciliation Report</h4>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => exportTableToCSV(mappedExport, 'Delivery_Charges_Report.csv', orderCols)} className="px-2.5 py-1 rounded border bg-white text-xs font-semibold">CSV</button>
            <button type="button" onClick={() => exportTableToExcel(mappedExport, 'Delivery_Charges_Report.xlsx', 'DeliveryCharges', orderCols)} className="px-2.5 py-1 rounded border bg-white text-xs font-semibold text-emerald-700">Excel</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-700">
              <tr>
                <th className="py-2.5 px-4">Order #</th>
                <th className="py-2.5 px-4">Station / Train</th>
                <th className="py-2.5 px-4">Vendor</th>
                <th className="py-2.5 px-4">Delivery Partner</th>
                <th className="py-2.5 px-4 text-right">Customer Fee</th>
                <th className="py-2.5 px-4 text-right">Partner Earning</th>
                <th className="py-2.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.orders || []).map((o) => (
                <tr key={o.orderId}>
                  <td className="py-2.5 px-4 font-mono font-bold text-maroon">#{o.orderNumber}</td>
                  <td className="py-2.5 px-4 font-mono">{o.stationCode} • {o.trainNumber}</td>
                  <td className="py-2.5 px-4 font-semibold">{o.vendorName}</td>
                  <td className="py-2.5 px-4 text-blue-700 font-semibold">{o.partnerName}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold">{fmt(o.deliveryChargePaise)}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-black text-emerald-700">{fmt(o.partnerEarningPaise)}</td>
                  <td className="py-2.5 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${o.settlementStatus === 'SETTLED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {o.settlementStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
