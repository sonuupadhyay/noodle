import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
import ThreeDChart from './ThreeDChart';
import DeliveryInspectionModal from './DeliveryInspectionModal';
import DeliveryPaymentSettlementModal from './DeliveryPaymentSettlementModal';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportTableToCSV, exportTableToExcel } from '../utils/excelExport';
import {
  X, Bike, Clock, Train, Users, IndianRupee, Receipt, BarChart3, MessageSquareWarning,
  ShieldCheck, Activity, Search, RefreshCw, Eye, EyeOff, FileDown, FileSpreadsheet,
  Star, CheckCircle2, AlertTriangle, Navigation, MapPin, Phone, Mail, ExternalLink,
  RotateCcw, CreditCard, Image as ImageIcon
} from 'lucide-react';

const formatRupees = (paise) => `₹${((Number(paise) || 0) / 100).toFixed(2)}`;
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

const TABS = [
  { id: 'overview', label: '1. Overview', icon: Activity },
  { id: 'history', label: '2. Delivery History', icon: Clock },
  { id: 'active', label: '3. Active Deliveries', icon: Navigation },
  { id: 'customers', label: '4. Customer Details', icon: Users },
  { id: 'trains', label: '5. Train & Journey', icon: Train },
  { id: 'earnings', label: '6. Payment & Earnings', icon: IndianRupee },
  { id: 'settlements', label: '7. Settlement History', icon: Receipt },
  { id: 'analytics', label: '8. Performance Analytics', icon: BarChart3 },
  { id: 'reviews', label: '9. Reviews & Complaints', icon: MessageSquareWarning },
  { id: 'documents', label: '10. Documents & KYC', icon: ShieldCheck },
  { id: 'timeline', label: '11. Activity Timeline', icon: Clock }
];

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7days', label: 'Last 7 Days' },
  { id: 'last30days', label: 'Last 30 Days' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'previousMonth', label: 'Previous Month' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' }
];

const PAY_STATUS_STYLE = {
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  SETTLED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  PARTIALLY_PAID: 'bg-sky-100 text-sky-800 border-sky-300',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-300',
  PROCESSING: 'bg-blue-100 text-blue-800 border-blue-300',
  FAILED: 'bg-red-100 text-red-800 border-red-300',
  REVERSED: 'bg-slate-200 text-slate-700 border-slate-300'
};

const STATUS_STYLE = {
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  DELIVERY_FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  VENDOR_REJECTED: 'bg-red-50 text-red-700 border-red-200',
  ESCALATED: 'bg-amber-50 text-amber-800 border-amber-300',
  PICKED_UP: 'bg-sky-50 text-sky-700 border-sky-200',
  IN_TRANSIT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ARRIVED_AT_STATION: 'bg-blue-50 text-blue-700 border-blue-200'
};

