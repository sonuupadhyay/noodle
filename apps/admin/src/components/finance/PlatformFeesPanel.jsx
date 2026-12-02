import React, { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { getSocket, subscribeToRealtimeUpdates } from '../../services/socket';
import ThreeDChart from '../ThreeDChart';
import { exportTableToCSV, exportTableToExcel } from '../../utils/excelExport';
import {
  Layers,
  Save,
  Plus,
  Edit2,
  Trash2,
  Power,
  Eye,
  X,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  History,
  ShieldCheck
} from 'lucide-react';

const fmt = (paise) => `₹${((Number(paise || 0)) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PlatformFeesPanel({ onConfigSaved }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [granularity, setGranularity] = useState('daily');

  // Global Platform Fee Form State
  const [form, setForm] = useState({
    mode: 'FIXED',
    fixedRupees: 0,
    percentRate: 0,
    effectiveDate: new Date().toISOString().slice(0, 10),
    minOrderRupeesForFee: 0,
    waiveAboveOrderRupees: 0,
    gstApplicable: false,
    gstPercent: 0,
    auditReason: ''
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Vendor Override Form & Edit Modal
  const [vendorForm, setVendorForm] = useState({
    vendorId: '',
    mode: 'FIXED',
    fixedRupees: 0,
    percentRate: 0,
    effectiveDate: new Date().toISOString().slice(0, 10),
    effectiveUntil: '',
    reason: ''
  });
  const [editingOverride, setEditingOverride] = useState(null);

  // Filters for Fee Transactions Table
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [subTab, setSubTab] = useState('transactions'); // 'transactions' | 'history' | 'audit'
  const [inspectTx, setInspectTx] = useState(null);

  const flash = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4500);
  };

  const loadFees = useCallback(async (syncForm = true) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ mode: modeFilter, status: statusFilter, source: sourceFilter });
      if (search.trim()) qs.set('search', search.trim());
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);

      const res = await api.get(`/admin/finance/platform-fees?${qs.toString()}`);
      const d = res?.data ?? res;
      setData(d);
      if (syncForm && d?.config) {
        setForm({
          mode: d.config.mode || 'FIXED',
          fixedRupees: (d.config.fixedPaise ?? 0) / 100,
          percentRate: d.config.percentRate ?? 0,
          effectiveDate: d.config.effectiveDate ? new Date(d.config.effectiveDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          minOrderRupeesForFee: (d.config.minOrderPaiseForFee ?? 0) / 100,
          waiveAboveOrderRupees: (d.config.waiveAboveOrderPaise ?? 0) / 100,
          gstApplicable: Boolean(d.config.gstApplicable),
          gstPercent: d.config.gstPercent ?? 0,
          auditReason: ''
        });
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load Platform Fee dashboard.');
    } finally {
      setLoading(false);
    }
  }, [search, modeFilter, statusFilter, sourceFilter, startDate, endDate]);

  useEffect(() => {
    loadFees(true);
  }, []);

  useEffect(() => {
    loadFees(false);
  }, [search, modeFilter, statusFilter, sourceFilter, startDate, endDate]);

  // Real-time Socket.IO Sync
  useEffect(() => {
    const sync = () => loadFees(true);
    const unsub = subscribeToRealtimeUpdates(sync);
    const sock = getSocket();
    if (sock) {
      sock.on('platformFee:updated', sync);
      sock.on('platformFee:overrideUpdated', sync);
      sock.on('platformFee:transactionCreated', sync);
      sock.on('platformFee:refundAdjusted', sync);
    }
    return () => {
      if (typeof unsub === 'function') unsub();
      if (sock) {
        sock.off('platformFee:updated', sync);
        sock.off('platformFee:overrideUpdated', sync);
        sock.off('platformFee:transactionCreated', sync);
        sock.off('platformFee:refundAdjusted', sync);
      }
    };
  }, [loadFees]);

  const handleConfirmSaveGlobal = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await api.put('/admin/finance/platform-fees', form);
      setShowConfirmModal(false);
      flash('Global Platform Fee configuration saved and broadcast across Admin, Vendor & Customer portals.');
      await loadFees(true);
      onConfigSaved?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update platform fee rules.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddVendorOverride = async (e) => {
    e.preventDefault();
    if (!vendorForm.vendorId) return;
    setErrorMsg('');
    try {
      await api.post('/admin/finance/platform-fees/vendor', vendorForm);
      setVendorForm({
        vendorId: '',
        mode: 'FIXED',
        fixedRupees: 0,
        percentRate: 0,
        effectiveDate: new Date().toISOString().slice(0, 10),
        effectiveUntil: '',
        reason: ''
      });
      flash('Vendor-specific Platform Fee override created and synchronized.');
      loadFees(false);
      onConfigSaved?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to add vendor override.');
    }
  };

  const handleSaveEditOverride = async (e) => {
    e.preventDefault();
    if (!editingOverride) return;
    try {
      await api.put(`/admin/finance/platform-fees/vendor/${editingOverride._id}`, {
        mode: editingOverride.mode,
        fixedRupees: editingOverride.fixedRupees,
        percentRate: editingOverride.percentRate,
        effectiveDate: editingOverride.effectiveDate,
        effectiveUntil: editingOverride.effectiveUntil,
        isActive: editingOverride.isActive,
        reason: editingOverride.reason
      });
      setEditingOverride(null);
      flash('Vendor override updated cleanly.');
      loadFees(false);
      onConfigSaved?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update override.');
    }
  };

  const handleToggleOverride = async (overrideId) => {
    try {
      await api.patch(`/admin/finance/platform-fees/vendor/${overrideId}/toggle`);
      flash('Vendor override status updated.');
      loadFees(false);
      onConfigSaved?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to toggle override status.');
    }
  };

  const handleDeleteOverride = async (ov) => {
    if (!window.confirm(`Delete Platform Fee override for "${ov.vendorName}"? Future orders will use global rules.`)) return;
    try {
      await api.delete(`/admin/finance/platform-fees/vendor/${ov._id}`);
      flash(`Removed override for ${ov.vendorName}.`);
      loadFees(false);
      onConfigSaved?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete override.');
    }
  };

  const s = data?.summary || {};
  const activeCfg = data?.config || {};
  const overrides = data?.vendorOverrides || [];
  const txs = data?.transactions || [];
  const analyticsSeries = data?.analytics?.[granularity] || [];

  const exportCols = [
    { key: 'transactionId', label: 'Fee Txn ID' },
    { key: 'orderNumber', label: 'Order #' },
    { key: 'vendorName', label: 'Vendor' },
    { key: 'appliedSource', label: 'Rule Source' },
    { key: 'appliedMode', label: 'Mode' },
    { key: 'orderValueRupees', label: 'Order Value (Rs)' },
    { key: 'platformFeeRupees', label: 'Platform Fee (Rs)' },
    { key: 'gstRupees', label: 'Fee GST (Rs)' },
    { key: 'finalFeeRupees', label: 'Final Fee (Rs)' },
    { key: 'refundAdjustedRupees', label: 'Refund Reversal (Rs)' },
    { key: 'netFeeRupees', label: 'Net Fee (Rs)' },
    { key: 'status', label: 'Status' },
    { key: 'calculatedAt', label: 'Timestamp' }
  ];

  const mappedExport = txs.map((t) => ({
    transactionId: t.transactionId,
    orderNumber: t.orderNumber,
    vendorName: t.vendor?.kitchenName || 'Kitchen',
    appliedSource: t.appliedSource,
    appliedMode: t.appliedMode,
    orderValueRupees: ((t.originalOrderValuePaise || 0) / 100).toFixed(2),
    platformFeeRupees: ((t.platformFeePaise || 0) / 100).toFixed(2),
    gstRupees: ((t.gstAmountPaise || 0) / 100).toFixed(2),
    finalFeeRupees: ((t.finalFeePaise || 0) / 100).toFixed(2),
    refundAdjustedRupees: (((t.refundAdjustedPaise || 0) + (t.refundGstAdjustedPaise || 0)) / 100).toFixed(2),
    netFeeRupees: ((t.netFeePaise ?? t.finalFeePaise ?? 0) / 100).toFixed(2),
    status: t.status,
    calculatedAt: new Date(t.calculatedAt || t.createdAt).toLocaleString('en-IN')
  }));

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 4 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Platform Fees Collected</p>
          <p className="text-xl font-black text-maroon mt-1">{fmt(s.collectedTotalPaise)}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{s.ordersCount ?? 0} eligible transactions ({s.waivedCount ?? 0} waived)</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Active Fee Mode (v{activeCfg.version || 1})</p>
          <p className="text-xl font-black text-slate-900 mt-1">
            {activeCfg.mode || 'FIXED'} ({fmt(activeCfg.fixedPaise)} / {activeCfg.percentRate || 0}%)
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {activeCfg.waiveAboveOrderPaise > 0 ? `Waived ≥ ${fmt(activeCfg.waiveAboveOrderPaise)}` : 'No order waiver threshold'}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">GST On Platform Fee</p>
          <p className={`text-xl font-black mt-1 ${activeCfg.gstApplicable ? 'text-emerald-700' : 'text-slate-700'}`}>
            {activeCfg.gstApplicable ? `${activeCfg.gstPercent}% Enabled` : 'Disabled (0%)'}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">GST collected: {fmt(s.gstTotalPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20">
          <p className="text-[10px] font-bold text-emerald-700 uppercase">Net Fees After Refunds</p>
          <p className="text-xl font-black text-emerald-800 mt-1">{fmt(s.netTotalPaise)}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Refund reversals: {fmt(s.refundAdjustedTotalPaise)}</p>
        </div>
      </div>

      {/* Global Platform Fee Configuration Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setShowConfirmModal(true);
        }}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-maroon" /> Dynamic Platform Fee & Customer Threshold Rules
          </h3>
          <span className="text-[11px] font-semibold text-slate-500">
            Updates apply immediately to new orders; historical order snapshots stay untouched.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Fee Calculation Mode</label>
            <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="FIXED">Fixed Amount (₹)</option>
              <option value="PERCENTAGE">Percentage of Order Value (%)</option>
              <option value="HYBRID">Hybrid (Fixed + %)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Fixed Fee (₹)</label>
            <input type="number" step="0.01" min="0" value={form.fixedRupees} onChange={(e) => setForm({ ...form, fixedRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Percentage Rate (%)</label>
            <input type="number" step="0.5" min="0" max="100" value={form.percentRate} onChange={(e) => setForm({ ...form, percentRate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Effective Date</label>
            <input type="date" value={form.effectiveDate} onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Waive Fee Above Order (₹, 0=Never)</label>
            <input type="number" min="0" value={form.waiveAboveOrderRupees} onChange={(e) => setForm({ ...form, waiveAboveOrderRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Apply GST on Fee?</label>
            <select value={form.gstApplicable ? 'YES' : 'NO'} onChange={(e) => setForm({ ...form, gstApplicable: e.target.value === 'YES' })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="NO">No GST</option>
              <option value="YES">Apply GST</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Fee GST Rate (%)</label>
            <input type="number" step="0.5" min="0" max="28" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Audit Reason</label>
            <input type="text" value={form.auditReason} onChange={(e) => setForm({ ...form, auditReason: e.target.value })} placeholder="Reason for policy change" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
        </div>

        <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-maroon text-white text-xs font-bold hover:bg-red-900 inline-flex items-center gap-1.5 shadow-xs">
          <Save className="w-3.5 h-3.5" /> Save Platform Fee Rules
        </button>
      </form>

      {/* Vendor-Specific Platform Fee Overrides CRUD */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div>
            <h4 className="font-bold text-xs uppercase text-slate-800">Vendor-Specific Platform Fee Overrides ({overrides.length})</h4>
            <p className="text-[11px] text-slate-500">Active vendor overrides take priority over global platform fee settings.</p>
          </div>
        </div>

        <form onSubmit={handleAddVendorOverride} className="grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs items-end">
          <div className="md:col-span-2">
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Registered Vendor</label>
            <select value={vendorForm.vendorId} onChange={(e) => setVendorForm({ ...vendorForm, vendorId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" required>
              <option value="">Select Vendor...</option>
              {(data?.vendors || []).map((v) => (
                <option key={v._id} value={v._id}>{v.kitchenName} ({v.status})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Mode</label>
            <select value={vendorForm.mode} onChange={(e) => setVendorForm({ ...vendorForm, mode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option value="FIXED">Fixed</option>
              <option value="PERCENTAGE">Percentage</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Fixed ₹</label>
            <input type="number" step="0.01" min="0" value={vendorForm.fixedRupees} onChange={(e) => setVendorForm({ ...vendorForm, fixedRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 uppercase text-[10px] mb-1">Rate %</label>
            <input type="number" step="0.5" min="0" max="100" value={vendorForm.percentRate} onChange={(e) => setVendorForm({ ...vendorForm, percentRate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Override
          </button>
        </form>

        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-[10px] font-bold uppercase text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Vendor Kitchen</th>
                <th className="py-2.5 px-4">Mode</th>
                <th className="py-2.5 px-4">Configured Fee</th>
                <th className="py-2.5 px-4">Effective Date</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {overrides.length === 0 ? (
                <tr><td colSpan={6} className="py-5 text-center text-slate-400">No vendor-specific platform fee overrides configured.</td></tr>
              ) : overrides.map((ov) => (
                <tr key={ov._id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-bold text-slate-900">
                    <div>{ov.vendorName}</div>
                    {ov.reason && <div className="text-[10px] text-slate-500">{ov.reason}</div>}
                  </td>
                  <td className="py-2.5 px-4 font-semibold">{ov.mode}</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-maroon">
                    {ov.mode === 'PERCENTAGE' ? `${ov.percentRate}%` : ov.mode === 'HYBRID' ? `${fmt(ov.fixedPaise)} + ${ov.percentRate}%` : fmt(ov.fixedPaise)}
                  </td>
                  <td className="py-2.5 px-4 font-mono">{ov.effectiveDate ? new Date(ov.effectiveDate).toLocaleDateString('en-IN') : '--'}</td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ov.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {ov.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditingOverride({
                        ...ov,
                        fixedRupees: (ov.fixedPaise || 0) / 100,
                        effectiveDate: ov.effectiveDate ? new Date(ov.effectiveDate).toISOString().slice(0, 10) : '',
                        effectiveUntil: ov.effectiveUntil ? new Date(ov.effectiveUntil).toISOString().slice(0, 10) : ''
                      })}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleOverride(ov._id)}
                      className={`px-2 py-1 rounded font-bold inline-flex items-center gap-1 ${ov.isActive ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'}`}
                    >
                      <Power className="w-3 h-3" /> {ov.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOverride(ov)}
                      className="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily / Weekly / Monthly Platform Fee Collection Analytics */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-slate-900">Platform Fee & Fee GST Collection Analytics</h4>
            <p className="text-xs text-slate-500">Live time-series derived strictly from immutable order fee snapshots.</p>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
            {['daily', 'weekly', 'monthly'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`px-3 py-1 rounded-md text-xs font-bold capitalize ${granularity === g ? 'bg-maroon text-white' : 'text-slate-600'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <ThreeDChart
          type="3d-column"
          title={`Platform Fee vs Fee GST (${granularity.toUpperCase()})`}
          data={analyticsSeries}
          series={[
            { key: 'feeRupees', name: 'Platform Fee (₹)', color: '#991b1b' },
            { key: 'gstRupees', name: 'GST on Fee (₹)', color: '#1d4ed8' }
          ]}
          valuePrefix="₹"
          height={270}
        />
      </div>

      {/* Sub-Tabs: Fee Transactions / Config History / Audit Trail */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {[
              { id: 'transactions', label: `Fee Transactions (${txs.length})` },
              { id: 'history', label: `Config Version History (${data?.configHistory?.length || 0})` },
              { id: 'audit', label: `Audit Logs (${data?.auditLogs?.length || 0})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${subTab === t.id ? 'bg-maroon text-white' : 'bg-white border text-slate-700'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'transactions' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, vendor, ID..." className="pl-7 pr-2.5 py-1 rounded-lg border border-slate-300 text-xs w-44 outline-none" />
              </div>
              <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="px-2 py-1 rounded-lg border text-xs bg-white">
                <option value="ALL">All Sources</option>
                <option value="GLOBAL_CONFIG">Global Rule</option>
                <option value="VENDOR_OVERRIDE">Vendor Override</option>
                <option value="WAIVED">Threshold Waived</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2 py-1 rounded-lg border text-xs bg-white">
                <option value="ALL">All Statuses</option>
                <option value="CAPTURED">Captured</option>
                <option value="WAIVED">Waived</option>
                <option value="PARTIALLY_REFUNDED">Partial Refund</option>
                <option value="REFUNDED">Refunded</option>
              </select>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2 py-1 rounded-lg border text-xs" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2 py-1 rounded-lg border text-xs" />
              <button type="button" onClick={() => loadFees(false)} className="px-2.5 py-1 rounded-lg border bg-white text-xs font-bold inline-flex items-center gap-1">
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button type="button" onClick={() => exportTableToCSV(mappedExport, 'Platform_Fee_Transactions.csv', exportCols)} className="px-2.5 py-1 rounded-lg border bg-white text-xs font-semibold inline-flex items-center gap-1">
                <FileText className="w-3 h-3" /> CSV
              </button>
              <button type="button" onClick={() => exportTableToExcel(mappedExport, 'Platform_Fee_Transactions.xlsx', 'PlatformFees', exportCols)} className="px-2.5 py-1 rounded-lg border bg-white text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                <FileSpreadsheet className="w-3 h-3" /> Excel
              </button>
            </div>
          )}
        </div>

        {subTab === 'transactions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-700">
                <tr>
                  <th className="py-2.5 px-4">Fee Txn & Order</th>
                  <th className="py-2.5 px-4">Vendor</th>
                  <th className="py-2.5 px-4">Applied Rule</th>
                  <th className="py-2.5 px-4 text-right">Order Value</th>
                  <th className="py-2.5 px-4 text-right">Fee + GST</th>
                  <th className="py-2.5 px-4 text-right">Net Fee</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {txs.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-slate-400">No platform fee transactions match these filters.</td></tr>
                ) : txs.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <div className="font-mono font-bold text-slate-900">{tx.transactionId}</div>
                      <div className="text-[10px] text-maroon font-bold">#{tx.orderNumber} • {new Date(tx.calculatedAt || tx.createdAt).toLocaleString('en-IN')}</div>
                    </td>
                    <td className="py-2.5 px-4 font-semibold">{tx.vendor?.kitchenName || 'Kitchen'}</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold">{tx.appliedSource}</span>
                      <div className="text-[10px] text-slate-500">v{tx.configVersion} • {tx.appliedMode}</div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono">{fmt(tx.originalOrderValuePaise)}</td>
                    <td className="py-2.5 px-4 text-right font-mono">
                      <div>{fmt(tx.platformFeePaise)}</div>
                      {tx.gstAmountPaise > 0 && <div className="text-[10px] text-blue-700">+{fmt(tx.gstAmountPaise)} GST</div>}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-black text-emerald-700">{fmt(tx.netFeePaise ?? tx.finalFeePaise)}</td>
                    <td className="py-2.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.status === 'CAPTURED' ? 'bg-emerald-100 text-emerald-800'
                          : tx.status === 'WAIVED' ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button type="button" onClick={() => setInspectTx(tx)} className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" /> Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'history' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="py-2.5 px-4">Version & Date</th>
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">Fixed / %</th>
                  <th className="py-2.5 px-4">Waive ≥</th>
                  <th className="py-2.5 px-4">GST</th>
                  <th className="py-2.5 px-4">State</th>
                  <th className="py-2.5 px-4">Reason & Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(data?.configHistory || []).map((h) => (
                  <tr key={h._id}>
                    <td className="py-2 px-4 font-mono">
                      <strong>v{h.version}</strong> • {new Date(h.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2 px-4 font-bold">{h.mode}</td>
                    <td className="py-2 px-4 font-mono">{fmt(h.fixedPaise)} / {h.percentRate}%</td>
                    <td className="py-2 px-4 font-mono">{h.waiveAboveOrderPaise > 0 ? fmt(h.waiveAboveOrderPaise) : 'None'}</td>
                    <td className="py-2 px-4">{h.gstApplicable ? `${h.gstPercent}%` : 'Off'}</td>
                    <td className="py-2 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${h.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                        {h.isActive ? 'ACTIVE' : 'SUPERSEDED'}
                      </span>
                    </td>
                    <td className="py-2 px-4">{h.auditReason} ({h.updatedByName})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'audit' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Entity</th>
                  <th className="py-2.5 px-4">Admin</th>
                  <th className="py-2.5 px-4">Reason / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(data?.auditLogs || []).map((log) => (
                  <tr key={log._id}>
                    <td className="py-2 px-4 font-mono text-[11px]">{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-4 font-bold text-maroon">{log.action}</td>
                    <td className="py-2 px-4 font-mono">{log.entityType} ({String(log.entityId || '').slice(-8)})</td>
                    <td className="py-2 px-4 font-semibold">{log.adminName}</td>
                    <td className="py-2 px-4 text-slate-600">{log.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal Before Publishing Global Platform Fee Changes */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-maroon" /> Confirm Global Platform Fee Update
              </h4>
              <button type="button" onClick={() => setShowConfirmModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between"><span>New Mode:</span><strong>{form.mode}</strong></div>
              <div className="flex justify-between"><span>Fixed Fee:</span><strong>₹{Number(form.fixedRupees || 0).toFixed(2)}</strong></div>
              <div className="flex justify-between"><span>Percentage Rate:</span><strong>{form.percentRate}%</strong></div>
              <div className="flex justify-between"><span>Waive Above Order:</span><strong>{Number(form.waiveAboveOrderRupees) > 0 ? `₹${form.waiveAboveOrderRupees}` : 'Never'}</strong></div>
              <div className="flex justify-between"><span>Fee GST:</span><strong>{form.gstApplicable ? `${form.gstPercent}%` : 'Disabled'}</strong></div>
              <div className="flex justify-between"><span>Effective Date:</span><strong>{form.effectiveDate}</strong></div>
            </div>
            <p className="text-[11px] text-slate-500">
              Historical placed orders will strictly retain their original immutable fee snapshots. All connected checkout & vendor screens will synchronize immediately.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setShowConfirmModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Cancel</button>
              <button type="button" onClick={handleConfirmSaveGlobal} disabled={saving} className="px-4 py-2 rounded-xl bg-maroon text-white text-xs font-bold">
                {saving ? 'Publishing...' : 'Confirm & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Vendor Override Modal */}
      {editingOverride && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditOverride} className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="font-bold text-slate-900">Edit Override • {editingOverride.vendorName}</h4>
              <button type="button" onClick={() => setEditingOverride(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-[10px] mb-1">Mode</label>
                <select value={editingOverride.mode} onChange={(e) => setEditingOverride({ ...editingOverride, mode: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white">
                  <option value="FIXED">Fixed Amount</option>
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold uppercase text-[10px] mb-1">Fixed ₹</label>
                  <input type="number" step="0.01" min="0" value={editingOverride.fixedRupees} onChange={(e) => setEditingOverride({ ...editingOverride, fixedRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
                <div>
                  <label className="block font-bold uppercase text-[10px] mb-1">Rate %</label>
                  <input type="number" step="0.5" min="0" max="100" value={editingOverride.percentRate} onChange={(e) => setEditingOverride({ ...editingOverride, percentRate: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold uppercase text-[10px] mb-1">Effective From</label>
                  <input type="date" value={editingOverride.effectiveDate} onChange={(e) => setEditingOverride({ ...editingOverride, effectiveDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
                <div>
                  <label className="block font-bold uppercase text-[10px] mb-1">Effective Until</label>
                  <input type="date" value={editingOverride.effectiveUntil} onChange={(e) => setEditingOverride({ ...editingOverride, effectiveUntil: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
              </div>
              <div>
                <label className="block font-bold uppercase text-[10px] mb-1">Reason</label>
                <input type="text" value={editingOverride.reason || ''} onChange={(e) => setEditingOverride({ ...editingOverride, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setEditingOverride(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-maroon text-white text-xs font-bold">Save Override Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Detailed Fee Breakdown Modal */}
      {inspectTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-bold text-maroon uppercase">Immutable Order Fee Snapshot</span>
                <h4 className="font-extrabold text-slate-900">{inspectTx.transactionId}</h4>
              </div>
              <button type="button" onClick={() => setInspectTx(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="border rounded-xl divide-y text-xs">
              <div className="p-2.5 flex justify-between"><span>Order #</span><strong>#{inspectTx.orderNumber}</strong></div>
              <div className="p-2.5 flex justify-between"><span>Vendor</span><strong>{inspectTx.vendor?.kitchenName || 'Kitchen'}</strong></div>
              <div className="p-2.5 flex justify-between"><span>Config Version / Source</span><strong>v{inspectTx.configVersion} • {inspectTx.appliedSource}</strong></div>
              <div className="p-2.5 flex justify-between"><span>Applied Mode</span><strong>{inspectTx.appliedMode} ({fmt(inspectTx.fixedPaise)} / {inspectTx.feePercent}%)</strong></div>
              <div className="p-2.5 flex justify-between"><span>Original Order Value</span><strong>{fmt(inspectTx.originalOrderValuePaise)}</strong></div>
              <div className="p-2.5 flex justify-between"><span>Platform Fee Charged</span><strong>{fmt(inspectTx.platformFeePaise)}</strong></div>
              <div className="p-2.5 flex justify-between"><span>GST ({inspectTx.gstPercent}%)</span><strong>{fmt(inspectTx.gstAmountPaise)}</strong></div>
              <div className="p-2.5 flex justify-between"><span>Refund Adjustments</span><strong className="text-rose-600">-{fmt((inspectTx.refundAdjustedPaise || 0) + (inspectTx.refundGstAdjustedPaise || 0))}</strong></div>
              <div className="p-2.5 flex justify-between bg-slate-50 font-bold"><span>Net Fee Retained</span><span className="text-emerald-700">{fmt(inspectTx.netFeePaise ?? inspectTx.finalFeePaise)}</span></div>
              {inspectTx.waivedReason && <div className="p-2.5 text-blue-700 font-semibold">Waiver: {inspectTx.waivedReason}</div>}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setInspectTx(null)} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
