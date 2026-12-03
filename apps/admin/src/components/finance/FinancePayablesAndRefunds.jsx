import React, { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { getSocket, subscribeToRealtimeUpdates } from '../../services/socket';
import { exportTableToCSV, exportTableToExcel } from '../../utils/excelExport';
import { exportReportToPDF } from '../../utils/pdfExport';
import DeliveryPartnerProfileModal from '../DeliveryPartnerProfileModal';
import DeliveryPaymentSettlementModal from '../DeliveryPaymentSettlementModal';
import {
  Bike,
  RotateCcw,
  FileSpreadsheet,
  FileText,
  FileDown,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Plus,
  Eye,
  CreditCard,
  Save,
  Upload,
  ShieldCheck,
  X
} from 'lucide-react';

const fmt = (paise) => `₹${((Number(paise || 0)) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ============================================================================
 * MODULE 45: DELIVERY FLEET PAYABLES & SETTLEMENTS (REAL-TIME PORTAL SYNC)
 * ============================================================================ */
export function FleetPayablesPanel({ onUpdated }) {
  const [data, setData] = useState({ totals: {}, partnerLedgers: [], unpaidDeliveries: [], recentSettlements: [] });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [profilePartnerId, setProfilePartnerId] = useState(null);
  const [quickSettleItem, setQuickSettleItem] = useState(null);

  const loadFleet = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      const res = await api.get(`/admin/delivery-settlements/dashboard?${qs.toString()}`);
      setData(res?.data ?? res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { loadFleet(); }, [loadFleet]);

  useEffect(() => {
    const sync = () => loadFleet();
    const unsub = subscribeToRealtimeUpdates(sync);
    const sock = getSocket();
    if (sock) sock.on('DELIVERY_SETTLEMENT_COMPLETED', sync);
    return () => {
      if (typeof unsub === 'function') unsub();
      if (sock) sock.off('DELIVERY_SETTLEMENT_COMPLETED', sync);
    };
  }, [loadFleet]);

  const t = data?.totals || {};
  const partners = data?.partnerLedgers || [];
  const unpaid = data?.unpaidDeliveries || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Registered Partners</p>
          <p className="text-xl font-black text-slate-900 mt-1">{t.totalPartners ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Fleet Earnings</p>
          <p className="text-xl font-black text-blue-700 mt-1">{fmt(t.totalEarningsPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20">
          <p className="text-[10px] font-bold text-emerald-700 uppercase">Settled Payouts</p>
          <p className="text-xl font-black text-emerald-700 mt-1">{fmt(t.settledAmountPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/20">
          <p className="text-[10px] font-bold text-amber-700 uppercase">Pending Fleet Payables</p>
          <p className="text-xl font-black text-amber-700 mt-1">{fmt(t.pendingEarningsPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Unpaid Deliveries</p>
          <p className="text-xl font-black text-slate-900 mt-1">{t.unpaidDeliveriesCount ?? unpaid.length}</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search partner name or ID..."
            className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 outline-none"
          />
        </div>
        <button type="button" onClick={loadFleet} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Fleet Ledgers
        </button>
      </div>

      {/* Unpaid Deliveries Ready For Settlement */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
          <h4 className="font-bold text-xs uppercase text-amber-900">Unpaid / Partially Paid Deliveries ({unpaid.length})</h4>
          <span className="text-[11px] font-semibold text-amber-800">Recording a payout immediately updates Partner Portal via Socket.IO</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-[10px] font-bold uppercase text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Delivery / Order</th>
                <th className="py-2.5 px-4">Delivery Partner</th>
                <th className="py-2.5 px-4">City / PIN</th>
                <th className="py-2.5 px-4 text-right">Earned</th>
                <th className="py-2.5 px-4 text-right">Already Paid</th>
                <th className="py-2.5 px-4 text-right">Remaining Payable</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {unpaid.length === 0 ? (
                <tr><td colSpan={7} className="py-6 text-center text-slate-400">Zero pending unpaid deliveries across the fleet!</td></tr>
              ) : unpaid.map((d) => (
                <tr key={d.orderId + d.deliveryId}>
                  <td className="py-2.5 px-4">
                    <div className="font-mono font-bold text-slate-900">{d.deliveryId}</div>
                    <div className="text-[10px] text-maroon font-semibold">Order #{d.orderNumber}</div>
                  </td>
                  <td className="py-2.5 px-4 font-bold">{d.partnerName} <span className="text-[10px] text-slate-500">({d.partnerId})</span></td>
                  <td className="py-2.5 px-4 font-mono">{d.city || d.pincode || d.locality || 'Local'}</td>
                  <td className="py-2.5 px-4 text-right font-mono">{fmt(d.partnerEarningPaise)}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-700">{fmt(d.paidAmountPaise)}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-black text-amber-700">{fmt(d.remainingPayablePaise)}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setQuickSettleItem(d)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                    >
                      <CreditCard className="w-3 h-3" /> Settle Payment
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Partner-Wise Fleet Balance Directory */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b font-bold text-xs uppercase text-slate-800">
          Partner-Wise Fleet Balances & History ({partners.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-700">
              <tr>
                <th className="py-2.5 px-4">Partner</th>
                <th className="py-2.5 px-4 text-center">Deliveries</th>
                <th className="py-2.5 px-4 text-right">Total Earnings</th>
                <th className="py-2.5 px-4 text-right">Settled</th>
                <th className="py-2.5 px-4 text-right">Pending Payable</th>
                <th className="py-2.5 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {partners.map((row) => {
                const p = row.partner || {};
                const s = row.lifetimeSummary || {};
                return (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900">{p.fullName}</div>
                      <div className="text-[10px] text-slate-500">{p.partnerId} • Bank: {p.bankDetails?.bankName || 'N/A'}</div>
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold">{s.completedDeliveries ?? 0}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{fmt(s.totalEarningsPaise)}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-emerald-700 font-bold">{fmt(s.settledAmountPaise)}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-amber-700 font-black">{fmt(s.pendingEarningsPaise)}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setProfilePartnerId(p._id)}
                        className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> History & Bank
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {profilePartnerId && (
        <DeliveryPartnerProfileModal
          partnerId={profilePartnerId}
          initialTab="financials"
          availablePartners={partners.map((r) => r.partner)}
          onClose={() => { setProfilePartnerId(null); loadFleet(); }}
          onOpenKyc={() => setProfilePartnerId(null)}
        />
      )}

      {quickSettleItem && (
        <DeliveryPaymentSettlementModal
          partnerId={quickSettleItem.partnerMongoId}
          orderId={quickSettleItem.orderId}
          initialDelivery={quickSettleItem}
          partnerName={quickSettleItem.partnerName}
          onClose={() => setQuickSettleItem(null)}
          onSuccess={() => {
            setQuickSettleItem(null);
            loadFleet();
            onUpdated?.();
          }}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * MODULE 46: END-TO-END REFUND MANAGEMENT WORKFLOW
 * ============================================================================ */
export function RefundManagementPanel({ onUpdated }) {
  const [data, setData] = useState({ refunds: [], eligibleOrders: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [newReq, setNewReq] = useState({ orderId: '', refundType: 'FULL', amountRupees: '', reason: '' });
  const [submittingReq, setSubmittingReq] = useState(false);

  const [approvingRefund, setApprovingRefund] = useState(null);
  const [approveRef, setApproveRef] = useState('');
  const [approveNotes, setApproveNotes] = useState('');
  const [approveProofBase64, setApproveProofBase64] = useState('');
  const [approveProofName, setApproveProofName] = useState('');
  const [processingApprove, setProcessingApprove] = useState(false);

  const loadRefunds = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status });
      if (search.trim()) qs.set('search', search.trim());
      const res = await api.get(`/admin/finance/refunds?${qs.toString()}`);
      setData(res?.data ?? res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => { loadRefunds(); }, [loadRefunds]);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!newReq.orderId || !newReq.reason.trim()) return;
    setSubmittingReq(true);
    try {
      await api.post('/admin/finance/refunds', newReq);
      setNewReq({ orderId: '', refundType: 'FULL', amountRupees: '', reason: '' });
      loadRefunds();
      onUpdated?.();
    } catch (err) {
      alert(err?.message || 'Unable to create refund request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleProofFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApproveProofName(file.name);
    const reader = new FileReader();
    reader.onload = () => setApproveProofBase64(reader.result);
    reader.readAsDataURL(file);
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!approvingRefund || !approveRef.trim()) return;
    setProcessingApprove(true);
    try {
      await api.put(`/admin/finance/refunds/${approvingRefund._id}/approve`, {
        refundReference: approveRef.trim(),
        refundProofBase64: approveProofBase64,
        refundProofName: approveProofName,
        notes: approveNotes
      });
      setApprovingRefund(null);
      setApproveRef('');
      setApproveNotes('');
      setApproveProofBase64('');
      setApproveProofName('');
      loadRefunds();
      onUpdated?.();
    } catch (err) {
      alert(err?.message || 'Failed to approve refund.');
    } finally {
      setProcessingApprove(false);
    }
  };

  const handleReject = async (refund) => {
    const reason = window.prompt(`Enter rejection reason for refund ${refund.refundId || refund._id}:`);
    if (!reason || !reason.trim()) return;
    try {
      await api.put(`/admin/finance/refunds/${refund._id}/reject`, { rejectionReason: reason.trim() });
      loadRefunds();
      onUpdated?.();
    } catch (err) {
      alert(err?.message || 'Failed to reject refund.');
    }
  };

  const s = data?.summary || {};
  const eligible = data?.eligibleOrders || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Refund Claims</p>
          <p className="text-xl font-black text-slate-900 mt-1">{s.totalCount ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200">
          <p className="text-[10px] font-bold text-amber-700 uppercase">Pending Approval</p>
          <p className="text-xl font-black text-amber-700 mt-1">{s.pendingCount ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200">
          <p className="text-[10px] font-bold text-emerald-700 uppercase">Processed Refunds</p>
          <p className="text-xl font-black text-emerald-700 mt-1">{s.processedCount ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-rose-200">
          <p className="text-[10px] font-bold text-rose-700 uppercase">Total Refunded Value</p>
          <p className="text-xl font-black text-rose-700 mt-1">{fmt(s.totalRefundedPaise)}</p>
        </div>
      </div>

      {/* Initiate Verified Refund Request */}
      <form onSubmit={handleCreateRequest} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="font-bold text-sm text-slate-900 border-b pb-2 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-rose-600" /> Initiate Full / Partial Refund Request (Duplicate-Protected)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 text-xs items-end">
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Eligible Paid Order</label>
            <select value={newReq.orderId} onChange={(e) => setNewReq({ ...newReq, orderId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" required>
              <option value="">Select Order...</option>
              {eligible.map((o) => (
                <option key={o._id} value={o._id}>
                  #{o.orderNumber} — {o.customerName} (Max: ₹{(o.remainingRefundablePaise / 100).toFixed(2)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Refund Type</label>
            <select value={newReq.refundType} onChange={(e) => setNewReq({ ...newReq, refundType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="FULL">Full Refund</option>
              <option value="PARTIAL">Partial Refund</option>
            </select>
          </div>
          {newReq.refundType === 'PARTIAL' && (
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Partial Amount (₹)</label>
              <input type="number" step="0.01" min="1" value={newReq.amountRupees} onChange={(e) => setNewReq({ ...newReq, amountRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" required />
            </div>
          )}
          <div className={newReq.refundType === 'PARTIAL' ? 'md:col-span-1' : 'md:col-span-2'}>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Reason</label>
            <input type="text" value={newReq.reason} onChange={(e) => setNewReq({ ...newReq, reason: e.target.value })} placeholder="Order delayed / item quality issue" className="w-full px-3 py-2 rounded-xl border border-slate-300" required />
          </div>
          <button type="submit" disabled={submittingReq} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center justify-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Create Request
          </button>
        </div>
      </form>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search refund ID, order, customer..." className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 outline-none" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="ALL">All Refund Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="PROCESSED">Processed</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <button type="button" onClick={loadRefunds} className="px-3 py-1.5 rounded-lg border bg-white text-xs font-bold inline-flex items-center gap-1">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-700">
              <tr>
                <th className="py-3 px-4">Refund ID & Order</th>
                <th className="py-3 px-4">Customer & Reason</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Gateway / Ref</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.refunds || []).length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-400">Zero refund claims recorded.</td></tr>
              ) : data.refunds.map((r) => (
                <tr key={r._id}>
                  <td className="py-3 px-4">
                    <div className="font-mono font-bold text-slate-900">{r.refundId || r._id}</div>
                    <div className="text-[10px] text-maroon font-bold">Order #{r.orderNumber || r.order?.orderNumber || '--'}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{r.customer?.name || 'Passenger'}</div>
                    <div className="text-[11px] text-slate-500">{r.reason}</div>
                  </td>
                  <td className="py-3 px-4 font-bold">{r.refundType || 'FULL'}</td>
                  <td className="py-3 px-4 text-right font-mono font-black text-rose-700">{fmt(r.amountPaise)}</td>
                  <td className="py-3 px-4 font-mono text-[11px]">{r.refundReference || r.gatewayRefundId || '--'}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.status === 'PROCESSED' ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'REJECTED' ? 'bg-slate-200 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    {r.status === 'PENDING' && (
                      <>
                        <button type="button" onClick={() => setApprovingRefund(r)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Approve & Pay
                        </button>
                        <button type="button" onClick={() => handleReject(r)} className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold hover:bg-rose-200 inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      </>
                    )}
                    {r.refundProofUrl && (
                      <a href={r.refundProofUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold">Proof</a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {approvingRefund && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleApproveSubmit} className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h4 className="font-bold text-slate-900">Approve & Post Refund to Ledger</h4>
                <p className="text-xs text-slate-500">{approvingRefund.refundId} • {fmt(approvingRefund.amountPaise)}</p>
              </div>
              <button type="button" onClick={() => setApprovingRefund(null)} className="p-1 rounded hover:bg-slate-100"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Bank / Gateway Refund Reference ID *</label>
                <input type="text" value={approveRef} onChange={(e) => setApproveRef(e.target.value)} placeholder="rfnd_RZP987654" className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" required />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Upload Refund Receipt / Proof (Optional)</label>
                <input type="file" accept="image/*,.pdf" onChange={handleProofFile} className="w-full text-xs" />
                {approveProofName && <p className="text-[11px] text-emerald-700 mt-1">Attached: {approveProofName}</p>}
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Notes</label>
                <input type="text" value={approveNotes} onChange={(e) => setApproveNotes(e.target.value)} placeholder="Reversal note..." className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setApprovingRefund(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={processingApprove} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                {processingApprove ? 'Posting...' : 'Confirm & Broadcast Refund'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * MODULE 47: GST & TAX MANAGEMENT
 * ============================================================================ */
export function GstTaxManagementPanel({ onUpdated }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    gstEnabled: false,
    gstinNumber: '',
    stateCode: '',
    foodGstPercent: 0,
    platformFeeGstPercent: 0,
    commissionGstPercent: 0,
    deliveryGstPercent: 0,
    taxBasis: 'EXCLUSIVE',
    sacCode: '998315',
    reason: ''
  });

  const loadTax = async () => {
    try {
      const res = await api.get('/admin/finance/tax');
      const d = res?.data ?? res;
      setData(d);
      if (d?.config) {
        setForm({
          gstEnabled: Boolean(d.config.gstEnabled),
          gstinNumber: d.config.gstinNumber || '',
          stateCode: d.config.stateCode || '',
          foodGstPercent: d.config.foodGstPercent ?? 0,
          platformFeeGstPercent: d.config.platformFeeGstPercent ?? 0,
          commissionGstPercent: d.config.commissionGstPercent ?? 0,
          deliveryGstPercent: d.config.deliveryGstPercent ?? 0,
          taxBasis: d.config.taxBasis || 'EXCLUSIVE',
          sacCode: d.config.sacCode || '998315',
          reason: ''
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { loadTax(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/admin/finance/tax', form);
      loadTax();
      onUpdated?.();
      alert('GST & Tax settings updated cleanly for future transactions.');
    } catch (err) {
      alert(err?.message || 'Failed to update GST settings.');
    }
  };

  const s = data?.summary || {};
  const vCols = [
    { key: 'kitchenName', label: 'Kitchen Vendor' },
    { key: 'ordersCount', label: 'Orders' },
    { key: 'foodSalesRupees', label: 'Food Sales (Rs)' },
    { key: 'commissionRupees', label: 'Commission Base (Rs)' },
    { key: 'taxCollectedRupees', label: 'GST Collected (Rs)' }
  ];
  const vRows = (data?.vendorTaxSummary || []).map((v) => ({
    ...v,
    foodSalesRupees: ((v.foodSalesPaise || 0) / 100).toFixed(2),
    commissionRupees: ((v.commissionPaise || 0) / 100).toFixed(2),
    taxCollectedRupees: ((v.taxCollectedPaise || 0) / 100).toFixed(2)
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">GST Status</p>
          <p className={`text-xl font-black mt-1 ${form.gstEnabled ? 'text-emerald-700' : 'text-slate-700'}`}>
            {form.gstEnabled ? 'ACTIVE (TAXABLE)' : 'ZERO / EXEMPT (0%)'}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Output GST Collected</p>
          <p className="text-xl font-black text-maroon mt-1">{fmt(s.totalTaxCollectedPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Taxable Services Base</p>
          <p className="text-xl font-black text-slate-900 mt-1">{fmt(s.totalTaxableBasePaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Audited Paid Orders</p>
          <p className="text-xl font-black text-slate-900 mt-1">{s.ordersCount ?? 0}</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="font-bold text-sm text-slate-900">Configurable GST & Tax Applicability Engine</h3>
          <span className="text-[11px] text-slate-500">Never hardcoded — reflects configured rates only</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Apply GST</label>
            <select value={form.gstEnabled ? 'YES' : 'NO'} onChange={(e) => setForm({ ...form, gstEnabled: e.target.value === 'YES' })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="NO">Disabled (0%)</option>
              <option value="YES">Enabled (Configured Rates)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">GSTIN Number</label>
            <input type="text" value={form.gstinNumber} onChange={(e) => setForm({ ...form, gstinNumber: e.target.value.toUpperCase() })} placeholder="27AAACJ1234A1Z5" className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono uppercase" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Food GST (%)</label>
            <input type="number" step="0.5" min="0" max="28" value={form.foodGstPercent} onChange={(e) => setForm({ ...form, foodGstPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Platform Fee GST (%)</label>
            <input type="number" step="0.5" min="0" max="28" value={form.platformFeeGstPercent} onChange={(e) => setForm({ ...form, platformFeeGstPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Commission GST (%)</label>
            <input type="number" step="0.5" min="0" max="28" value={form.commissionGstPercent} onChange={(e) => setForm({ ...form, commissionGstPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Delivery GST (%)</label>
            <input type="number" step="0.5" min="0" max="28" value={form.deliveryGstPercent} onChange={(e) => setForm({ ...form, deliveryGstPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">SAC Code</label>
            <input type="text" value={form.sacCode} onChange={(e) => setForm({ ...form, sacCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Reason for Tax Update</label>
            <input type="text" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Compliance / tariff update" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full px-4 py-2 rounded-xl bg-maroon text-white font-bold flex items-center justify-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save Tax Rules
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase text-slate-800">Vendor-Wise Tax Report</h4>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => exportTableToCSV(vRows, 'GST_Vendor_Tax_Report.csv', vCols)} className="px-2 py-1 rounded border bg-white text-xs font-semibold">CSV</button>
              <button type="button" onClick={() => exportTableToExcel(vRows, 'GST_Vendor_Tax_Report.xlsx', 'VendorTax', vCols)} className="px-2 py-1 rounded border bg-white text-xs font-semibold text-emerald-700">Excel</button>
              <button
                type="button"
                onClick={() => exportReportToPDF({ reportTitle: 'Vendor-Wise GST & Tax Schedule', columns: vCols, rows: vRows, filename: 'GST_Vendor_Tax_Report.pdf' })}
                className="px-2 py-1 rounded border bg-white text-xs font-semibold text-blue-700"
              >
                PDF
              </button>
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase">
              <tr>
                <th className="py-2.5 px-4">Kitchen</th>
                <th className="py-2.5 px-4 text-center">Orders</th>
                <th className="py-2.5 px-4 text-right">Food Sales</th>
                <th className="py-2.5 px-4 text-right">GST Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.vendorTaxSummary || []).map((v) => (
                <tr key={v.vendorId}>
                  <td className="py-2 px-4 font-bold">{v.kitchenName}</td>
                  <td className="py-2 px-4 text-center">{v.ordersCount}</td>
                  <td className="py-2 px-4 text-right font-mono">{fmt(v.foodSalesPaise)}</td>
                  <td className="py-2 px-4 text-right font-mono font-bold text-maroon">{fmt(v.taxCollectedPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b font-bold text-xs uppercase text-slate-800">
            Monthly & Annual Tax Filing Summary
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase">
              <tr>
                <th className="py-2.5 px-4">Period</th>
                <th className="py-2.5 px-4 text-center">Orders</th>
                <th className="py-2.5 px-4 text-right">Taxable Service Base</th>
                <th className="py-2.5 px-4 text-right">Output GST</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.monthlySummary || []).map((m) => (
                <tr key={m.period}>
                  <td className="py-2 px-4 font-mono font-bold">{m.period}</td>
                  <td className="py-2 px-4 text-center">{m.ordersCount}</td>
                  <td className="py-2 px-4 text-right font-mono">{fmt(m.taxableBasePaise)}</td>
                  <td className="py-2 px-4 text-right font-mono font-bold text-emerald-700">{fmt(m.taxCollectedPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