export default function DeliveryPartnerProfileModal({
  partnerId,
  initialTab = 'overview',
  availablePartners = [],
  onClose,
  onOpenKyc
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // History & Analytics Filters
  const [range, setRange] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState('ALL');
  const [stationCode, setStationCode] = useState('ALL');
  const [trainNumber, setTrainNumber] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [vendorSearch, setVendorSearch] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [revealSensitive, setRevealSensitive] = useState(false);

  // Inspection & Settlement Sub-Modals
  const [inspectOrderId, setInspectOrderId] = useState(null);
  const [settleTargetDelivery, setSettleTargetDelivery] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState('');
  const [settlementBanner, setSettlementBanner] = useState('');

  const fetchProfile = useCallback(async () => {
    if (!partnerId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/admin/delivery-partners/${partnerId}/profile`, {
        params: {
          range,
          ...(range === 'custom' && customStart ? { customStart } : {}),
          ...(range === 'custom' && customEnd ? { customEnd } : {}),
          deliveryStatus,
          stationCode,
          trainNumber,
          customerSearch,
          vendorSearch,
          search,
          sortBy,
          ...(revealSensitive ? { revealSensitive: 'true', purpose: 'Admin Partner Profile Audit' } : {})
        }
      });
      setProfile(res?.data ?? res);
    } catch (err) {
      setError(err?.message || err?.response?.data?.message || 'Unable to load delivery partner profile.');
    } finally {
      setLoading(false);
    }
  }, [partnerId, range, customStart, customEnd, deliveryStatus, stationCode, trainNumber, customerSearch, vendorSearch, search, sortBy, revealSensitive]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    const unsub = subscribeToRealtimeUpdates((payload) => {
      if (!payload?.partnerId || String(payload.partnerId) === String(partnerId)) {
        fetchProfile();
      }
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [partnerId, fetchProfile]);

  const handleDownloadSettlementReceipt = async (settlement) => {
    try {
      const res = await api.get(`/admin/delivery-settlements/${settlement.settlementId || settlement._id}/receipt`);
      const rec = res?.data ?? res;
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      doc.setFontSize(16);
      doc.text('Jain Rail Bhojan — Official Delivery Settlement Receipt', 40, 48);
      doc.setFontSize(10);
      doc.text(`Receipt No: ${rec.receiptNumber}   |   Settlement ID: ${rec.settlementId}`, 40, 68);
      doc.text(`Verification Status: ${rec.verificationLabel}`, 40, 84);
      autoTable(doc, {
        startY: 102,
        head: [['Field', 'Details']],
        body: [
          ['Delivery Partner', `${rec.deliveryPartner.fullName} (${rec.deliveryPartner.partnerId})`],
          ['Beneficiary Bank', `${rec.deliveryPartner.bankAccountHolder} • ${rec.deliveryPartner.bankName} (${rec.deliveryPartner.maskedAccountNumber})`],
          ['IFSC Code', rec.deliveryPartner.ifsc || 'N/A'],
          ['Delivery ID & Order #', `${rec.delivery.deliveryId} / ${rec.delivery.orderNumber}`],
          ['Train / Station', `${rec.delivery.trainNumber || ''} (${rec.delivery.stationCode || ''})`],
          ['Original Payable', formatRupees(rec.financials.originalPayablePaise)],
          ['Amount Paid', formatRupees(rec.financials.paidAmountPaise)],
          ['Remaining Balance', formatRupees(rec.financials.remainingBalancePaise)],
          ['Payment Method', rec.financials.paymentMethod],
          ['Transaction ID / UTR', rec.financials.transactionId],
          ['Payment Date & Time', `${formatDateTime(rec.financials.paymentDate)} ${rec.financials.paymentTime || ''}`],
          ['Status', rec.status],
          ['Submitted By', rec.submittedByName],
          ['Admin Remarks', rec.adminNotes || '—']
        ],
        styles: { fontSize: 9, cellPadding: 5 },
        headStyles: { fillColor: [2, 132, 199] }
      });
      doc.save(`${rec.receiptNumber}_${rec.settlementId}.pdf`);
    } catch (err) {
      alert(err?.message || 'Failed to generate PDF receipt.');
    }
  };

  const handleReverseSettlement = async (settlement, action = 'REVERSE') => {
    const label = action === 'MARK_FAILED' ? 'mark this settlement as FAILED' : 'REVERSE this recorded settlement';
    const reason = window.prompt(`Enter mandatory audit reason to ${label} (minimum 5 chars). Original record will remain permanently in audit history:`);
    if (!reason || reason.trim().length < 5) return;
    try {
      await api.post(`/admin/delivery-settlements/${settlement.settlementId || settlement._id}/reverse`, {
        action,
        reason: reason.trim()
      });
      setSettlementBanner(`Settlement ${settlement.settlementId} updated (${action}) with immutable audit log.`);
      fetchProfile();
    } catch (err) {
      alert(err?.message || 'Settlement reversal failed.');
    }
  };

  const handleToggleReveal = () => {
    if (!revealSensitive) {
      const ok = window.confirm('Reveal sensitive PII (phone, PNR, Aadhaar, DL, bank account)? This action is logged to the immutable Admin Audit Trail.');
      if (!ok) return;
      setRevealSensitive(true);
    } else {
      setRevealSensitive(false);
    }
  };

  const buildHistoryExportRows = () => (profile?.deliveryHistory || []).map((r) => ({
    deliveryId: r.deliveryId,
    orderNumber: r.orderNumber,
    orderDate: formatDateTime(r.orderDate),
    assignedAt: formatDateTime(r.assignedAt),
    acceptedAt: formatDateTime(r.acceptedAt),
    pickupAt: formatDateTime(r.pickupAt),
    arrivedStationAt: formatDateTime(r.arrivedStationAt),
    deliveredAt: formatDateTime(r.deliveredAt),
    durationMins: r.deliveryDurationMinutes ?? '',
    deliveryStatus: r.deliveryStatus,
    customerName: r.customer?.name || '',
    customerPhone: r.customer?.phone || '',
    trainNumber: r.trainNumber,
    trainName: r.trainName,
    stationCode: r.stationCode,
    coachSeat: `${r.coach} / ${r.seat}`,
    pnr: r.pnrNumber,
    vendorName: r.vendor?.kitchenName || '',
    itemsCount: r.itemsCount,
    orderTotalRupees: ((r.orderTotalPaise || 0) / 100).toFixed(2),
    paymentStatus: `${r.paymentMethod} (${r.paymentStatus})`,
    customerDeliveryChargeRupees: ((r.customerDeliveryChargePaise || 0) / 100).toFixed(2),
    partnerEarningRupees: ((r.deliveryFeeEarnedPaise || 0) / 100).toFixed(2),
    payoutStatus: r.payoutStatus,
    otpVerified: r.otpVerified ? 'Yes' : 'No',
    failureReason: r.failureReason || ''
  }));

  const handleExportCSV = () => {
    exportTableToCSV(buildHistoryExportRows(), `${profile?.partner?.partnerCode || 'Partner'}_Delivery_History.csv`);
  };

  const handleExportExcel = () => {
    exportTableToExcel(buildHistoryExportRows(), `${profile?.partner?.partnerCode || 'Partner'}_Delivery_History.xlsx`, 'Delivery History');
  };

  const handleExportPDF = () => {
    if (!profile) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.setFontSize(14);
    doc.text(`Delivery Partner History Report — ${profile.partner.fullName} (${profile.partner.partnerCode})`, 36, 36);
    doc.setFontSize(9);
    doc.text(
      `City: ${profile.partner.city}  |  Assigned: ${profile.lifetimeMetrics.totalAssigned}  |  Completed: ${profile.lifetimeMetrics.completed}  |  Lifetime Earned: ${formatRupees(profile.financialLedger.summary.lifetimeEarningsPaise)}`,
      36,
      54
    );

    autoTable(doc, {
      startY: 68,
      head: [['Delivery ID', 'Order #', 'Date', 'Train / Station', 'Coach/Seat', 'Passenger', 'Kitchen', 'Status', 'Cust. Fee', 'Partner Fee', 'Payout']],
      body: (profile.deliveryHistory || []).map((r) => [
        r.deliveryId,
        r.orderNumber,
        formatDateTime(r.orderDate),
        `${r.trainNumber} (${r.stationCode})`,
        `${r.coach}/${r.seat}`,
        r.customer?.name || '',
        r.vendor?.kitchenName || '',
        r.deliveryStatus,
        formatRupees(r.customerDeliveryChargePaise),
        formatRupees(r.deliveryFeeEarnedPaise),
        r.payoutStatus
      ]),
      styles: { fontSize: 7.5, cellPadding: 3 },
      headStyles: { fillColor: [2, 132, 199] }
    });

    doc.save(`${profile.partner.partnerCode}_History_Report.pdf`);
  };

  const p = profile?.partner;
  const lm = profile?.lifetimeMetrics;
  const pm = profile?.periodMetrics;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-50 w-full max-w-[1520px] h-[95vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5">
            {p?.profilePhotoUrl ? (
              <img src={p.profilePhotoUrl} alt={p.fullName} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 font-bold text-lg">
                {p?.fullName?.charAt(0) || 'D'}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-sans text-lg font-extrabold text-slate-900">{p?.fullName || 'Delivery Partner Profile'}</h2>
                {p?.partnerCode && (
                  <span className="px-2 py-0.5 text-xs font-mono font-bold bg-slate-100 text-slate-700 rounded border border-slate-200">
                    {p.partnerCode}
                  </span>
                )}
                {p && (
                  <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full border ${p.isOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                    ● {p.isOnline ? `Online (${p.dutyStatus || 'AVAILABLE'})` : 'Offline'}
                  </span>
                )}
                {p?.status && (
                  <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full border ${p.status === 'APPROVED' ? 'bg-sky-50 text-sky-700 border-sky-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {p.status}
                  </span>
                )}
              </div>
              {p && (
                <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 flex-wrap">
                  <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {p.maskedPhone}</span>
                  <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {p.maskedEmail}</span>
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {p.city} • Stations: {(p.assignedStations || []).join(', ') || 'None'}</span>
                  <span className="flex items-center gap-1"><Bike className="w-3 h-3" /> {p.vehicle?.vehicleType} ({p.vehicle?.vehicleNumber || 'N/A'})</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenKyc && p && (
              <button
                onClick={() => onOpenKyc(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Inspect Fleet KYC
              </button>
            )}
            <button
              onClick={handleToggleReveal}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border ${
                revealSensitive ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              {revealSensitive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {revealSensitive ? 'Mask PII' : 'Reveal PII'}
            </button>
            <button onClick={handleExportCSV} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1">
              <FileDown className="w-3.5 h-3.5" /> CSV
            </button>
            <button onClick={handleExportExcel} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel
            </button>
            <button onClick={handleExportPDF} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 flex items-center gap-1">
              <FileDown className="w-3.5 h-3.5" /> PDF
            </button>
            <button onClick={fetchProfile} className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-red-50 hover:text-red-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 11-Tab Navigation Ribbon */}
        <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && !profile ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-500">
              <RefreshCw className="w-7 h-7 animate-spin text-sky-600 mb-2" />
              <p className="text-sm font-medium">Loading delivery partner operations, history & ledger...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-700">{error}</div>
          ) : profile && (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3.5">
                    {[
                      { label: 'Total Assigned', val: lm.totalAssigned, sub: `${lm.active} Active now`, color: 'text-slate-900' },
                      { label: 'Completed Deliveries', val: lm.completed, sub: `${lm.successRate}% Completion`, color: 'text-emerald-700' },
                      { label: 'Cancelled / Failed', val: `${lm.cancelled} / ${lm.failed}`, sub: 'Historical exceptions', color: 'text-rose-600' },
                      { label: 'Avg Delivery Time', val: `${lm.avgDeliveryMinutes || '—'} min`, sub: `${lm.onTimeRate}% On-Time`, color: 'text-sky-700' },
                      { label: 'Lifetime Earnings', val: formatRupees(profile.financialLedger.summary.lifetimeEarningsPaise), sub: 'Partner payable', color: 'text-emerald-700' },
                      { label: 'Pending / Settled', val: formatRupees(profile.financialLedger.summary.pendingSettlementPaise), sub: `Settled: ${formatRupees(profile.financialLedger.summary.settledPaise)}`, color: 'text-amber-700' }
                    ].map((kpi, i) => (
                      <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                        <p className={`text-xl font-extrabold mt-1 ${kpi.color}`}>{kpi.val}</p>
                        <p className="text-[11px] text-slate-500 mt-1">{kpi.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                      <h3 className="font-sans text-sm font-bold text-slate-900 mb-3">Partner Operational Profile</h3>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-slate-500">Fleet Mode</span>
                          <p className="font-bold text-slate-900 mt-0.5">{p.workMode === 'VENDOR_SPECIFIC' ? 'Dedicated Kitchen Fleet' : 'City-Wide Runner'}</p>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-slate-500">Working Hours</span>
                          <p className="font-bold text-slate-900 mt-0.5">{p.workingHoursType || p.serviceDetails?.workingHours || 'Flexible'}</p>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-slate-500">Assigned Stations</span>
                          <p className="font-bold text-sky-700 mt-0.5">{(p.assignedStations || []).join(', ') || 'None'}</p>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-slate-500">Average Rating</span>
                          <p className="font-bold text-amber-600 mt-0.5 flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {profile.reviewsAndComplaints?.avgDeliveryRating || p.rating?.average || 4.9}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-sans text-sm font-bold text-slate-900">Recent Deliveries</h3>
                        <button onClick={() => setActiveTab('history')} className="text-xs font-semibold text-sky-600 hover:underline">
                          Open All 24 Fields →
                        </button>
                      </div>
                      <div className="space-y-2">
                        {(profile.deliveryHistory || []).slice(0, 4).map((row) => (
                          <div
                            key={row.orderId}
                            onClick={() => setInspectOrderId(row.orderId)}
                            className="p-2.5 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 cursor-pointer flex items-center justify-between text-xs transition"
                          >
                            <div>
                              <span className="font-bold text-slate-900">{row.orderNumber}</span>
                              <span className="mx-1.5 text-slate-400">•</span>
                              <span className="text-slate-600">Train {row.trainNumber} ({row.stationCode})</span>
                              <p className="text-[11px] text-slate-500">{row.customer.name} • {row.vendor.kitchenName}</p>
                            </div>
                            <div className="text-right">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLE[row.deliveryStatus] || 'bg-slate-100 text-slate-700'}`}>
                                {row.deliveryStatus}
                              </span>
                              <p className="font-bold text-emerald-700 mt-1">{formatRupees(row.deliveryFeeEarnedPaise)}</p>
                            </div>
                          </div>
                        ))}
                        {(profile.deliveryHistory || []).length === 0 && (
                          <p className="text-xs text-slate-500 py-4 text-center">No deliveries assigned to this partner yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: DELIVERY HISTORY (COMPLETE 24 FIELDS + FILTERS) */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  {/* Comprehensive Filters Bar */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {DATE_PRESETS.map((dp) => (
                        <button
                          key={dp.id}
                          onClick={() => setRange(dp.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                            range === dp.id ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {dp.label}
                        </button>
                      ))}
                      {range === 'custom' && (
                        <div className="flex items-center gap-2">
                          <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2 py-1 text-xs border rounded" />
                          <span className="text-xs text-slate-500">to</span>
                          <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2 py-1 text-xs border rounded" />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                      <div className="relative lg:col-span-2">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search Delivery ID, Order #, Customer, Train..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                      <select value={deliveryStatus} onChange={(e) => setDeliveryStatus(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                        <option value="ALL">All Statuses</option>
                        {(profile.filterMetadata?.statuses || []).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <select value={stationCode} onChange={(e) => setStationCode(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                        <option value="ALL">All Stations</option>
                        {(profile.filterMetadata?.stations || []).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        placeholder="Filter Train No."
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                      <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                        <option value="latest">Sort: Latest First</option>
                        <option value="oldest">Sort: Oldest First</option>
                        <option value="highest_earning">Sort: Highest Earning</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Filter by Customer Name / Mobile..."
                        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={vendorSearch}
                        onChange={(e) => setVendorSearch(e.target.value)}
                        placeholder="Filter by Vendor Kitchen Name..."
                        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Period KPI strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-slate-200"><span className="text-slate-500">Filtered Deliveries</span><p className="text-lg font-extrabold">{pm.totalAssigned}</p></div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200"><span className="text-slate-500">Completed</span><p className="text-lg font-extrabold text-emerald-700">{pm.completed}</p></div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200"><span className="text-slate-500">Cancelled / Failed</span><p className="text-lg font-extrabold text-rose-600">{pm.cancelled + pm.failed}</p></div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200"><span className="text-slate-500">Customer Delivery Fees</span><p className="text-lg font-extrabold text-slate-800">{formatRupees(pm.customerDeliveryChargesPaise)}</p></div>
                    <div className="bg-white p-3 rounded-xl border border-emerald-200"><span className="text-emerald-700 font-semibold">Partner Earnings</span><p className="text-lg font-extrabold text-emerald-700">{formatRupees(pm.totalEarnedPaise)}</p></div>
                  </div>

                  {/* 24-Field Scrollable Table */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                    <table className="w-full text-xs whitespace-nowrap">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2.5 text-left font-semibold">Delivery & Order ID</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Order Date</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Assigned / Accepted</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Pickup / Arrival / Delivered</th>
                          <th className="px-3 py-2.5 text-center font-semibold">Duration</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Customer & Mobile</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Train & Station</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Coach/Seat & PNR</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Vendor Kitchen</th>
                          <th className="px-3 py-2.5 text-center font-semibold">Items</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Order Total</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Payment</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Cust. Del. Fee</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Partner Fee</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Payout</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Proof / Notes</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(profile.deliveryHistory || []).map((row) => (
                          <tr
                            key={row.orderId}
                            onClick={() => setInspectOrderId(row.orderId)}
                            className="hover:bg-sky-50/50 cursor-pointer transition"
                          >
                            <td className="px-3 py-2.5">
                              <div className="font-bold text-slate-900">{row.orderNumber}</div>
                              <div className="font-mono text-[10px] text-slate-500">{row.deliveryId}</div>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">{formatDateTime(row.orderDate)}</td>
                            <td className="px-3 py-2.5 text-[11px] text-slate-600">
                              <div>A: {formatDateTime(row.assignedAt)}</div>
                              <div>Ac: {formatDateTime(row.acceptedAt)}</div>
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-slate-600">
                              <div>P: {formatDateTime(row.pickupAt)}</div>
                              <div>D: {formatDateTime(row.deliveredAt)}</div>
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono font-semibold">
                              {row.deliveryDurationMinutes !== null ? `${row.deliveryDurationMinutes}m` : '—'}
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLE[row.deliveryStatus] || 'bg-slate-100 text-slate-700'}`}>
                                {row.deliveryStatus}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-800">{row.customer?.name}</div>
                              <div className="font-mono text-[10px] text-slate-500">{row.customer?.phone}</div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-800">{row.trainNumber} ({row.stationCode})</div>
                              <div className="text-[10px] text-slate-500 truncate max-w-[140px]">{row.trainName}</div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-800">{row.coach} / {row.seat}</div>
                              <div className="font-mono text-[10px] text-slate-500">{row.pnrNumber}</div>
                            </td>
                            <td className="px-3 py-2.5 font-medium text-slate-800">{row.vendor?.kitchenName}</td>
                            <td className="px-3 py-2.5 text-center font-semibold">{row.itemsCount}</td>
                            <td className="px-3 py-2.5 text-right font-bold text-slate-900">{formatRupees(row.orderTotalPaise)}</td>
                            <td className="px-3 py-2.5">
                              <div className="text-slate-800 font-medium">{row.paymentMethod}</div>
                              <div className="text-[10px] text-slate-500">{row.paymentStatus}</div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-700">{formatRupees(row.customerDeliveryChargePaise)}</td>
                            <td className="px-3 py-2.5 text-right font-bold text-emerald-700">{formatRupees(row.deliveryFeeEarnedPaise)}</td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">{row.payoutStatus}</span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={row.otpVerified ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                                {row.otpVerified ? 'OTP Verified ✓' : 'Pending'}
                              </span>
                              {row.failureReason && <p className="text-[10px] text-red-600 truncate max-w-[120px]">{row.failureReason}</p>}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                onClick={(e) => { e.stopPropagation(); setInspectOrderId(row.orderId); }}
                                className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px] font-semibold hover:bg-sky-700 inline-flex items-center gap-1"
                              >
                                Inspect <ExternalLink className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {(profile.deliveryHistory || []).length === 0 && (
                          <tr>
                            <td colSpan={18} className="px-4 py-10 text-center text-slate-500">
                              No delivery records match your active filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: ACTIVE DELIVERIES */}
              {activeTab === 'active' && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <h3 className="font-sans text-sm font-bold text-slate-900 mb-3">
                    Active In-Progress Deliveries ({profile.activeDeliveries?.length || 0})
                  </h3>
                  {profile.activeDeliveries?.length ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {profile.activeDeliveries.map((ad) => (
                        <div key={ad.orderId} className="p-4 rounded-xl border border-sky-200 bg-sky-50/40 flex items-start justify-between gap-3">
                          <div className="text-xs space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-slate-900 text-sm">{ad.orderNumber}</span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-600 text-white">{ad.deliveryStatus}</span>
                            </div>
                            <p className="text-slate-700 font-medium">Train {ad.trainNumber} • Station {ad.stationCode} • Coach {ad.coach} Seat {ad.seat}</p>
                            <p className="text-slate-600">Passenger: {ad.customer?.name} • Kitchen: {ad.vendor?.kitchenName}</p>
                            <p className="text-slate-500">Assigned: {formatDateTime(ad.assignedAt)}</p>
                          </div>
                          <button
                            onClick={() => setInspectOrderId(ad.orderId)}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 shrink-0"
                          >
                            Live Inspect
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-8 text-center">No active in-transit deliveries assigned right now.</p>
                  )}
                </div>
              )}

              {/* TAB 4: CUSTOMER DETAILS */}
              {activeTab === 'customers' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-semibold">Passenger Name</th>
                        <th className="px-4 py-2.5 text-left font-semibold">Masked Phone</th>
                        <th className="px-4 py-2.5 text-left font-semibold">Masked Email</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Orders Handled</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Completed</th>
                        <th className="px-4 py-2.5 text-left font-semibold">Trains Travelled</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Total Order Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(profile.customerDetails || []).map((c, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-bold text-slate-900">{c.name}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{c.phone}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{c.email}</td>
                          <td className="px-4 py-2.5 text-center font-semibold">{c.deliveriesCount}</td>
                          <td className="px-4 py-2.5 text-center font-semibold text-emerald-700">{c.completedCount}</td>
                          <td className="px-4 py-2.5">{(c.trainsUsed || []).join(', ')}</td>
                          <td className="px-4 py-2.5 text-right font-bold">{formatRupees(c.totalSpentPaise)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 5: TRAIN & JOURNEY DETAILS */}
              {activeTab === 'trains' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-semibold">Train Number & Name</th>
                        <th className="px-4 py-2.5 text-left font-semibold">Delivery Station</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Total Deliveries</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Completed</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Failed / Cancelled</th>
                        <th className="px-4 py-2.5 text-center font-semibold">Avg Handover Time</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Total Earned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(profile.trainJourneyDetails || []).map((t, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-bold text-slate-900">{t.trainNumber} — {t.trainName}</td>
                          <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-bold">{t.stationCode}</span> {t.stationName}</td>
                          <td className="px-4 py-2.5 text-center font-semibold">{t.deliveriesCount}</td>
                          <td className="px-4 py-2.5 text-center font-semibold text-emerald-700">{t.completedCount}</td>
                          <td className="px-4 py-2.5 text-center font-semibold text-rose-600">{t.failedOrCancelled}</td>
                          <td className="px-4 py-2.5 text-center font-mono">{t.avgDeliveryTimeMinutes !== null ? `${t.avgDeliveryTimeMinutes} min` : '—'}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{formatRupees(t.totalEarnedPaise)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 6: PAYMENT & EARNINGS */}
              {activeTab === 'earnings' && (
                <div className="space-y-4">
                  {settlementBanner && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
                      <span>{settlementBanner}</span>
                      <button onClick={() => setSettlementBanner('')} className="underline">Dismiss</button>
                    </div>
                  )}

                  {/* Partner-Wise Financial & Beneficiary Bank Header */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">Beneficiary & Partner Financial Profile</span>
                        <h3 className="font-sans text-base font-extrabold text-slate-900 mt-0.5">
                          {p.fullName} <span className="font-mono text-xs font-semibold text-slate-500">({p.partnerCode})</span>
                        </h3>
                        <p className="text-slate-600 mt-0.5">Mobile: <span className="font-mono">{p.maskedPhone}</span> • Email: {p.maskedEmail}</p>
                      </div>
                      <div className="bg-sky-50/70 px-4 py-3 rounded-xl border border-sky-200 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-bold text-slate-900 flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-sky-600" />
                            {p.bankDetails?.accountHolder || p.fullName} • {p.bankDetails?.bankName || 'Not Provided'}
                          </p>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Bank Sync
                          </span>
                        </div>
                        <p className="font-mono text-slate-700">
                          A/C: <b className="text-slate-900 select-all">{p.bankDetails?.accountNumber || p.bankDetails?.maskedAccountNumber || 'Not Provided'}</b>{' '}
                          | IFSC: <b className="text-sky-700 select-all">{p.bankDetails?.ifsc || 'Not Provided'}</b>
                        </p>
                      </div>
                    </div>

                    {/* 8 Authoritative Earnings & Settlement Summary Counters */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-3 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-500">Completed Drops</span>
                        <p className="text-base font-extrabold text-slate-900 mt-0.5">{profile.financialLedger.summary.completedDeliveries ?? lm.completed}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-500">Total Earnings</span>
                        <p className="text-base font-extrabold text-slate-900 mt-0.5">{formatRupees(profile.financialLedger.summary.lifetimeEarningsPaise)}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                        <span className="text-[11px] text-amber-800 font-semibold">Pending Earnings</span>
                        <p className="text-base font-extrabold text-amber-700 mt-0.5">{formatRupees(profile.financialLedger.summary.pendingSettlementPaise)}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-500">Approved Earnings</span>
                        <p className="text-base font-extrabold text-slate-900 mt-0.5">{formatRupees(profile.financialLedger.summary.approvedEarningsPaise ?? profile.financialLedger.summary.lifetimeEarningsPaise)}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                        <span className="text-[11px] text-blue-700 font-semibold">Processing</span>
                        <p className="text-base font-extrabold text-blue-700 mt-0.5">{formatRupees(profile.financialLedger.summary.processingAmountPaise || 0)}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                        <span className="text-[11px] text-emerald-700 font-semibold">Settled Amount</span>
                        <p className="text-base font-extrabold text-emerald-700 mt-0.5">{formatRupees(profile.financialLedger.summary.settledPaise)}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200">
                        <span className="text-[11px] text-red-700 font-semibold">Failed Payments</span>
                        <p className="text-base font-extrabold text-red-700 mt-0.5">{formatRupees(profile.financialLedger.summary.failedAmountPaise || 0)}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-500">Total Txns</span>
                        <p className="text-base font-extrabold text-slate-900 mt-0.5">{profile.financialLedger.summary.totalTransactions ?? (profile.financialLedger.settlements?.length || 0)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Date Range Filters for Earnings */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex flex-wrap items-center gap-2">
                    {DATE_PRESETS.map((dp) => (
                      <button
                        key={dp.id}
                        onClick={() => setRange(dp.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                          range === dp.id ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {dp.label}
                      </button>
                    ))}
                    {range === 'custom' && (
                      <div className="flex items-center gap-2">
                        <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2 py-1 text-xs border rounded" />
                        <span className="text-xs text-slate-500">to</span>
                        <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2 py-1 text-xs border rounded" />
                      </div>
                    )}
                  </div>

                  {/* 15-Column Delivery-Wise Earning History Table */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                    <table className="w-full text-xs whitespace-nowrap">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2.5 text-left font-semibold">Delivery ID</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Order ID</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Customer</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Train</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Station</th>
                          <th className="px-3 py-2.5 text-center font-semibold">Coach</th>
                          <th className="px-3 py-2.5 text-center font-semibold">Seat</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Delivery Date</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Delivery Time</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Delivery Charge</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Partner Earning</th>
                          <th className="px-3 py-2.5 text-center font-semibold">Payment Status</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Transaction ID</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Payment Date</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(profile.financialLedger.orderEarnings || []).map((row) => {
                          const dObj = row.deliveryDate ? new Date(row.deliveryDate) : null;
                          const canSettle = (row.remainingPayablePaise ?? row.netPartnerEarningPaise) > 0 && row.payoutStatus !== 'PAID';
                          return (
                            <tr key={row.orderId} className="hover:bg-slate-50">
                              <td className="px-3 py-2.5 font-mono font-bold text-slate-900">{row.deliveryId}</td>
                              <td className="px-3 py-2.5 font-mono font-bold text-sky-700">{row.orderNumber}</td>
                              <td className="px-3 py-2.5 font-medium text-slate-800">{row.customerName || 'Passenger'}</td>
                              <td className="px-3 py-2.5">{row.trainNumber} {row.trainName ? `(${row.trainName})` : ''}</td>
                              <td className="px-3 py-2.5 font-semibold">{row.stationCode}</td>
                              <td className="px-3 py-2.5 text-center font-mono">{row.coach || '—'}</td>
                              <td className="px-3 py-2.5 text-center font-mono">{row.seat || '—'}</td>
                              <td className="px-3 py-2.5 text-slate-600">{dObj ? dObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                              <td className="px-3 py-2.5 text-slate-500 font-mono">{dObj ? dObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                              <td className="px-3 py-2.5 text-right">{formatRupees(row.customerDeliveryChargePaise)}</td>
                              <td className="px-3 py-2.5 text-right font-extrabold text-emerald-700">
                                {formatRupees(row.netPartnerEarningPaise)}
                                {row.paidAmountPaise > 0 && row.remainingPayablePaise > 0 && (
                                  <span className="block text-[10px] text-amber-700 font-semibold">
                                    Rem: {formatRupees(row.remainingPayablePaise)}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${PAY_STATUS_STYLE[row.payoutStatus] || 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                                  {row.payoutStatus}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-slate-700">{row.transactionId || '—'}</td>
                              <td className="px-3 py-2.5 text-slate-600">{row.paymentDate ? formatDateTime(row.paymentDate) : '—'}</td>
                              <td className="px-3 py-2.5 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => setInspectOrderId(row.orderId)}
                                    className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                                  >
                                    View
                                  </button>
                                  {row.paymentProofUrl && (
                                    <button
                                      onClick={() => setProofPreviewUrl(row.paymentProofUrl)}
                                      className="px-2 py-1 rounded bg-sky-50 border border-sky-200 text-sky-700 font-semibold hover:bg-sky-100"
                                      title="View uploaded payment proof"
                                    >
                                      Proof
                                    </button>
                                  )}
                                  {canSettle && (
                                    <button
                                      onClick={() => setSettleTargetDelivery(row)}
                                      className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold hover:bg-emerald-700 shadow-xs"
                                    >
                                      Settle Payment
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {(profile.financialLedger.orderEarnings || []).length === 0 && (
                          <tr><td colSpan={15} className="px-4 py-8 text-center text-slate-500">No delivered orders found for settlement in this period.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 7: SETTLEMENT HISTORY & AUDIT TRAIL */}
              {activeTab === 'settlements' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
                    <div>
                      <h3 className="font-sans text-sm font-bold text-slate-900">Permanent Payment Settlement History & Audit Trail</h3>
                      <p className="text-[11px] text-slate-500">Historical transactions are preserved permanently; reversals require an authorized reason and audit entry.</p>
                    </div>
                  </div>
                  <table className="w-full text-xs whitespace-nowrap">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 text-left font-semibold">Settlement ID</th>
                        <th className="px-3 py-2.5 text-left font-semibold">Delivery & Order #</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Orig. Payable</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Amount Paid</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Remaining</th>
                        <th className="px-3 py-2.5 text-left font-semibold">Method & UTR</th>
                        <th className="px-3 py-2.5 text-left font-semibold">Verification & Remarks</th>
                        <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                        <th className="px-3 py-2.5 text-left font-semibold">Submitted By & Date</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Proof / Receipt / Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(profile.financialLedger.settlements || []).map((s) => (
                        <tr key={s._id}>
                          <td className="px-3 py-2.5 font-mono font-bold text-slate-900">{s.settlementId || s.settlementBatchId}</td>
                          <td className="px-3 py-2.5">
                            <span className="font-mono font-semibold text-slate-800">{s.deliveryId || 'Batch'}</span>
                            {s.orderNumber && <span className="block text-[10px] text-sky-700 font-mono">{s.orderNumber}</span>}
                          </td>
                          <td className="px-3 py-2.5 text-right">{formatRupees(s.originalPayablePaise || s.baseEarningsPaise)}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700">{formatRupees(s.paidAmountPaise || s.netPayablePaise)}</td>
                          <td className="px-3 py-2.5 text-right">{formatRupees(s.remainingBalancePaise || 0)}</td>
                          <td className="px-3 py-2.5">
                            <span className="font-bold text-slate-800">{s.paymentMethod || 'IMPS'}</span>
                            <span className="block font-mono text-[10px] text-slate-600">{s.transactionReference || s.utrNumber || '—'}</span>
                          </td>
                          <td className="px-3 py-2.5 max-w-[200px] truncate">
                            <span className="text-[10px] font-semibold text-sky-700 block">Admin Recorded / Proof Submitted</span>
                            <span className="text-[11px] text-slate-600">{s.reversalDetails?.reason ? `Reversal: ${s.reversalDetails.reason}` : (s.adminNotes || '—')}</span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${PAY_STATUS_STYLE[s.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                              {s.status}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-slate-600">
                            <div>{s.submittedByName || 'Super Admin'}</div>
                            <div>{formatDateTime(s.paymentDate || s.settledAt || s.createdAt)}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {s.paymentProofUrl && (
                                <button
                                  onClick={() => setProofPreviewUrl(s.paymentProofUrl)}
                                  className="px-2 py-1 rounded bg-sky-50 border border-sky-200 text-sky-700 font-semibold hover:bg-sky-100 inline-flex items-center gap-1"
                                >
                                  <ImageIcon className="w-3 h-3" /> Proof
                                </button>
                              )}
                              <button
                                onClick={() => handleDownloadSettlementReceipt(s)}
                                className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                              >
                                <FileDown className="w-3 h-3" /> Receipt
                              </button>
                              {['PAID', 'PARTIALLY_PAID', 'PROCESSING'].includes(s.status) && (
                                <button
                                  onClick={() => handleReverseSettlement(s, 'REVERSE')}
                                  className="px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 inline-flex items-center gap-1"
                                  title="Reverse settlement with mandatory audit reason"
                                >
                                  <RotateCcw className="w-3 h-3" /> Reverse
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(profile.financialLedger.settlements || []).length === 0 && (
                        <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-500">No settlement payout transactions have been recorded for this partner yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 8: PERFORMANCE ANALYTICS (3D CHARTS) */}
              {activeTab === 'analytics' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <ThreeDChart
                      type="3d-column"
                      title="Daily Deliveries & Partner Earnings (3D)"
                      subtitle="Interactive Three.js performance breakdown"
                      data={profile.analytics?.dailySeries?.length ? profile.analytics.dailySeries : [{ label: 'No Data', deliveries: 0, earningsRupees: 0 }]}
                      series={[
                        { key: 'deliveries', name: 'Deliveries', color: '#0284c7' },
                        { key: 'earningsRupees', name: 'Earnings (₹)', color: '#10b981' }
                      ]}
                      height={340}
                    />
                    <ThreeDChart
                      type="3d-bar"
                      title="Station-Wise Delivery Volume & Earnings (3D)"
                      subtitle="Performance grouped by railway station code"
                      data={profile.analytics?.stationSeries?.length ? profile.analytics.stationSeries : [{ station: 'No Data', completed: 0, earningsRupees: 0 }]}
                      series={[
                        { key: 'completed', name: 'Completed', color: '#1e4fa3' },
                        { key: 'earningsRupees', name: 'Earnings (₹)', color: '#f59e0b' }
                      ]}
                      height={340}
                    />
                  </div>
                  <ThreeDChart
                    type="3d-donut"
                    title="Order Fulfillment Breakdown (3D)"
                    subtitle="Completed vs Active vs Cancelled vs Failed"
                    data={profile.analytics?.statusBreakdown?.length ? profile.analytics.statusBreakdown : [{ name: 'No Orders', value: 1 }]}
                    series={[{ key: 'value', name: 'Orders', color: '#10b981' }]}
                    height={320}
                  />
                </div>
              )}

              {/* TAB 9: REVIEWS & COMPLAINTS */}
              {activeTab === 'reviews' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <h3 className="font-sans text-sm font-bold text-slate-900 mb-3">
                      Customer Delivery Reviews ({profile.reviewsAndComplaints?.reviews?.length || 0})
                    </h3>
                    <div className="space-y-3">
                      {(profile.reviewsAndComplaints?.reviews || []).map((rv) => (
                        <div key={rv._id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>{rv.customer?.name || 'Passenger'} • {rv.vendor?.kitchenName || ''}</span>
                            <span className="text-amber-600">Delivery ★ {rv.deliveryRating} | Food ★ {rv.foodRating}</span>
                          </div>
                          <p className="text-slate-700 mt-1">{rv.comment || 'No written comment.'}</p>
                        </div>
                      ))}
                      {(profile.reviewsAndComplaints?.reviews || []).length === 0 && (
                        <p className="text-xs text-slate-500 py-6 text-center">No customer reviews linked to this delivery partner yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <h3 className="font-sans text-sm font-bold text-slate-900 mb-3">
                      Linked Support Complaints & Escalations ({profile.reviewsAndComplaints?.tickets?.length || 0})
                    </h3>
                    <div className="space-y-3">
                      {(profile.reviewsAndComplaints?.tickets || []).map((tk) => (
                        <div key={tk._id} className="p-3 bg-rose-50/40 rounded-lg border border-rose-200 text-xs">
                          <div className="flex justify-between font-bold text-slate-900">
                            <span>{tk.ticketNumber} • {tk.subject}</span>
                            <span className="px-2 py-0.5 rounded bg-white border border-rose-200 text-[10px]">{tk.status}</span>
                          </div>
                          <p className="text-slate-600 mt-1">{tk.description}</p>
                        </div>
                      ))}
                      {(profile.reviewsAndComplaints?.tickets || []).length === 0 && (
                        <p className="text-xs text-slate-500 py-6 text-center">No complaints or support incidents recorded.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 10: DOCUMENTS & VERIFICATION */}
              {activeTab === 'documents' && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-sans text-sm font-bold text-slate-900">KYC Documents & Payout Banking Details</h3>
                    <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${profile.documents.isRevealed ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                      {profile.documents.isRevealed ? 'UNMASKED (AUDITED)' : 'SECURITY MASKED'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-slate-500">Aadhaar Number</span>
                      <p className="font-mono font-bold text-slate-900 text-sm mt-1">{profile.documents.aadhaarNumber}</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-slate-500">Driving License</span>
                      <p className="font-mono font-bold text-slate-900 text-sm mt-1">{profile.documents.drivingLicenseNumber}</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-slate-500">Vehicle RC / Reg Number</span>
                      <p className="font-mono font-bold text-slate-900 text-sm mt-1">{profile.documents.vehicleRcNumber}</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-slate-500">Police Verification</span>
                      <p className="font-bold text-slate-900 text-sm mt-1">{profile.documents.policeVerificationStatus}</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 md:col-span-2">
                      <span className="text-slate-500">Bank Account for Settlements</span>
                      <p className="font-bold text-slate-900 text-sm mt-1">
                        {profile.documents.bankDetails.accountHolder} • {profile.documents.bankDetails.bankName}
                      </p>
                      <p className="font-mono text-slate-700 mt-0.5">
                        A/C: {profile.documents.bankDetails.accountNumber} | IFSC: {profile.documents.bankDetails.ifsc}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 11: ACTIVITY TIMELINE */}
              {activeTab === 'timeline' && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <h3 className="font-sans text-sm font-bold text-slate-900 mb-3">
                    Partner Operational & Audit Activity Stream ({profile.activityTimeline?.length || 0})
                  </h3>
                  <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                    {(profile.activityTimeline || []).map((item, idx) => (
                      <div key={item.id || idx} className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-3 ${item.isException ? 'bg-red-50/50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{item.title}</span>
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-600">{item.source}</span>
                          </div>
                          <p className="text-slate-600 mt-0.5">Actor: {item.actor} {item.notes ? `— ${item.notes}` : ''}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono text-slate-500 block">{formatDateTime(item.timestamp)}</span>
                          {item.orderId && (
                            <button
                              onClick={() => setInspectOrderId(item.orderId)}
                              className="text-sky-600 font-semibold hover:underline mt-1"
                            >
                              Inspect Order →
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Nested Delivery Inspection Modal */}
      {inspectOrderId && (
        <DeliveryInspectionModal
          orderId={inspectOrderId}
          availablePartners={availablePartners}
          onClose={() => setInspectOrderId(null)}
          onUpdated={fetchProfile}
        />
      )}

      {/* Manual Payment Settlement Modal */}
      {settleTargetDelivery && (
        <DeliveryPaymentSettlementModal
          partnerId={partnerId}
          orderId={settleTargetDelivery.orderId}
          initialDelivery={settleTargetDelivery}
          partnerName={p?.fullName || ''}
          onClose={() => setSettleTargetDelivery(null)}
          onSuccess={(payload) => {
            setSettleTargetDelivery(null);
            setSettlementBanner(
              `Payment settled (${payload?.settlement?.settlementId || 'Recorded'}). Remaining balance: ₹${((payload?.remainingBalancePaise || 0) / 100).toFixed(2)}. Synced across Admin & Partner portals.`
            );
            fetchProfile();
          }}
        />
      )}

      {/* Payment Screenshot / PDF Proof Preview Lightbox */}
      {proofPreviewUrl && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProofPreviewUrl('')}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="font-sans text-sm font-bold text-slate-900">Uploaded Payment Evidence Preview</h4>
              <div className="flex items-center gap-2">
                <a
                  href={proofPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-sky-600 hover:underline flex items-center gap-1"
                >
                  Open Original <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setProofPreviewUrl('')}
                  className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {proofPreviewUrl.toLowerCase().endsWith('.pdf') ? (
              <iframe src={proofPreviewUrl} title="Payment Proof PDF" className="w-full h-[65vh] rounded-lg border border-slate-200" />
            ) : (
              <img src={proofPreviewUrl} alt="Payment Proof" className="max-h-[70vh] mx-auto rounded-lg object-contain border border-slate-200" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
