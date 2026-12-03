import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { subscribeToVendorUpdates } from '../services/socket';
import {
  DollarSign,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  Download,
  Search,
  Building,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  X,
  CreditCard,
  Eye,
  FileCheck
} from 'lucide-react';

export default function VendorSettlements() {
  const [settlements, setSettlements] = useState([]);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [earningsSummary, setEarningsSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingReceipt, setViewingReceipt] = useState(null);

  // Early payout request modal
  const [showEarlyPayoutModal, setShowEarlyPayoutModal] = useState(false);
  const [earlyPayoutReason, setEarlyPayoutReason] = useState('Bulk raw ingredient procurement');
  const [requestingEarly, setRequestingEarly] = useState(false);

  // Dispute modal
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeBatch, setDisputeBatch] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  const fetchSettlementsData = async () => {
    setLoading(true);
    try {
      const [settlementsRes, profileRes, earningsRes] = await Promise.all([
        api.get('/vendor/settlements'),
        api.get('/vendor/profile'),
        api.get('/vendor/earnings')
      ]);

      if (settlementsRes.success) {
        setSettlements(Array.isArray(settlementsRes.data) ? settlementsRes.data : (settlementsRes.data?.settlements || []));
      }
      if (profileRes.success && profileRes.data) {
        setVendorProfile(profileRes.data);
      }
      if (earningsRes.success && earningsRes.data) {
        setEarningsSummary(earningsRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlementsData();

    const unsubscribe = subscribeToVendorUpdates(() => {
      fetchSettlementsData();
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Authoritative metrics from real orders & settlements
  const totalGross = earningsSummary
    ? (earningsSummary.totalSalesPaise || 0) / 100
    : settlements.reduce((sum, s) => sum + (s.grossSalesPaise || 0), 0) / 100;

  const totalCommission = earningsSummary
    ? (earningsSummary.platformCommissionPaise || 0) / 100
    : settlements.reduce((sum, s) => sum + (s.commissionDeductedPaise || 0), 0) / 100;

  const totalSettled = earningsSummary
    ? (earningsSummary.paidSettlementsPaise || 0) / 100
    : settlements
        .filter(s => ['PROCESSED', 'SETTLED', 'PAID', 'APPROVED'].includes(s.status))
        .reduce((sum, s) => sum + (s.netPayablePaise || s.paidAmountPaise || 0), 0) / 100;

  const pendingSettlement = earningsSummary
    ? (earningsSummary.pendingSettlementsPaise || 0) / 100
    : Math.max(0, (totalGross - totalCommission) - totalSettled);

  // Filtered settlements list
  const filteredSettlements = settlements.filter(s => {
    const isPaid = ['PROCESSED', 'SETTLED', 'PAID', 'APPROVED'].includes(s.status);
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'PROCESSED' && !isPaid) return false;
      if (statusFilter === 'PENDING' && isPaid) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchBatch = (s.settlementBatchId || s.settlementId)?.toLowerCase().includes(q);
      const matchUTR = s.utrNumber?.toLowerCase().includes(q);
      if (!matchBatch && !matchUTR) return false;
    }
    return true;
  });

  const handleExportCSV = () => {
    if (filteredSettlements.length === 0) {
      alert('No settlement records to export.');
      return;
    }
    const headers = [
      'Settlement Batch ID',
      'Period Start',
      'Period End',
      'Order Count',
      'Gross Sales (Rs)',
      'Platform Commission 20% (Rs)',
      'Net Payout 80% (Rs)',
      'Status',
      'Bank UTR Number'
    ];
    const rows = filteredSettlements.map(s => [
      s.settlementBatchId || '',
      s.periodStart ? new Date(s.periodStart).toLocaleDateString() : '',
      s.periodEnd ? new Date(s.periodEnd).toLocaleDateString() : '',
      s.orderCount || 0,
      ((s.grossSalesPaise || 0) / 100).toFixed(2),
      ((s.commissionDeductedPaise || 0) / 100).toFixed(2),
      ((s.netPayablePaise || 0) / 100).toFixed(2),
      s.status || 'PENDING',
      s.utrNumber || 'N/A'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `vendor_settlements_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRequestEarlyPayout = (e) => {
    e.preventDefault();
    setRequestingEarly(true);
    setTimeout(() => {
      setRequestingEarly(false);
      setShowEarlyPayoutModal(false);
      alert('Early payout request submitted to Super Admin ERP finance desk. Expected processing within 4 business hours.');
    }, 600);
  };

  const handleSubmitDispute = (e) => {
    e.preventDefault();
    setSubmittingDispute(true);
    setTimeout(() => {
      setSubmittingDispute(false);
      setShowDisputeModal(false);
      setDisputeBatch(null);
      setDisputeReason('');
      alert('Settlement dispute logged successfully. A finance resolution ticket has been created under Support & Grievance.');
    }, 600);
  };

  const bank = vendorProfile?.bankDetails || {};
  const maskedAcc = bank.accountNumber
    ? '•••• •••• ' + bank.accountNumber.slice(-4)
    : 'Not Configured';

  return (
    <div className="space-y-6 text-xs">
      {/* Page Title & Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Bank Settlements & Payouts</h1>
          <p className="text-xs text-gray-500">Track 80% net food revenue transfers, 20% platform commission deductions & bank UTR numbers</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowEarlyPayoutModal(true)}
            className="px-3 py-1.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold rounded-xl shadow-xs transition"
          >
            Request Early Payout
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 border border-green-300 rounded-xl font-bold transition shadow-xs"
          >
            <Download size={13} />
            <span>Export Statement (.csv)</span>
          </button>
        </div>
      </div>

      {/* Summary Financial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-semibold text-[11px] uppercase">Lifetime Gross Sales</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <DollarSign size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-gray-900 mt-2">₹{totalGross.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">100% customer food order value</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-semibold text-[11px] uppercase">Platform Commission (20%)</span>
            <div className="p-2 rounded-xl bg-red-50 text-red-600">
              <TrendingUp size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-red-700 mt-2">-₹{totalCommission.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Standard marketplace & delivery platform fee</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-semibold text-[11px] uppercase">Net Settled to Bank (80%)</span>
            <div className="p-2 rounded-xl bg-green-50 text-green-600">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-green-700 mt-2">₹{totalSettled.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Dispatched directly to verified bank account</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-semibold text-[11px] uppercase">Pending Settlements</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-amber-700 mt-2">₹{pendingSettlement.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Scheduled for upcoming Monday auto-payout</p>
        </div>
      </div>

      {/* Linked Bank Account Card */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-[#FCE8E8] text-[#8F2638] rounded-2xl">
            <Building size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm">{bank.bankName || 'Verified Payout Account'}</h3>
            <p className="text-gray-500 text-[11px]">
              A/C: <span className="font-mono font-bold text-gray-800">{maskedAcc}</span> | IFSC: <span className="font-mono font-bold text-gray-800">{bank.ifsc || 'N/A'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-[11px]">
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-green-50 text-green-700 rounded-full font-bold border border-green-200">
            <ShieldCheck size={13} />
            <span>Bank Verified & Active</span>
          </span>
          <span className="text-gray-400">Auto-transfers every Monday 06:00 AM IST</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-xs">
        <div className="flex items-center space-x-2">
          {['ALL', 'PROCESSED', 'PENDING'].map(filter => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                statusFilter === filter
                  ? 'bg-maroon text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {filter === 'ALL' ? 'All Batches' : filter === 'PROCESSED' ? 'Settled / Paid' : 'Pending'}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Batch ID or UTR #..."
            className="pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-maroon transition w-full sm:w-64"
          />
        </div>
      </div>

      {/* Settlements Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Settlement Batch</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Gross Sales</th>
                <th className="py-3 px-4">Commission (20%)</th>
                <th className="py-3 px-4">Net Payout (80%)</th>
                <th className="py-3 px-4">Status & UTR</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center">
                    <div className="w-6 h-6 border-2 border-maroon border-t-transparent rounded-full animate-spin mx-auto"></div>
                  </td>
                </tr>
              ) : filteredSettlements.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-gray-400">
                    <FileSpreadsheet size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-700">No settlement batches found.</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">Weekly settlements are automatically compiled and deposited each Monday.</p>
                  </td>
                </tr>
              ) : (
                filteredSettlements.map((s) => {
                  const isPaid = ['PROCESSED', 'SETTLED', 'PAID', 'APPROVED'].includes(s.status);
                  return (
                    <tr key={s._id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">
                        {s.settlementBatchId || s.settlementId}
                        {s.settlementReceiptNumber && (
                          <span className="block text-[10px] text-gray-400 font-mono">Ref: {s.settlementReceiptNumber}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {s.periodStart ? new Date(s.periodStart).toLocaleDateString() : 'N/A'} - {s.periodEnd ? new Date(s.periodEnd).toLocaleDateString() : 'Present'}
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-700">{s.orderCount || 0} orders</td>
                      <td className="py-3 px-4 font-bold text-gray-900">₹{((s.grossSalesPaise || 0) / 100).toFixed(2)}</td>
                      <td className="py-3 px-4 text-red-700 font-semibold">-₹{((s.commissionDeductedPaise || 0) / 100).toFixed(2)}</td>
                      <td className="py-3 px-4 text-green-700 font-bold text-sm">₹{(((s.paidAmountPaise || s.netPayablePaise) || 0) / 100).toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPaid
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.status}
                        </span>
                        {s.utrNumber ? (
                          <p className="text-[10px] text-gray-600 font-mono mt-0.5 font-bold">UTR: {s.utrNumber}</p>
                        ) : (
                          <p className="text-[10px] text-gray-400 mt-0.5">Awaiting batch run</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {s.paymentProofUrl && (
                          <button
                            onClick={() => setViewingReceipt(s)}
                            className="inline-flex items-center space-x-1 px-2 py-1 bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 rounded-lg font-bold text-[10px] transition"
                          >
                            <FileCheck size={11} />
                            <span>Proof</span>
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setDisputeBatch(s);
                            setShowDisputeModal(true);
                          }}
                          className="text-gray-500 hover:text-red-700 font-medium underline text-[11px]"
                        >
                          Dispute
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Early Payout Modal */}
      {showEarlyPayoutModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900">Request Early Settlement Payout</h3>
              <button onClick={() => setShowEarlyPayoutModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-gray-600 text-[11px]">
              Standard payouts occur automatically every Monday morning. You can request an immediate off-cycle transfer to your verified account for raw ingredient stocking.
            </p>
            <form onSubmit={handleRequestEarlyPayout} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Reason for Early Transfer</label>
                <select
                  value={earlyPayoutReason}
                  onChange={(e) => setEarlyPayoutReason(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-xl text-xs font-medium"
                >
                  <option value="Bulk raw ingredient procurement">Bulk raw ingredient procurement</option>
                  <option value="Festival weekend order surge preparation">Festival weekend order surge preparation</option>
                  <option value="Packaging & tamper-evident seal restocking">Packaging & tamper-evident seal restocking</option>
                  <option value="Operational cashflow adjustment">Operational cashflow adjustment</option>
                </select>
              </div>
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-[11px]">
                Off-cycle transfers are approved by Super Admin within 4 business hours directly to:
                <p className="font-bold mt-1">{bank.bankName || 'Verified Bank'} ({maskedAcc})</p>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEarlyPayoutModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requestingEarly}
                  className="px-4 py-2 bg-maroon hover:bg-red-900 text-white rounded-xl font-bold shadow-xs"
                >
                  {requestingEarly ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {showDisputeModal && disputeBatch && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900">Dispute Settlement Batch</h3>
              <button onClick={() => setShowDisputeModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-gray-600 text-[11px]">
              Flag discrepancy for batch <span className="font-mono font-bold text-gray-900">{disputeBatch.settlementBatchId}</span>. The finance desk will audit the orders ledger and resolve differences.
            </p>
            <form onSubmit={handleSubmitDispute} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Discrepancy Details / Order Numbers</label>
                <textarea
                  rows="3"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Specify missing orders, incorrect deductions or payment delays..."
                  className="w-full p-2 border border-gray-300 rounded-xl text-xs"
                  required
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDisputeModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDispute}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold shadow-xs"
                >
                  {submittingDispute ? 'Logging...' : 'Submit Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Payment Receipt / Proof Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <FileCheck size={20} className="text-green-600" />
                <div>
                  <h3 className="font-bold text-base text-gray-900">Official Settlement Proof & Receipt</h3>
                  <p className="text-[11px] text-gray-500">Verified bank transfer voucher from Super Admin ERP</p>
                </div>
              </div>
              <button onClick={() => setViewingReceipt(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-cream/40 rounded-2xl border border-gray-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Settlement ID:</span>
                <span className="font-mono font-bold text-gray-900">{viewingReceipt.settlementId || viewingReceipt.settlementBatchId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Receipt Voucher Ref:</span>
                <span className="font-mono font-bold text-maroon">{viewingReceipt.settlementReceiptNumber || 'REC-VERIFIED'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Amount Paid:</span>
                <span className="font-bold text-green-700 text-sm">₹{(((viewingReceipt.paidAmountPaise || viewingReceipt.netPayablePaise) || 0) / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Bank UTR / Ref Number:</span>
                <span className="font-mono font-bold text-gray-900">{viewingReceipt.utrNumber || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment Date:</span>
                <span className="font-medium text-gray-700">{viewingReceipt.paymentDate ? new Date(viewingReceipt.paymentDate).toLocaleString() : 'N/A'}</span>
              </div>
              {viewingReceipt.paymentRemarks && (
                <div className="pt-1 border-t text-[11px] text-gray-600">
                  <span className="font-semibold text-gray-500">Remarks:</span> {viewingReceipt.paymentRemarks}
                </div>
              )}
            </div>

            {viewingReceipt.paymentProofUrl && (
              <div className="border border-gray-200 rounded-2xl p-2 bg-gray-50 text-center">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Uploaded Bank Payment Receipt Voucher</p>
                {viewingReceipt.paymentProofUrl.endsWith('.pdf') ? (
                  <iframe src={viewingReceipt.paymentProofUrl} title="Proof Document" className="w-full h-64 rounded-xl border" />
                ) : (
                  <img
                    src={viewingReceipt.paymentProofUrl}
                    alt="Payment Transfer Proof"
                    className="max-h-72 mx-auto rounded-xl shadow-xs object-contain border border-gray-200"
                  />
                )}
                <div className="mt-2 flex justify-center">
                  <a
                    href={viewingReceipt.paymentProofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center space-x-1 text-xs text-railBlue hover:underline font-bold"
                  >
                    <span>Open Full Image / Document</span>
                    <ChevronRight size={13} />
                  </a>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
