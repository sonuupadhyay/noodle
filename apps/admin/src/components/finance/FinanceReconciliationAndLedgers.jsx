import React, { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { getSocket, subscribeToRealtimeUpdates } from '../../services/socket';
import { exportTableToCSV, exportTableToExcel } from '../../utils/excelExport';
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  FileText,
  FileSpreadsheet,
  ShieldCheck,
  RotateCcw,
  X
} from 'lucide-react';

const fmt = (paise) => `₹${((Number(paise || 0)) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ============================================================================
 * MODULE 48: AUTOMATIC & MANUAL SETTLEMENTS RECONCILIATION
 * ============================================================================ */
export function ReconciliationPanel({ onUpdated }) {
  const [data, setData] = useState({ records: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [classification, setClassification] = useState('ALL');
  const [search, setSearch] = useState('');
  const [resolvingRow, setResolvingRow] = useState(null);
  const [resForm, setResForm] = useState({
    bankStatementRef: '',
    resolutionStatus: 'MANUALLY_RECONCILED',
    resolutionNotes: '',
    adjustmentAmountRupees: 0
  });
  const [saving, setSaving] = useState(false);

  const loadReconciliation = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ classification });
      if (search.trim()) qs.set('search', search.trim());
      const res = await api.get(`/admin/finance/reconciliation?${qs.toString()}`);
      setData(res?.data ?? res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [classification, search]);

  useEffect(() => { loadReconciliation(); }, [loadReconciliation]);

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolvingRow) return;
    setSaving(true);
    try {
      await api.post('/admin/finance/reconciliation/resolve', {
        orderId: resolvingRow.orderId,
        paymentId: resolvingRow.paymentId,
        classification: resolvingRow.classification,
        expectedAmountPaise: resolvingRow.expectedAmountPaise,
        observedAmountPaise: resolvingRow.observedAmountPaise,
        ...resForm
      });
      setResolvingRow(null);
      setResForm({ bankStatementRef: '', resolutionStatus: 'MANUALLY_RECONCILED', resolutionNotes: '', adjustmentAmountRupees: 0 });
      loadReconciliation();
      onUpdated?.();
    } catch (err) {
      alert(err?.message || 'Reconciliation approval failed.');
    } finally {
      setSaving(false);
    }
  };

  const s = data?.summary || {};
  const filters = [
    { id: 'ALL', label: `All (${s.totalAudited ?? 0})` },
    { id: 'MATCHED', label: `Matched (${s.matched ?? 0})` },
    { id: 'UNMATCHED', label: `Unmatched (${s.unmatched ?? 0})` },
    { id: 'DUPLICATE', label: `Duplicate (${s.duplicate ?? 0})` },
    { id: 'MISSING_SETTLEMENT', label: `Missing Settlement (${s.missingSettlement ?? 0})` },
    { id: 'AMOUNT_DISCREPANCY', label: `Discrepancies (${s.amountDiscrepancy ?? 0})` }
  ];

  const exportCols = [
    { key: 'orderNumber', label: 'Order #' },
    { key: 'vendorName', label: 'Kitchen' },
    { key: 'gatewayReference', label: 'Gateway Ref' },
    { key: 'expectedRupees', label: 'Order Expected (Rs)' },
    { key: 'observedRupees', label: 'Gateway Observed (Rs)' },
    { key: 'classification', label: 'Reconciliation Class' },
    { key: 'resolutionStatus', label: 'Resolution' },
    { key: 'bankStatementRef', label: 'Bank Ref' }
  ];
  const exportRows = (data?.records || []).map((r) => ({
    ...r,
    expectedRupees: ((r.expectedAmountPaise || 0) / 100).toFixed(2),
    observedRupees: ((r.observedAmountPaise || 0) / 100).toFixed(2)
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-emerald-200">
          <p className="text-[10px] font-bold text-emerald-700 uppercase">Matched</p>
          <p className="text-xl font-black text-emerald-700 mt-0.5">{s.matched ?? 0}</p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-amber-200">
          <p className="text-[10px] font-bold text-amber-700 uppercase">Unmatched</p>
          <p className="text-xl font-black text-amber-700 mt-0.5">{s.unmatched ?? 0}</p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-rose-200">
          <p className="text-[10px] font-bold text-rose-700 uppercase">Duplicates</p>
          <p className="text-xl font-black text-rose-700 mt-0.5">{s.duplicate ?? 0}</p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-orange-200">
          <p className="text-[10px] font-bold text-orange-700 uppercase">Missing Settlement</p>
          <p className="text-xl font-black text-orange-700 mt-0.5">{s.missingSettlement ?? 0}</p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-rose-200">
          <p className="text-[10px] font-bold text-rose-700 uppercase">Discrepancies</p>
          <p className="text-xl font-black text-rose-700 mt-0.5">{s.amountDiscrepancy ?? 0}</p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-blue-200">
          <p className="text-[10px] font-bold text-blue-700 uppercase">Manually Approved</p>
          <p className="text-xl font-black text-blue-700 mt-0.5">{s.manuallyReconciled ?? 0}</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setClassification(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                classification === f.id ? 'bg-maroon text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order or gateway ref..." className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-52 outline-none" />
          <button type="button" onClick={loadReconciliation} className="px-3 py-1.5 rounded-lg border bg-white text-xs font-bold inline-flex items-center gap-1">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Re-Run
          </button>
          <button type="button" onClick={() => exportTableToCSV(exportRows, 'Financial_Reconciliation.csv', exportCols)} className="px-2.5 py-1.5 rounded-lg border bg-white text-xs font-semibold">CSV</button>
          <button type="button" onClick={() => exportTableToExcel(exportRows, 'Financial_Reconciliation.xlsx', 'Reconciliation', exportCols)} className="px-2.5 py-1.5 rounded-lg border bg-white text-xs font-semibold text-emerald-700">Excel</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-700">
              <tr>
                <th className="py-3 px-4">Order & Vendor</th>
                <th className="py-3 px-4">Gateway / Bank Ref</th>
                <th className="py-3 px-4 text-right">Order Total</th>
                <th className="py-3 px-4 text-right">Gateway Observed</th>
                <th className="py-3 px-4">Settlement State (V / F)</th>
                <th className="py-3 px-4 text-center">Audit Classification</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4 text-right">Manual Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.records || []).map((r) => (
                <tr key={r.orderId} className={r.classification !== 'MATCHED' ? 'bg-amber-50/20' : ''}>
                  <td className="py-2.5 px-4">
                    <div className="font-mono font-bold text-maroon">#{r.orderNumber}</div>
                    <div className="text-[10px] text-slate-500">{r.vendorName}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px]">
                    <div>GW: {r.gatewayReference}</div>
                    {r.bankStatementRef && <div className="text-emerald-700">Bank: {r.bankStatementRef}</div>}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold">{fmt(r.expectedAmountPaise)}</td>
                  <td className="py-2.5 px-4 text-right font-mono">{fmt(r.observedAmountPaise)}</td>
                  <td className="py-2.5 px-4 text-[11px]">
                    <div>Vendor: <strong>{r.vendorSettlementStatus}</strong></div>
                    <div>Fleet: <strong>{r.deliverySettlementStatus}</strong></div>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.classification === 'MATCHED' ? 'bg-emerald-100 text-emerald-800'
                        : r.classification === 'MISSING_SETTLEMENT' ? 'bg-orange-100 text-orange-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {r.classification}
                    </span>
                    {r.resolutionStatus === 'MANUALLY_RECONCILED' && (
                      <div className="text-[10px] text-blue-700 font-bold mt-0.5">RESOLVED BY {r.resolvedByName}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 max-w-xs truncate">{r.resolutionNotes}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setResolvingRow(r)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold"
                    >
                      Reconcile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {resolvingRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleResolveSubmit} className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h4 className="font-bold text-slate-900">Manual Reconciliation Approval</h4>
                <p className="text-xs text-slate-500">Order #{resolvingRow.orderNumber} ({resolvingRow.classification})</p>
              </div>
              <button type="button" onClick={() => setResolvingRow(null)} className="p-1 rounded hover:bg-slate-100"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Bank Statement UTR / Settlement Ref</label>
                <input type="text" value={resForm.bankStatementRef} onChange={(e) => setResForm({ ...resForm, bankStatementRef: e.target.value })} placeholder="BANK-STMT-12345" className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" required />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Resolution Status</label>
                <select value={resForm.resolutionStatus} onChange={(e) => setResForm({ ...resForm, resolutionStatus: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
                  <option value="MANUALLY_RECONCILED">Manually Reconciled & Approved</option>
                  <option value="DISPUTED">Flagged / Disputed With Gateway</option>
                  <option value="WRITTEN_OFF">Controlled Write-Off</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Optional Balanced Adjustment Amount (₹)</label>
                <input type="number" step="0.01" min="0" value={resForm.adjustmentAmountRupees} onChange={(e) => setResForm({ ...resForm, adjustmentAmountRupees: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Audit Notes *</label>
                <input type="text" value={resForm.resolutionNotes} onChange={(e) => setResForm({ ...resForm, resolutionNotes: e.target.value })} placeholder="Verified against bank statement..." className="w-full px-3 py-2 rounded-xl border border-slate-300" required />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setResolvingRow(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-maroon text-white text-xs font-bold">
                {saving ? 'Recording...' : 'Commit Reconciliation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * MODULE 49: DOUBLE-ENTRY FINANCIAL LEDGERS & CONTROLLED REVERSALS
 * ============================================================================ */
const LEDGER_ACCOUNTS = [
  { id: 'ALL', label: 'All Accounts' },
  { id: 'GENERAL', label: 'General Ledger' },
  { id: 'CASH', label: 'Cash Ledger' },
  { id: 'BANK', label: 'Bank Ledger' },
  { id: 'VENDOR', label: 'Vendor Ledger' },
  { id: 'FLEET', label: 'Fleet Ledger' },
  { id: 'CUSTOMER_REFUND', label: 'Customer Refund Ledger' },
  { id: 'PLATFORM_REVENUE', label: 'Platform Revenue' },
  { id: 'COMMISSION', label: 'Commission Ledger' },
  { id: 'TAX', label: 'Tax Ledger' }
];

export function FinancialLedgersPanel({ onUpdated }) {
  const [data, setData] = useState({ ledgers: [], trialBalance: { accountSummary: [] }, pagination: {} });
  const [account, setAccount] = useState('ALL');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLedgers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ account, limit: '150' });
      if (search.trim()) qs.set('search', search.trim());
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      const res = await api.get(`/admin/finance/ledgers?${qs.toString()}`);
      setData(res?.data ?? res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [account, search, startDate, endDate]);

  useEffect(() => { loadLedgers(); }, [loadLedgers]);

  useEffect(() => {
    const sync = () => loadLedgers();
    const unsub = subscribeToRealtimeUpdates(sync);
    const sock = getSocket();
    if (sock) sock.on('finance:ledger:posted', sync);
    return () => {
      if (typeof unsub === 'function') unsub();
      if (sock) sock.off('finance:ledger:posted', sync);
    };
  }, [loadLedgers]);

  const handleReverseJournal = async (journalId) => {
    if (!journalId) return;
    const reason = window.prompt(`Enter audit reason to post a balanced reversal for Journal ${journalId} (existing entries are never deleted):`);
    if (!reason || !reason.trim()) return;
    try {
      await api.post(`/admin/finance/ledgers/${encodeURIComponent(journalId)}/reverse`, { reason: reason.trim() });
      loadLedgers();
      onUpdated?.();
    } catch (err) {
      alert(err?.message || 'Unable to reverse journal.');
    }
  };

  const tb = data?.trialBalance || {};
  const rows = data?.ledgers || [];

  const exportCols = [
    { key: 'journalId', label: 'Journal ID' },
    { key: 'timestamp', label: 'Timestamp' },
    { key: 'ledgerAccount', label: 'Ledger Account' },
    { key: 'entryType', label: 'Entry Type' },
    { key: 'referenceId', label: 'Reference' },
    { key: 'debitRupees', label: 'Debit (Rs)' },
    { key: 'creditRupees', label: 'Credit (Rs)' },
    { key: 'description', label: 'Description' },
    { key: 'createdByName', label: 'Created By' }
  ];
  const mappedExport = rows.map((l) => ({
    journalId: l.journalId || 'LEGACY',
    timestamp: new Date(l.createdAt).toLocaleString('en-IN'),
    ledgerAccount: l.ledgerAccount || 'GENERAL',
    entryType: l.entryType,
    referenceId: l.referenceId,
    debitRupees: l.direction === 'DEBIT' ? ((l.amountPaise || 0) / 100).toFixed(2) : '0.00',
    creditRupees: l.direction === 'CREDIT' ? ((l.amountPaise || 0) / 100).toFixed(2) : '0.00',
    description: l.description,
    createdByName: l.createdByName || 'SYSTEM'
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Filtered Total Debits</p>
          <p className="text-xl font-black text-rose-700 mt-1">{fmt(tb.totalDebitsPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Filtered Total Credits</p>
          <p className="text-xl font-black text-emerald-700 mt-1">{fmt(tb.totalCreditsPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Double-Entry Journal Trial</p>
          <p className="text-sm font-black mt-1 text-slate-900">
            Dr {fmt(tb.journalDebitsPaise)} = Cr {fmt(tb.journalCreditsPaise)}
          </p>
        </div>
        <div className={`p-4 rounded-2xl border ${tb.isDoubleEntryBalanced ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
          <p className="text-[10px] font-bold uppercase text-slate-600">Accounting Equation</p>
          <p className={`text-sm font-black mt-1 flex items-center gap-1.5 ${tb.isDoubleEntryBalanced ? 'text-emerald-800' : 'text-rose-800'}`}>
            <ShieldCheck className="w-4 h-4" />
            {tb.isDoubleEntryBalanced ? 'BALANCED (Dr = Cr)' : 'IMBALANCE ALERT'}
          </p>
        </div>
      </div>

      {/* Sub-Ledger Account Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {LEDGER_ACCOUNTS.map((acc) => (
          <button
            key={acc.id}
            type="button"
            onClick={() => setAccount(acc.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              account === acc.id ? 'bg-maroon text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {acc.label}
          </button>
        ))}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Journal ID, Ref, Entry Type..." className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 outline-none" />
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={loadLedgers} className="px-2.5 py-1.5 rounded-lg border bg-white text-xs font-bold inline-flex items-center gap-1">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button type="button" onClick={() => exportTableToCSV(mappedExport, 'Double_Entry_Ledgers.csv', exportCols)} className="px-2.5 py-1.5 rounded-lg border bg-white text-xs font-semibold">CSV</button>
          <button type="button" onClick={() => exportTableToExcel(mappedExport, 'Double_Entry_Ledgers.xlsx', 'Ledgers', exportCols)} className="px-2.5 py-1.5 rounded-lg border bg-white text-xs font-semibold text-emerald-700">Excel</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream/50 border-b text-[10px] font-bold uppercase text-slate-700">
              <tr>
                <th className="py-3 px-3">Journal ID & Time</th>
                <th className="py-3 px-3">Account</th>
                <th className="py-3 px-3">Type & Ref</th>
                <th className="py-3 px-3">Description</th>
                <th className="py-3 px-3 text-right">Debit</th>
                <th className="py-3 px-3 text-right">Credit</th>
                <th className="py-3 px-3">Created By</th>
                <th className="py-3 px-3 text-right">Reversal</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-slate-400">No ledger postings match the selected account or filters.</td></tr>
              ) : rows.map((l) => (
                <tr key={l._id} className={l.isReversal ? 'bg-amber-50/30' : 'hover:bg-slate-50'}>
                  <td className="py-2.5 px-3">
                    <div className="font-mono font-bold text-slate-900">{l.journalId || 'HISTORICAL'}</div>
                    <div className="text-[10px] text-slate-500">{new Date(l.createdAt).toLocaleString('en-IN')}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold">{l.ledgerAccount}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-800">{l.entryType}</div>
                    <div className="text-[10px] font-mono text-slate-500">{l.referenceType}: {l.referenceId}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 max-w-xs">{l.description}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-600">
                    {l.direction === 'DEBIT' ? fmt(l.amountPaise) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                    {l.direction === 'CREDIT' ? fmt(l.amountPaise) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-slate-600">{l.createdByName || 'SYSTEM'}</td>
                  <td className="py-2.5 px-3 text-right">
                    {l.journalId && !l.isReversal ? (
                      <button type="button" onClick={() => handleReverseJournal(l.journalId)} className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1">
                        <RotateCcw className="w-3 h-3" /> Reverse
                      </button>
                    ) : l.isReversal ? (
                      <span className="text-[10px] font-bold text-amber-700">REVERSAL</span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Immutable</span>
                    )}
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
