import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Percent,
  Save,
  RotateCcw,
  Check
} from 'lucide-react';

export default function FinanceView() {
  const [data, setData] = useState({ ledgers: [], settlements: [], refunds: [] });
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [activeTab, setActiveTab] = useState('settlements');
  const [commissionForm, setCommissionForm] = useState({
    platformCommissionPercent: 20,
    platformFeeRupees: 10,
    deliveryFeeRupees: 50
  });
  const [savingCommission, setSavingCommission] = useState(false);

  const fetchFinance = async () => {
    setLoading(true);
    try {
      const [finRes, settingsRes] = await Promise.all([
        api.get('/admin/financials'),
        api.get('/admin/settings')
      ]);

      if (finRes.success && finRes.data) {
        setData(finRes.data);
      }
      if (settingsRes.success && settingsRes.data?.financial) {
        setCommissionForm({
          platformCommissionPercent: settingsRes.data.financial.platformCommissionPercent || 20,
          platformFeeRupees: (settingsRes.data.financial.platformFeePaise || 1000) / 100,
          deliveryFeeRupees: (settingsRes.data.financial.defaultDeliveryFeePaise || 5000) / 100
        });
      }
    } catch (err) {
      console.error('Failed to load financials', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinance();
  }, []);

  const handleApproveSettlement = async (settlementId) => {
    try {
      const res = await api.put(`/admin/settlements/vendor/${settlementId}/approve`, {
        utrNumber: utrNumber || `UTR_BANK_${Date.now()}`
      });
      if (res.success) {
        alert('Vendor settlement marked APPROVED & PAID!');
        setApprovingId(null);
        setUtrNumber('');
        fetchFinance();
      }
    } catch (err) {
      alert(err.message || 'Settlement approval failed');
    }
  };

  const handleSaveCommission = async (e) => {
    e.preventDefault();
    setSavingCommission(true);
    try {
      const res = await api.put('/admin/commissions', commissionForm);
      if (res.success) {
        alert('Platform Commission parameters updated successfully!');
      }
    } catch (err) {
      alert(err.message || 'Failed to update commission parameters');
    } finally {
      setSavingCommission(false);
    }
  };

  const formatPaise = (paise) => `₹${((paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  const pendingSettlements = data.settlements.filter((s) => s.status !== 'PROCESSED');
  const processedSettlements = data.settlements.filter((s) => s.status === 'PROCESSED');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Financial Management & Reconciliation</h1>
          <p className="text-xs text-gray-500">
            Double-entry ledger accounting, 80/20 vendor settlement approvals, platform commission fee structures & customer refunds
          </p>
        </div>
      </div>

      {/* Commission Configuration Banner */}
      <form onSubmit={handleSaveCommission} className="bg-gradient-to-r from-cream via-cream/80 to-white border-2 border-saffron/40 p-5 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-saffron/20 pb-3">
          <div>
            <span className="px-2.5 py-0.5 bg-maroon text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
              Platform Revenue Architecture
            </span>
            <h2 className="text-base font-bold font-display text-gray-900 mt-1">Standard Commission & Fee Split Rules</h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Platform holds 20% commission on food value. 80% is held as Vendor Payable until weekly bank clearance. Total collected payment is never treated as platform revenue.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingCommission}
            className="flex items-center space-x-1.5 px-4 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition shrink-0"
          >
            <Save size={14} />
            <span>{savingCommission ? 'Saving...' : 'Update Commission Rules'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-white rounded-xl border border-saffron/30">
            <label className="block text-gray-500 font-semibold mb-1">Platform Commission Rate</label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="0"
                max="100"
                value={commissionForm.platformCommissionPercent}
                onChange={(e) => setCommissionForm({ ...commissionForm, platformCommissionPercent: e.target.value })}
                className="w-20 p-2 border rounded-lg font-bold text-maroon text-base focus:outline-none focus:ring-1 focus:ring-maroon"
              />
              <span className="font-bold text-gray-700">% of Food Subtotal</span>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">Default 20% (Vendor receives 80%)</p>
          </div>

          <div className="p-3 bg-white rounded-xl border border-saffron/30">
            <label className="block text-gray-500 font-semibold mb-1">Platform Technology Fee</label>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-gray-500">₹</span>
              <input
                type="number"
                value={commissionForm.platformFeeRupees}
                onChange={(e) => setCommissionForm({ ...commissionForm, platformFeeRupees: e.target.value })}
                className="w-24 p-2 border rounded-lg font-bold text-gray-900 text-base focus:outline-none focus:ring-1 focus:ring-maroon"
              />
              <span className="text-gray-500 font-medium">per order</span>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">Railway coordination & runner tech fee</p>
          </div>

          <div className="p-3 bg-white rounded-xl border border-saffron/30">
            <label className="block text-gray-500 font-semibold mb-1">Base Coach Delivery Fee</label>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-gray-500">₹</span>
              <input
                type="number"
                value={commissionForm.deliveryFeeRupees}
                onChange={(e) => setCommissionForm({ ...commissionForm, deliveryFeeRupees: e.target.value })}
                className="w-24 p-2 border rounded-lg font-bold text-gray-900 text-base focus:outline-none focus:ring-1 focus:ring-maroon"
              />
              <span className="text-gray-500 font-medium">per order</span>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">Paid 100% to delivery partner</p>
          </div>
        </div>
      </form>

      {/* Tabs */}
      <div className="flex border-b text-xs font-semibold space-x-6">
        <button
          onClick={() => setActiveTab('settlements')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'settlements'
              ? 'border-maroon text-maroon font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          Vendor Bank Settlements ({data.settlements.length})
        </button>
        <button
          onClick={() => setActiveTab('ledgers')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'ledgers'
              ? 'border-maroon text-maroon font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          Multi-Entry Ledgers ({data.ledgers.length})
        </button>
        <button
          onClick={() => setActiveTab('refunds')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'refunds'
              ? 'border-maroon text-maroon font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          Customer Refunds ({data.refunds.length})
        </button>
      </div>

      {/* Tab 1: Vendor Settlements */}
      {activeTab === 'settlements' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Vendor Weekly Payout Statements & Approval Workflow
            </h3>
            <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
              {pendingSettlements.length} Pending Clearance
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Batch ID</th>
                  <th className="py-3 px-4">Kitchen Name</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Gross Sales</th>
                  <th className="py-3 px-4">Commission (20%)</th>
                  <th className="py-3 px-4">Net Payout (80%)</th>
                  <th className="py-3 px-4">Status & UTR</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.settlements.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-gray-400">
                      No settlement batches generated yet. Weekly batches auto-compile on Mondays.
                    </td>
                  </tr>
                ) : (
                  data.settlements.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">{s.settlementBatchId}</td>
                      <td className="py-3 px-4 font-bold text-gray-800">{s.vendor?.kitchenName || 'Kitchen Partner'}</td>
                      <td className="py-3 px-4 font-semibold text-gray-600">{s.orderCount}</td>
                      <td className="py-3 px-4 font-bold text-gray-900">{formatPaise(s.grossSalesPaise)}</td>
                      <td className="py-3 px-4 text-red-600 font-semibold">-{formatPaise(s.commissionDeductedPaise)}</td>
                      <td className="py-3 px-4 text-green-700 font-black text-sm">{formatPaise(s.netPayablePaise)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'PROCESSED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.status}
                        </span>
                        {s.utrNumber && <p className="text-[10px] font-mono text-gray-500 mt-0.5">UTR: {s.utrNumber}</p>}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {s.status !== 'PROCESSED' ? (
                          approvingId === s._id ? (
                            <div className="flex items-center space-x-1 justify-end">
                              <input
                                type="text"
                                placeholder="Bank UTR Number"
                                value={utrNumber}
                                onChange={(e) => setUtrNumber(e.target.value)}
                                className="px-2 py-1 text-xs border rounded font-mono w-28"
                              />
                              <button
                                onClick={() => handleApproveSettlement(s._id)}
                                className="px-2.5 py-1 bg-green-700 text-white font-bold text-[10px] rounded hover:bg-green-800"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setApprovingId(null)}
                                className="px-1.5 py-1 text-gray-400 hover:text-gray-600"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => { setApprovingId(s._id); setUtrNumber(''); }}
                              className="px-3 py-1 bg-maroon text-white font-bold text-[11px] rounded-lg hover:bg-maroon-dark transition"
                            >
                              Approve Payout
                            </button>
                          )
                        ) : (
                          <span className="text-[11px] text-green-700 font-bold flex items-center justify-end space-x-1">
                            <CheckCircle2 size={13} />
                            <span>Paid</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Double-Entry Ledgers */}
      {activeTab === 'ledgers' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Multi-Entry Reconcilable General Ledger
            </h3>
            <span className="text-xs text-gray-500 font-medium">{data.ledgers.length} Transactions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Transaction Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Debit</th>
                  <th className="py-3 px-4 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.ledgers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-400">No ledger transactions recorded yet.</td>
                  </tr>
                ) : (
                  data.ledgers.map((l) => (
                    <tr key={l._id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-4 font-mono text-gray-500">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-800">
                          {l.transactionType}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium text-gray-800">{l.description}</td>
                      <td className="py-2.5 px-4 text-right text-red-600 font-semibold">
                        {l.debitPaise ? formatPaise(l.debitPaise) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-green-700 font-bold">
                        {l.creditPaise ? formatPaise(l.creditPaise) : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Customer Refunds */}
      {activeTab === 'refunds' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Customer Disputed / Cancelled Order Refunds
            </h3>
            <span className="text-xs bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded-full">
              {data.refunds.length} Refunds Processed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Refund ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Processed Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.refunds.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-400">No refunds issued.</td>
                  </tr>
                ) : (
                  data.refunds.map((r) => (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{r.refundId || r._id}</td>
                      <td className="py-2.5 px-4 font-bold text-gray-800">{r.customer?.name || 'Passenger'}</td>
                      <td className="py-2.5 px-4 font-black text-red-700">{formatPaise(r.amountPaise)}</td>
                      <td className="py-2.5 px-4 text-gray-600">{r.reason || 'Train delayed/cancelled'}</td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                          {r.status || 'PROCESSED'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-gray-500 font-mono">
                        {r.processedAt ? new Date(r.processedAt).toLocaleDateString() : 'Recent'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
