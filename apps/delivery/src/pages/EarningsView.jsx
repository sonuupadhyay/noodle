import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { subscribeToDeliveryUpdates } from '../services/socket';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  DollarSign, TrendingUp, Download, Calendar, CheckCircle2, Clock, CreditCard,
  Building, RefreshCw, ShoppingBag, MapPin, ShieldCheck, Eye, FileText,
  ExternalLink, X, Search, AlertTriangle, Image as ImageIcon, Check
} from 'lucide-react';

const formatRupees = (paise) => `₹${((Number(paise) || 0) / 100).toFixed(2)}`;
const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
const formatDateTime = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7days', label: 'Last 7 Days' },
  { id: 'last30days', label: 'Last 30 Days' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'previousMonth', label: 'Previous Month' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'custom', label: 'Custom' }
];

const PAY_BADGES = {
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  SETTLED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  PARTIALLY_PAID: 'bg-[#FCE8E8] text-[#8F2638] border-[#E8A0A8]',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-300',
  PROCESSING: 'bg-blue-100 text-blue-800 border-blue-300',
  FAILED: 'bg-red-100 text-red-800 border-red-300',
  REVERSED: 'bg-gray-200 text-gray-700 border-gray-300'
};

export default function EarningsView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [search, setSearch] = useState('');

  // Modals & Live Alerts
  const [detailModal, setDetailModal] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState('');
  const [liveToast, setLiveToast] = useState('');

  const fetchEarnings = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/delivery/earnings', {
        params: {
          range,
          ...(range === 'custom' && customStart ? { customStart } : {}),
          ...(range === 'custom' && customEnd ? { customEnd } : {}),
          paymentStatus,
          search
        }
      });
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [range, customStart, customEnd, paymentStatus, search]);

  useEffect(() => {
    fetchEarnings(false);
  }, [fetchEarnings]);

  // Real-time Socket.IO Sync + Automatic Reconnect Refetch
  useEffect(() => {
    const unsubscribe = subscribeToDeliveryUpdates(
      (payload, eventName) => {
        const myPartnerId = data?.partnerInfo?._id;
        if (payload?.partnerId && myPartnerId && String(payload.partnerId) !== String(myPartnerId)) {
          return;
        }
        if (['partner:earning:updated', 'partner:settlement:created', 'partner:settlement:updated', 'partner:payment:completed', 'earnings_updated', 'settlement_updated'].includes(eventName)) {
          setLiveToast(
            `Payment Sync: ₹${((payload?.paidAmountPaise || 0) / 100).toFixed(2)} ${payload?.status || 'UPDATED'}${payload?.transactionId ? ` (UTR: ${payload.transactionId})` : ''}`
          );
          setTimeout(() => setLiveToast(''), 6000);
          fetchEarnings(true);
        }
      },
      () => fetchEarnings(true)
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [fetchEarnings, data?.partnerInfo?._id]);

  const handleOpenDetails = async (item) => {
    if (item.settlementId) {
      try {
        const res = await api.get(`/delivery/settlements/${item.settlementId}/receipt`);
        if (res.success) {
          setDetailModal(res.data);
          return;
        }
      } catch (err) {
        console.error(err);
      }
    }
    setDetailModal({
      receiptNumber: item.receiptNumber || 'PENDING',
      settlementId: item.settlementId || 'Unsettled',
      status: item.paymentStatus || item.settlementStatus || 'PENDING',
      verificationLabel: 'Admin Recorded / Bank Transfer Proof Submitted',
      deliveryPartner: data?.partnerInfo || {},
      delivery: {
        deliveryId: item.deliveryId,
        orderNumber: item.orderNumber,
        locality: item.deliveryAddress?.locality || item.deliveryAddress?.city || '',
        pincode: item.deliveryAddress?.pincode || '',
        deliveryDate: item.deliveryDate
      },
      financials: {
        originalPayablePaise: item.partnerEarningsPaise ?? item.partnerEarningPaise ?? 0,
        paidAmountPaise: item.paidAmountPaise ?? 0,
        remainingBalancePaise: item.remainingPayablePaise ?? 0,
        paymentMethod: item.paymentMethod || '—',
        transactionId: item.transactionId || 'Pending',
        utrNumber: item.transactionId || 'Pending',
        paymentDate: item.paymentDate,
        paymentTime: ''
      },
      paymentProofUrl: item.paymentProofUrl || '',
      receiptFileUrl: item.receiptFileUrl || '',
      adminNotes: item.adminNotes || ''
    });
  };

  const handleDownloadReceipt = async (settlementIdOrItem) => {
    let rec = settlementIdOrItem;
    const sid = settlementIdOrItem?.settlementId || settlementIdOrItem;
    if (typeof sid === 'string' && sid.startsWith('SET-')) {
      try {
        const res = await api.get(`/delivery/settlements/${sid}/receipt`);
        if (res.success) rec = res.data;
      } catch (e) { }
    }

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Receipt ${rec.receiptNumber || rec.settlementId}</title>
<style>
  body { font-family: Arial, sans-serif; color: #171219; padding: 32px; max-width: 720px; margin: 0 auto; }
  .header { border-bottom: 2px solid #C94C5A; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
  h1 { font-size: 20px; margin: 0; color: #8F2638; }
  .badge { background: #dcfce7; color: #166534; padding: 4px 10px; border-radius: 99px; font-weight: bold; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
  td { padding: 8px 10px; border-bottom: 1px solid #F1D9DC; }
  td:first-child { font-weight: bold; color: #66565A; width: 42%; }
  .footer { margin-top: 24px; font-size: 11px; color: #94858A; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Noodle — Official Settlement Receipt</h1>
      <div>Receipt No: <b>${rec.receiptNumber || 'N/A'}</b> • Settlement ID: <b>${rec.settlementId || 'N/A'}</b></div>
    </div>
    <span class="badge">${rec.status || 'PAID'}</span>
  </div>
  <table>
    <tr><td>Verification Type</td><td>${rec.verificationLabel || 'Admin Recorded / Bank Transfer Proof Submitted'}</td></tr>
    <tr><td>Delivery Partner</td><td>${rec.deliveryPartner?.fullName || data?.partnerInfo?.fullName || ''} (${rec.deliveryPartner?.partnerId || data?.partnerInfo?.partnerId || ''})</td></tr>
    <tr><td>Beneficiary Bank</td><td>${rec.deliveryPartner?.bankName || data?.partnerInfo?.bankDetails?.bankName || 'N/A'} (${rec.deliveryPartner?.maskedAccountNumber || data?.partnerInfo?.bankDetails?.maskedAccountNumber || ''})</td></tr>
    <tr><td>Delivery ID / Order #</td><td>${rec.delivery?.deliveryId || ''} / ${rec.delivery?.orderNumber || ''}</td></tr>
    <tr><td>Delivery Zone</td><td>${rec.delivery?.locality || ''} ${rec.delivery?.pincode ? `(${rec.delivery.pincode})` : ''}</td></tr>
    <tr><td>Original Delivery Earning</td><td>${formatRupees(rec.financials?.originalPayablePaise)}</td></tr>
    <tr><td>Amount Paid</td><td><b>${formatRupees(rec.financials?.paidAmountPaise)}</b></td></tr>
    <tr><td>Remaining Balance</td><td>${formatRupees(rec.financials?.remainingBalancePaise)}</td></tr>
    <tr><td>Payment Method</td><td>${rec.financials?.paymentMethod || 'N/A'}</td></tr>
    <tr><td>Bank Transaction ID / UTR</td><td><b>${rec.financials?.transactionId || 'N/A'}</b></td></tr>
    <tr><td>Payment Date</td><td>${formatDateTime(rec.financials?.paymentDate)} ${rec.financials?.paymentTime || ''}</td></tr>
    <tr><td>Admin Remarks</td><td>${rec.adminNotes || '—'}</td></tr>
  </table>
  <p class="footer">Generated digitally by Noodle Financial Reconciliation System. Read-only immutable settlement record.</p>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.receiptNumber || rec.settlementId || 'Receipt'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <DeliveryLayout>
        <div className="py-20 text-center text-xs text-gray-400">Loading wallet earnings & settlement receipts...</div>
      </DeliveryLayout>
    );
  }

  const { earnings = {}, metrics = {}, lifetimeSummary = {}, history = [], settlements = [], partnerInfo = {} } = data || {};
  const totalPaise = lifetimeSummary.totalEarningsPaise ?? metrics.totalEarningsPaise ?? earnings.total ?? 0;
  const todayPaise = lifetimeSummary.todayEarningsPaise ?? metrics.todayEarningsPaise ?? earnings.today ?? 0;
  const weeklyPaise = lifetimeSummary.weeklyEarningsPaise ?? metrics.weeklyEarningsPaise ?? earnings.weekly ?? 0;
  const monthlyPaise = lifetimeSummary.monthlyEarningsPaise ?? metrics.monthlyEarningsPaise ?? earnings.monthly ?? 0;
  const pendingPaise = lifetimeSummary.pendingEarningsPaise ?? metrics.pendingEarningsPaise ?? earnings.pendingSettlement ?? 0;
  const processingPaise = lifetimeSummary.processingAmountPaise ?? metrics.processingAmountPaise ?? earnings.processing ?? 0;
  const settledPaise = lifetimeSummary.settledAmountPaise ?? metrics.settledAmountPaise ?? earnings.paid ?? 0;
  const paidCount = lifetimeSummary.paidDeliveriesCount ?? metrics.paidDeliveriesCount ?? 0;
  const unpaidCount = lifetimeSummary.unpaidDeliveriesCount ?? metrics.unpaidDeliveriesCount ?? 0;

  return (
    <DeliveryLayout>
      <div className="space-y-5">
        {liveToast && (
          <div className="p-3 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-lg flex items-center justify-between">
            <span className="flex items-center gap-2"><CheckCircle2 size={16} /> {liveToast}</span>
            <button onClick={() => setLiveToast('')} className="underline">Dismiss</button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 font-display">
              Delivery Earnings & Settlements
            </h1>
            <p className="text-xs text-gray-500">
              Real-time authoritative payout wallet, UTR proofs & official settlement receipts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchEarnings(false)}
              className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 text-xs font-bold shadow-xs flex items-center space-x-1.5 transition"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Sync Wallet</span>
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-maroon text-white hover:bg-maroon-dark rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1.5 transition"
            >
              <Download size={14} />
              <span>Print Ledger</span>
            </button>
          </div>
        </div>

        {/* Registered Bank Summary Banner */}
        {partnerInfo?.bankDetails && (
          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-gray-900">{partnerInfo.fullName}</span>{' '}
              <span className="font-mono text-gray-500">({partnerInfo.partnerId})</span>
              <p className="text-gray-500 mt-0.5">
                Payout Account: <b>{partnerInfo.bankDetails.bankName}</b> • {partnerInfo.bankDetails.maskedAccountNumber} • IFSC: <span className="font-mono">{partnerInfo.bankDetails.ifsc}</span>
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] flex items-center gap-1">
              <ShieldCheck size={14} /> Read-Only Verified Settlement Ledger
            </span>
          </div>
        )}

        {/* 9 Required Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3">
          <div className="bg-gradient-to-br from-maroon to-maroon-dark text-white p-3.5 rounded-2xl shadow-sm col-span-2 sm:col-span-1">
            <span className="text-[10px] text-saffron uppercase font-bold block">Total Lifetime</span>
            <p className="text-xl font-black mt-1">{formatRupees(totalPaise)}</p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Today's Earnings</span>
            <p className="text-lg font-extrabold text-gray-900 mt-1">{formatRupees(todayPaise)}</p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Weekly Earnings</span>
            <p className="text-lg font-extrabold text-gray-900 mt-1">{formatRupees(weeklyPaise)}</p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Monthly Earnings</span>
            <p className="text-lg font-extrabold text-gray-900 mt-1">{formatRupees(monthlyPaise)}</p>
          </div>
          <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 shadow-xs">
            <span className="text-[10px] text-amber-800 uppercase font-bold block">Pending Payment</span>
            <p className="text-lg font-extrabold text-amber-700 mt-1">{formatRupees(pendingPaise)}</p>
          </div>
          <div className="bg-blue-50 p-3.5 rounded-2xl border border-blue-200 shadow-xs">
            <span className="text-[10px] text-blue-700 uppercase font-bold block">Processing</span>
            <p className="text-lg font-extrabold text-blue-700 mt-1">{formatRupees(processingPaise)}</p>
          </div>
          <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
            <span className="text-[10px] text-emerald-700 uppercase font-bold block">Settled Paid</span>
            <p className="text-lg font-extrabold text-emerald-700 mt-1">{formatRupees(settledPaise)}</p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Deliveries Paid</span>
            <p className="text-lg font-extrabold text-emerald-700 mt-1">{paidCount}</p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Deliveries Unpaid</span>
            <p className="text-lg font-extrabold text-amber-700 mt-1">{unpaidCount}</p>
          </div>
        </div>

        {/* Date, Status & Search Filters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.map((dp) => (
              <button
                key={dp.id}
                onClick={() => setRange(dp.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold border transition ${range === dp.id ? 'bg-maroon text-white border-maroon' : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
              >
                {dp.label}
              </button>
            ))}
            {range === 'custom' && (
              <div className="flex items-center gap-2">
                <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2 py-1 border rounded" />
                <span>to</span>
                <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2 py-1 border rounded" />
              </div>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Delivery ID, Order ID, Locality, City, UTR..."
                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-xl"
              />
            </div>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-xl bg-white font-semibold"
            >
              <option value="ALL">All Payment Statuses</option>
              <option value="PAID">Paid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PENDING">Pending</option>
              <option value="PROCESSING">Processing</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
        </div>

        {/* Complete Payment & Delivery Earning History Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center space-x-2">
                <ShoppingBag size={16} className="text-maroon" />
                <span>Payment & Delivery Earnings History ({history.length})</span>
              </h2>
              <p className="text-[11px] text-gray-500">
                Complete transaction log with UTR references, proof screenshots, and downloadable receipts.
              </p>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <ShoppingBag size={32} className="mx-auto text-gray-300" />
              <p className="text-xs font-bold text-gray-700">No Matching Earnings Records</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold text-gray-600 uppercase">
                    <th className="py-3 px-3">Payment / Settlement ID</th>
                    <th className="py-3 px-3">Delivery ID & Order ID</th>
                    <th className="py-3 px-3">Delivery Date</th>
                    <th className="py-3 px-3">Delivery Locality</th>
                    <th className="py-3 px-3 text-right">Delivery Earning</th>
                    <th className="py-3 px-3">Payment Method</th>
                    <th className="py-3 px-3">Transaction ID / UTR</th>
                    <th className="py-3 px-3">Payment Date</th>
                    <th className="py-3 px-3 text-center">Payment Status</th>
                    <th className="py-3 px-3">Admin Notes</th>
                    <th className="py-3 px-3 text-right">Proof & Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {history.map((ord) => {
                    const st = ord.paymentStatus || ord.settlementStatus || 'PENDING';
                    return (
                      <tr key={ord._id || ord.orderNumber} className="hover:bg-gray-50/70">
                        <td className="py-3 px-3 font-mono font-bold text-gray-900">{ord.settlementId || '—'}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-gray-900 block">{ord.deliveryId}</span>
                          <span className="font-mono text-[10px] text-blue-700">#{ord.orderNumber}</span>
                        </td>
                        <td className="py-3 px-3 text-gray-600">{formatDate(ord.deliveryDate)}</td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-gray-800 block"><MapPin size={11} className="inline mr-1 text-[#C94C5A]" />{ord.deliveryAddress?.locality || ord.deliveryAddress?.city || 'Doorstep Drop'}</span>
                          <span className="text-[10px] text-gray-500">{ord.deliveryAddress?.pincode || ''}</span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold text-emerald-700">
                          {formatRupees(ord.partnerEarningsPaise)}
                          {ord.paidAmountPaise > 0 && ord.remainingPayablePaise > 0 && (
                            <span className="block text-[10px] text-amber-700">
                              Paid {formatRupees(ord.paidAmountPaise)} / Rem {formatRupees(ord.remainingPayablePaise)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-semibold">{ord.paymentMethod || '—'}</td>
                        <td className="py-3 px-3 font-mono text-gray-900">{ord.transactionId || 'Pending'}</td>
                        <td className="py-3 px-3 text-gray-600">{ord.paymentDate ? formatDateTime(ord.paymentDate) : '—'}</td>
                        <td className="py-3 px-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${PAY_BADGES[st] || 'bg-amber-100 text-amber-800 border-amber-300'}`}>
                            {st}
                          </span>
                        </td>
                        <td className="py-3 px-3 max-w-[180px] truncate text-gray-500">{ord.adminNotes || '—'}</td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenDetails(ord)}
                              className="px-2 py-1 rounded-lg border border-gray-300 bg-white text-gray-700 font-semibold hover:bg-gray-50 inline-flex items-center gap-1"
                            >
                              <Eye size={12} /> Details
                            </button>
                            {ord.paymentProofUrl && (
                              <button
                                onClick={() => setProofPreviewUrl(ord.paymentProofUrl)}
                                className="px-2 py-1 rounded-lg border border-[#F1D9DC] bg-[#FFF3F3] text-[#8F2638] font-semibold hover:bg-[#FCE8E8] inline-flex items-center gap-1"
                              >
                                <ImageIcon size={12} /> Proof
                              </button>
                            )}
                            {ord.settlementId && (
                              <button
                                onClick={() => handleDownloadReceipt(ord.settlementId)}
                                className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 inline-flex items-center gap-1"
                              >
                                <Download size={12} /> Receipt
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* All Bank Settlement Transactions */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs md:text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-2">
              <CreditCard size={16} className="text-maroon" />
              <span>Submitted Settlement Transactions ({settlements.length})</span>
            </h2>
          </div>

          {settlements.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">No settlement payments submitted yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {settlements.map((s) => (
                <div key={s._id} className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-900">{s.settlementId || s.settlementBatchId}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${PAY_BADGES[s.status] || 'bg-gray-100 text-gray-700'}`}>
                        {s.status}
                      </span>
                    </div>
                    <p className="font-extrabold text-emerald-700 text-sm mt-1">
                      {formatRupees(s.paidAmountPaise || s.netPayablePaise)} via {s.paymentMethod || 'IMPS'}
                    </p>
                    <p className="font-mono text-[11px] text-gray-600 mt-0.5">
                      UTR: {s.transactionReference || s.utrNumber || '—'} • {formatDateTime(s.paymentDate || s.settledAt || s.createdAt)}
                    </p>
                    {s.deliveryId && (
                      <p className="text-[11px] text-gray-500">Delivery: {s.deliveryId} ({s.orderNumber})</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    {s.paymentProofUrl && (
                      <button
                        onClick={() => setProofPreviewUrl(s.paymentProofUrl)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#F1D9DC] text-[#8F2638] font-semibold hover:bg-[#FFF3F3]"
                      >
                        View Proof
                      </button>
                    )}
                    <button
                      onClick={() => handleDownloadReceipt(s.settlementId || s._id)}
                      className="px-2.5 py-1 rounded-lg bg-maroon text-white font-semibold hover:bg-maroon-dark"
                    >
                      Receipt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Read-Only Payment Details Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDetailModal(null)}>
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-gray-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">Settlement Payment Details</h3>
                <p className="text-[11px] text-gray-500">{detailModal.verificationLabel || 'Admin Recorded / Bank Transfer Proof Submitted'}</p>
              </div>
              <button onClick={() => setDetailModal(null)} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <div><span className="text-gray-500 block">Settlement ID</span><b className="font-mono">{detailModal.settlementId}</b></div>
                <div><span className="text-gray-500 block">Receipt Number</span><b className="font-mono">{detailModal.receiptNumber}</b></div>
                <div><span className="text-gray-500 block">Amount Paid</span><b className="text-emerald-700 text-sm">{formatRupees(detailModal.financials?.paidAmountPaise)}</b></div>
                <div><span className="text-gray-500 block">Payment Status</span><b>{detailModal.status}</b></div>
                <div><span className="text-gray-500 block">Transaction ID / UTR</span><b className="font-mono">{detailModal.financials?.transactionId}</b></div>
                <div><span className="text-gray-500 block">Payment Method</span><b>{detailModal.financials?.paymentMethod}</b></div>
                <div><span className="text-gray-500 block">Payment Date & Time</span><b>{formatDateTime(detailModal.financials?.paymentDate)} {detailModal.financials?.paymentTime}</b></div>
                <div><span className="text-gray-500 block">Delivery / Order</span><b>{detailModal.delivery?.deliveryId} ({detailModal.delivery?.orderNumber})</b></div>
                <div className="col-span-2"><span className="text-gray-500 block">Admin Remarks</span><p className="font-medium text-gray-800">{detailModal.adminNotes || '—'}</p></div>
              </div>
              {detailModal.paymentProofUrl && (
                <div className="border border-gray-200 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-gray-800">Payment Screenshot / Evidence</span>
                    <a href={detailModal.paymentProofUrl} target="_blank" rel="noreferrer" className="text-[#C94C5A] font-semibold flex items-center gap-1 hover:underline">
                      Open Full Size <ExternalLink size={12} />
                    </a>
                  </div>
                  {detailModal.paymentProofUrl.toLowerCase().endsWith('.pdf') ? (
                    <a href={detailModal.paymentProofUrl} target="_blank" rel="noreferrer" className="text-blue-700 font-bold underline">View Uploaded PDF Document</a>
                  ) : (
                    <img src={detailModal.paymentProofUrl} alt="Payment proof" className="max-h-48 mx-auto rounded-lg object-contain border border-gray-200" />
                  )}
                </div>
              )}
              <div className="pt-2 flex justify-end gap-2">
                {detailModal.settlementId && detailModal.settlementId !== 'Unsettled' && (
                  <button
                    onClick={() => handleDownloadReceipt(detailModal)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 flex items-center gap-1.5"
                  >
                    <Download size={14} /> Download Official Receipt
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Proof Lightbox */}
      {proofPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setProofPreviewUrl('')}>
          <div className="bg-white rounded-2xl max-w-xl w-full p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b pb-2">
              <span className="font-bold text-sm">Payment Proof Evidence</span>
              <button onClick={() => setProofPreviewUrl('')} className="p-1 rounded border"><X size={16} /></button>
            </div>
            {proofPreviewUrl.toLowerCase().endsWith('.pdf') ? (
              <iframe src={proofPreviewUrl} title="Proof PDF" className="w-full h-[65vh] rounded border" />
            ) : (
              <img src={proofPreviewUrl} alt="Payment proof" className="max-h-[70vh] mx-auto rounded object-contain" />
            )}
          </div>
        </div>
      )}
    </DeliveryLayout>
  );
}
