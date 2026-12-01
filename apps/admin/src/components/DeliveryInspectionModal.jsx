import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportTableToCSV, exportTableToExcel } from '../utils/excelExport';
import {
  X, Clock, ShieldCheck, ShieldAlert, Eye, EyeOff, Train, MapPin, User, Store,
  Bike, IndianRupee, CheckCircle2, CircleDashed, AlertTriangle, RefreshCw,
  FileDown, FileSpreadsheet, KeyRound, Navigation, AlertOctagon, Send, History
} from 'lucide-react';

const formatRupees = (paise) => `₹${((Number(paise) || 0) / 100).toFixed(2)}`;
const formatDateTime = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const STATUS_BADGES = {
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  DELIVERY_FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  VENDOR_REJECTED: 'bg-red-50 text-red-700 border-red-200',
  REFUNDED: 'bg-purple-50 text-purple-700 border-purple-200',
  ESCALATED: 'bg-amber-50 text-amber-800 border-amber-300',
  PICKED_UP: 'bg-sky-50 text-sky-700 border-sky-200',
  IN_TRANSIT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ARRIVED_AT_STATION: 'bg-blue-50 text-blue-700 border-blue-200'
};

export default function DeliveryInspectionModal({ orderId, onClose, availablePartners = [], onUpdated }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRevealed, setIsRevealed] = useState(false);
  const [revealLoading, setRevealLoading] = useState(false);
  const [timelineTab, setTimelineTab] = useState('chronological'); // chronological | milestones

  // Admin Action States
  const [showReassign, setShowReassign] = useState(false);
  const [newPartnerId, setNewPartnerId] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [forceOverride, setForceOverride] = useState(false);

  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueType, setIssueType] = useState('DELIVERY_DELAY');
  const [issuePriority, setIssuePriority] = useState('HIGH');
  const [issueNotes, setIssueNotes] = useState('');

  const [actionBusy, setActionBusy] = useState(false);
  const [bannerMsg, setBannerMsg] = useState(null);

  const notify = (msg, type = 'success') => {
    setBannerMsg({ msg, type });
    setTimeout(() => setBannerMsg(null), 4000);
  };

  const fetchInspection = useCallback(async (reveal = false) => {
    if (!orderId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/admin/deliveries/${orderId}/inspect`, {
        params: reveal ? { revealSensitive: 'true', purpose: 'Authorized Admin Delivery Inspection' } : {}
      });
      setData(res?.data ?? res);
    } catch (err) {
      setError(err?.message || err?.response?.data?.message || 'Failed to load delivery inspection details.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchInspection(false);
    const unsubscribe = subscribeToRealtimeUpdates((payload) => {
      if (!payload?.orderId || String(payload.orderId) === String(orderId)) {
        fetchInspection(isRevealed);
      }
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [orderId, fetchInspection, isRevealed]);

  const handleToggleReveal = async () => {
    if (isRevealed) {
      setIsRevealed(false);
      fetchInspection(false);
      return;
    }
    const purpose = window.prompt('Enter operational reason to reveal masked PNR & passenger contact (will be immutably audit-logged):', 'Customer & train verification');
    if (!purpose) return;
    setRevealLoading(true);
    try {
      const res = await api.post(`/admin/deliveries/${orderId}/reveal-sensitive`, { purpose });
      setData(res?.data ?? res);
      setIsRevealed(true);
      notify('Sensitive passenger & PNR fields revealed and logged to Audit Trail.');
    } catch (err) {
      notify(err?.message || err?.response?.data?.message || 'Unable to reveal sensitive fields.', 'error');
    } finally {
      setRevealLoading(false);
    }
  };

  const handleReassign = async (e) => {
    e.preventDefault();
    if (!newPartnerId || !reassignReason.trim()) return;
    setActionBusy(true);
    try {
      await api.put(`/admin/orders/${orderId}/reassign-delivery`, {
        newPartnerId,
        reason: reassignReason,
        forceOperationalOverride: forceOverride
      });
      notify('Delivery partner reassigned and event logged.');
      setShowReassign(false);
      setReassignReason('');
      setForceOverride(false);
      await fetchInspection(isRevealed);
      if (onUpdated) onUpdated();
    } catch (err) {
      notify(err?.message || err?.response?.data?.message || 'Reassignment failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleEscalate = async () => {
    const reason = window.prompt('Enter priority escalation reason:', 'Station halt approaching — urgent coordination required');
    if (!reason) return;
    setActionBusy(true);
    try {
      await api.put(`/admin/orders/${orderId}/escalate`, { reason });
      notify('Delivery escalated to priority operations.');
      await fetchInspection(isRevealed);
      if (onUpdated) onUpdated();
    } catch (err) {
      notify(err?.message || err?.response?.data?.message || 'Escalation failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (!issueNotes.trim()) return;
    setActionBusy(true);
    try {
      await api.post(`/admin/deliveries/${orderId}/report-issue`, {
        issueType,
        priority: issuePriority,
        notes: issueNotes
      });
      notify('Operational issue logged and linked support ticket created.');
      setShowIssueForm(false);
      setIssueNotes('');
      await fetchInspection(isRevealed);
    } catch (err) {
      notify(err?.message || err?.response?.data?.message || 'Failed to log issue.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportPDF = () => {
    if (!data) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    doc.setFontSize(15);
    doc.text(`Jain Rail Bhojan — Delivery Audit Report`, 40, 42);
    doc.setFontSize(10);
    doc.text(`Order: ${data.order.orderNumber} (${data.order.deliveryId})   |   Status: ${data.order.orderStatus}`, 40, 60);
    doc.text(`Train: ${data.customerAndJourney.trainNumber} (${data.customerAndJourney.trainName}) • Station: ${data.customerAndJourney.deliveryStationCode}`, 40, 75);
    doc.text(`Passenger: ${data.customerAndJourney.passengerName} (Coach ${data.customerAndJourney.coach}, Seat ${data.customerAndJourney.seat}) • PNR: ${data.customerAndJourney.pnrNumber}`, 40, 90);
    doc.text(`Partner: ${data.partnerEarningsBreakdown.partnerName} (${data.partnerEarningsBreakdown.partnerCode})`, 40, 105);

    autoTable(doc, {
      startY: 122,
      head: [['Timestamp', 'Milestone / Event', 'Actor', 'Notes']],
      body: (data.chronologicalTimeline || []).map((ev) => [
        formatDateTime(ev.timestamp),
        ev.title,
        ev.actor || ev.actorType,
        ev.notes || ''
      ]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [2, 132, 199] }
    });

    const afterTimelineY = doc.lastAutoTable.finalY + 18;
    autoTable(doc, {
      startY: afterTimelineY,
      head: [['Financial Split', 'Amount']],
      body: [
        ['Customer Food Subtotal', formatRupees(data.customerPaymentBreakdown.foodSubtotalPaise)],
        ['Customer Delivery Charge', formatRupees(data.customerPaymentBreakdown.deliveryFeePaise)],
        ['Customer Total Payable', formatRupees(data.customerPaymentBreakdown.totalPayablePaise)],
        ['Delivery Partner Earned Fee', formatRupees(data.partnerEarningsBreakdown.netPartnerEarningPaise)],
        ['Partner Payout Status', data.partnerEarningsBreakdown.payoutStatus]
      ],
      styles: { fontSize: 9, cellPadding: 4 }
    });

    doc.save(`Delivery_Inspection_${data.order.orderNumber}.pdf`);
  };

  const handleExportTimelineCSV = () => {
    if (!data?.chronologicalTimeline) return;
    exportTableToCSV(
      data.chronologicalTimeline.map((t) => ({
        timestamp: formatDateTime(t.timestamp),
        title: t.title,
        eventType: t.eventType,
        actor: t.actor || t.actorType,
        notes: t.notes || '',
        status: t.newStatus || ''
      })),
      `Delivery_Timeline_${data.order.orderNumber}.csv`
    );
  };

  const handleExportTimelineExcel = () => {
    if (!data?.chronologicalTimeline) return;
    exportTableToExcel(
      data.chronologicalTimeline.map((t) => ({
        timestamp: formatDateTime(t.timestamp),
        title: t.title,
        eventType: t.eventType,
        actor: t.actor || t.actorType,
        notes: t.notes || '',
        status: t.newStatus || ''
      })),
      `Delivery_Timeline_${data.order.orderNumber}.xlsx`,
      'Timeline'
    );
  };

  const isPostPickup = ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'].includes(data?.order?.orderStatus);

  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-50 w-full max-w-[1440px] h-[94vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
              <Train className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-sans text-lg font-extrabold text-slate-900">
                  Delivery Inspection: {data?.order?.orderNumber || '...'}
                </h2>
                {data?.order?.deliveryId && (
                  <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-slate-100 text-slate-700 rounded border border-slate-200">
                    {data.order.deliveryId}
                  </span>
                )}
                {data?.order?.orderStatus && (
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${STATUS_BADGES[data.order.orderStatus] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                    {data.order.orderStatus}
                  </span>
                )}
              </div>
              {data && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Train {data.customerAndJourney.trainNumber} ({data.customerAndJourney.trainName}) • Station{' '}
                  <span className="font-semibold text-slate-700">{data.customerAndJourney.deliveryStationCode}</span> • Coach{' '}
                  <span className="font-semibold text-slate-700">{data.customerAndJourney.coach}</span> Seat{' '}
                  <span className="font-semibold text-slate-700">{data.customerAndJourney.seat}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleToggleReveal}
              disabled={revealLoading || loading}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
                isRevealed
                  ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              }`}
            >
              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {isRevealed ? 'Hide Sensitive Data' : 'Reveal PNR & Contact (Audited)'}
            </button>
            <button
              onClick={handleExportTimelineCSV}
              disabled={!data}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1"
            >
              <FileDown className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={handleExportTimelineExcel}
              disabled={!data}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel
            </button>
            <button
              onClick={handleExportPDF}
              disabled={!data}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 flex items-center gap-1"
            >
              <FileDown className="w-3.5 h-3.5" /> PDF Report
            </button>
            <button
              onClick={() => fetchInspection(isRevealed)}
              className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100"
              title="Refresh live data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div className={`px-5 py-2 text-xs font-semibold flex items-center justify-between ${bannerMsg.type === 'error' ? 'bg-red-50 text-red-700 border-b border-red-200' : 'bg-emerald-50 text-emerald-700 border-b border-emerald-200'}`}>
            <span>{bannerMsg.msg}</span>
            <button onClick={() => setBannerMsg(null)} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading && !data ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-500">
              <RefreshCw className="w-7 h-7 animate-spin text-sky-600 mb-2" />
              <p className="text-sm font-medium">Loading end-to-end delivery trace...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-700">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
              <p className="font-semibold">{error}</p>
            </div>
          ) : data && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Left 7 Cols: Timeline, Items, Railway, GPS */}
              <div className="xl:col-span-7 space-y-5">
                {/* Timeline & 30-Step Milestones */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2 bg-slate-50/70">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-sky-600" />
                      <h3 className="font-sans text-sm font-bold text-slate-900">
                        Complete Chronological Delivery Journey Timeline
                      </h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold border border-sky-200">
                        {data.chronologicalTimeline?.length || 0} Recorded Events
                      </span>
                    </div>
                    <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                      <button
                        onClick={() => setTimelineTab('chronological')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition ${timelineTab === 'chronological' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        Recorded Sequence
                      </button>
                      <button
                        onClick={() => setTimelineTab('milestones')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition ${timelineTab === 'milestones' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        Lifecycle Checklist ({data.milestoneChecklist?.filter((m) => m.completed).length}/{data.milestoneChecklist?.length})
                      </button>
                    </div>
                  </div>

                  <div className="p-4 max-h-[420px] overflow-y-auto">
                    {timelineTab === 'chronological' ? (
                      data.chronologicalTimeline?.length ? (
                        <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                          {data.chronologicalTimeline.map((ev, idx) => (
                            <div key={ev.eventId || idx} className="relative">
                              <span
                                className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                  ev.isException
                                    ? 'bg-red-100 border-red-500'
                                    : ev.isLegacyDerived
                                      ? 'bg-slate-100 border-slate-400'
                                      : 'bg-sky-100 border-sky-600'
                                }`}
                              />
                              <div className={`p-3 rounded-lg border ${ev.isException ? 'bg-red-50/60 border-red-200' : 'bg-slate-50/70 border-slate-200'}`}>
                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <div>
                                    <p className="text-sm font-bold text-slate-900">{ev.title}</p>
                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-white border border-slate-200 font-medium text-slate-600">
                                        {ev.actor || ev.actorType}
                                      </span>
                                      {ev.newStatus && (
                                        <span className="text-[11px] font-mono text-sky-700 font-semibold">
                                          {ev.previousStatus ? `${ev.previousStatus} → ${ev.newStatus}` : ev.newStatus}
                                        </span>
                                      )}
                                      {ev.isLegacyDerived && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-semibold">
                                          Legacy State Log
                                        </span>
                                      )}
                                      {ev.isException && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-600 text-white font-semibold">
                                          EXCEPTION
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <span className="text-xs font-mono text-slate-500 shrink-0">
                                    {formatDateTime(ev.timestamp)}
                                  </span>
                                </div>
                                {ev.notes && (
                                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{ev.notes}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500 py-6 text-center">No timeline events recorded for this order.</p>
                      )
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(data.milestoneChecklist || []).map((m, idx) => (
                          <div
                            key={m.key}
                            className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                              m.completed ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-200 opacity-75'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {m.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <CircleDashed className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-800 truncate">{idx + 1}. {m.label}</p>
                                <p className="text-[11px] font-mono text-slate-500">
                                  {m.completed ? formatDateTime(m.timestamp) : 'Not recorded / Pending'}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Railway Tracking & Train Status Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Train className="w-4 h-4 text-indigo-600" />
                      <h3 className="font-sans text-sm font-bold text-slate-900">Railway Integration & Train Halt Tracking</h3>
                    </div>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      data.railwayLiveStatus?.available && !data.railwayLiveStatus?.isFallback
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {data.railwayLiveStatus?.available && !data.railwayLiveStatus?.isFallback ? 'Live Railway Feed' : 'Cached / Stored Schedule'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <p className="text-slate-500">Train</p>
                      <p className="font-bold text-slate-900 mt-0.5">{data.customerAndJourney.trainNumber}</p>
                      <p className="text-slate-600 truncate">{data.customerAndJourney.trainName}</p>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <p className="text-slate-500">Delivery Station</p>
                      <p className="font-bold text-slate-900 mt-0.5">{data.customerAndJourney.deliveryStationCode}</p>
                      <p className="text-slate-600 truncate">{data.customerAndJourney.deliveryStationName}</p>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <p className="text-slate-500">Scheduled / ETA</p>
                      <p className="font-bold text-slate-900 mt-0.5">{data.railwayLiveStatus?.expectedPlatformArrival || 'N/A'}</p>
                      <p className="text-slate-600">Sched: {data.railwayLiveStatus?.scheduledArrival || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <p className="text-slate-500">Delay / Platform</p>
                      <p className={`font-bold mt-0.5 ${(data.railwayLiveStatus?.delayMinutes || 0) > 10 ? 'text-red-600' : 'text-emerald-700'}`}>
                        {data.railwayLiveStatus?.delayMinutes ? `+${data.railwayLiveStatus.delayMinutes} min` : 'On Time'}
                      </p>
                      <p className="text-slate-600">PF: {data.railwayLiveStatus?.platformNumber || 'TBD'}</p>
                    </div>
                  </div>
                </div>

                {/* Ordered Food Items Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                    <h3 className="font-sans text-sm font-bold text-slate-900">Food Items & Satvik Kitchen Preparation</h3>
                    <span className="text-xs text-slate-500">{data.order.items?.length || 0} Dishes</span>
                  </div>
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="text-left px-4 py-2 font-semibold">Item Name</th>
                        <th className="text-center px-3 py-2 font-semibold">Qty</th>
                        <th className="text-right px-3 py-2 font-semibold">Unit Price</th>
                        <th className="text-right px-4 py-2 font-semibold">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.order.items || []).map((item, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2.5 font-medium text-slate-800">
                            {item.name}
                            {item.specialInstructions && (
                              <p className="text-[11px] text-amber-700 mt-0.5">Note: {item.specialInstructions}</p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold">{item.quantity}</td>
                          <td className="px-3 py-2.5 text-right text-slate-600">{formatRupees(item.pricePaise)}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-slate-900">{formatRupees(item.subtotalPaise)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Live GPS Trail */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-sky-600" />
                      <h3 className="font-sans text-sm font-bold text-slate-900">GPS Telemetry & Route Trail</h3>
                    </div>
                    <span className="text-xs text-slate-500">{data.gpsTrackingTrail?.length || 0} Pings</span>
                  </div>
                  {data.gpsTrackingTrail?.length > 0 ? (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                      {data.gpsTrackingTrail.map((ping, idx) => (
                        <div key={idx} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 rounded border border-slate-200 font-mono">
                          <span>Lat: {ping.location?.coordinates?.[1]?.toFixed(5)}, Lng: {ping.location?.coordinates?.[0]?.toFixed(5)}</span>
                          <span className="text-slate-500">{formatDateTime(ping.recordedAt)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-2">
                      No GPS telemetry pings transmitted for this order (partner location pings are retained for active live deliveries).
                    </p>
                  )}
                </div>
              </div>

              {/* Right 5 Cols: Customer/Kitchen, Financial Split, Proof, Admin Actions, Audit Trail */}
              <div className="xl:col-span-5 space-y-5">
                {/* Customer, Journey Seat & Vendor Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-sans text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <User className="w-4 h-4 text-sky-600" /> Passenger & Kitchen Info
                    </h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isRevealed ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                      {isRevealed ? 'AUDITED REVEAL' : 'PII MASKED'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-slate-500">Passenger</p>
                      <p className="font-bold text-slate-900">{data.customerAndJourney.passengerName}</p>
                      <p className="font-mono text-slate-600 mt-0.5">{data.customerAndJourney.passengerPhone}</p>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-slate-500">PNR & Berth</p>
                      <p className="font-mono font-bold text-slate-900">{data.customerAndJourney.pnrNumber}</p>
                      <p className="text-slate-600 mt-0.5">Coach {data.customerAndJourney.coach} • Seat {data.customerAndJourney.seat}</p>
                    </div>
                    <div className="col-span-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-slate-500 flex items-center gap-1"><Store className="w-3.5 h-3.5 text-emerald-600" /> Pickup Kitchen</p>
                        <p className="font-bold text-slate-900 mt-0.5">{data.vendorDetails.kitchenName}</p>
                        <p className="text-slate-600">{data.vendorDetails.address || 'Address on station record'}</p>
                      </div>
                      <span className="font-mono text-slate-600">{data.vendorDetails.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Separated Financials: Customer Payment vs Partner Earnings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Customer Payment Card */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3.5">
                    <h4 className="font-sans text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5 mb-2.5">
                      <IndianRupee className="w-3.5 h-3.5 text-sky-600" /> Customer Payment
                    </h4>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-slate-500">Food Subtotal</span><span className="font-semibold">{formatRupees(data.customerPaymentBreakdown.foodSubtotalPaise)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Discount</span><span className="text-emerald-600 font-semibold">-{formatRupees(data.customerPaymentBreakdown.itemDiscountPaise + data.customerPaymentBreakdown.couponDiscountPaise)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Delivery Charge</span><span className="font-semibold">{formatRupees(data.customerPaymentBreakdown.deliveryFeePaise)}</span></div>
                      <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                        <span>Total Paid</span>
                        <span className="text-sky-700">{formatRupees(data.customerPaymentBreakdown.totalPayablePaise)}</span>
                      </div>
                      <div className="pt-1 text-[11px] text-slate-500">
                        {data.customerPaymentBreakdown.paymentMethod} • <span className="font-semibold text-slate-700">{data.customerPaymentBreakdown.paymentStatus}</span>
                      </div>
                    </div>
                  </div>

                  {/* Partner Earnings Card */}
                  <div className="bg-white rounded-xl border border-emerald-200 shadow-sm p-3.5">
                    <h4 className="font-sans text-xs font-bold text-emerald-900 uppercase tracking-wide flex items-center gap-1.5 mb-2.5">
                      <Bike className="w-3.5 h-3.5 text-emerald-600" /> Partner Earnings
                    </h4>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-slate-500">Delivery Fee Earned</span><span className="font-semibold">{formatRupees(data.partnerEarningsBreakdown.baseDeliveryFeeEarnedPaise)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Incentive / Bonus</span><span className="font-semibold">{formatRupees(data.partnerEarningsBreakdown.incentivesPaise + data.partnerEarningsBreakdown.bonusPaise)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Penalties / Adj.</span><span className="font-semibold text-red-600">{formatRupees(data.partnerEarningsBreakdown.penaltiesPaise)}</span></div>
                      <div className="pt-1.5 border-t border-emerald-200 flex justify-between font-bold text-emerald-900">
                        <span>Net Payable</span>
                        <span className="text-emerald-700">{formatRupees(data.partnerEarningsBreakdown.netPartnerEarningPaise)}</span>
                      </div>
                      <div className="pt-1 text-[11px] text-slate-600">
                        Payout: <span className="font-bold text-emerald-700">{data.partnerEarningsBreakdown.payoutStatus}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* OTP & Delivery Proof Card */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <h3 className="font-sans text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-3">
                    <KeyRound className="w-4 h-4 text-sky-600" /> Handover Proof & OTP Verification
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className={`p-2.5 rounded-lg border ${data.deliveryProof.vendorPickupOtpVerified ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <p className="font-semibold text-slate-700">Kitchen Pickup OTP</p>
                      <p className="font-bold mt-0.5 text-slate-900">
                        {data.deliveryProof.vendorPickupOtpVerified ? 'Verified ✓' : 'Not Verified'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{formatDateTime(data.deliveryProof.vendorPickupVerifiedAt)}</p>
                    </div>
                    <div className={`p-2.5 rounded-lg border ${data.deliveryProof.customerDeliveryOtpVerified ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <p className="font-semibold text-slate-700">Passenger Delivery OTP</p>
                      <p className="font-bold mt-0.5 text-slate-900">
                        {data.deliveryProof.customerDeliveryOtpVerified ? 'Verified ✓' : 'Not Verified'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{formatDateTime(data.deliveryProof.customerDeliveryVerifiedAt)}</p>
                    </div>
                  </div>
                </div>

                {/* Operational Admin Controls */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
                  <h3 className="font-sans text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-sky-600" /> Admin Operational Controls
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {!['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(data.order.orderStatus) && (
                      <button
                        onClick={() => setShowReassign((v) => !v)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700"
                      >
                        Reassign Partner
                      </button>
                    )}
                    <button
                      onClick={handleEscalate}
                      disabled={actionBusy}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 flex items-center gap-1"
                    >
                      <AlertOctagon className="w-3.5 h-3.5" /> Escalate
                    </button>
                    <button
                      onClick={() => setShowIssueForm((v) => !v)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
                    >
                      Report Issue
                    </button>
                  </div>

                  {showReassign && (
                    <form onSubmit={handleReassign} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5 text-xs">
                      {isPostPickup && (
                        <div className="p-2 rounded bg-amber-50 border border-amber-300 text-amber-800 flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>Order is already <b>{data.order.orderStatus}</b> (post-pickup). Reassignment requires explicit operational override.</span>
                        </div>
                      )}
                      <select
                        value={newPartnerId}
                        onChange={(e) => setNewPartnerId(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                      >
                        <option value="">Select approved partner...</option>
                        {availablePartners.filter((p) => p.status === 'APPROVED').map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.fullName} ({p.isOnline ? 'Online' : 'Offline'}) • {(p.assignedStations || p.preferredStations || []).join(', ')}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={reassignReason}
                        onChange={(e) => setReassignReason(e.target.value)}
                        placeholder="Mandatory documented reason (min 8 chars if post-pickup)"
                        required
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                      />
                      {isPostPickup && (
                        <label className="flex items-center gap-2 text-amber-900 font-semibold">
                          <input type="checkbox" checked={forceOverride} onChange={(e) => setForceOverride(e.target.checked)} />
                          Confirm Post-Pickup Operational Override
                        </label>
                      )}
                      <button
                        type="submit"
                        disabled={actionBusy}
                        className="px-3 py-1.5 rounded bg-slate-900 text-white font-semibold hover:bg-slate-800"
                      >
                        Confirm Reassignment
                      </button>
                    </form>
                  )}

                  {showIssueForm && (
                    <form onSubmit={handleReportIssue} className="p-3 bg-rose-50/60 rounded-lg border border-rose-200 space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <select value={issueType} onChange={(e) => setIssueType(e.target.value)} className="px-2 py-1.5 rounded border border-rose-200 bg-white">
                          <option value="DELIVERY_DELAY">Delivery Delay</option>
                          <option value="HANDOVER_DISPUTE">Handover Dispute</option>
                          <option value="PACKAGING_DAMAGE">Packaging Issue</option>
                          <option value="PARTNER_UNREACHABLE">Partner Unreachable</option>
                          <option value="CUSTOMER_NO_SHOW">Passenger Unreachable</option>
                        </select>
                        <select value={issuePriority} onChange={(e) => setIssuePriority(e.target.value)} className="px-2 py-1.5 rounded border border-rose-200 bg-white">
                          <option value="HIGH">Priority: HIGH</option>
                          <option value="URGENT">Priority: URGENT</option>
                          <option value="MEDIUM">Priority: MEDIUM</option>
                        </select>
                      </div>
                      <textarea
                        rows={2}
                        value={issueNotes}
                        onChange={(e) => setIssueNotes(e.target.value)}
                        placeholder="Describe operational incident for audit trail & support ticket..."
                        required
                        className="w-full px-2.5 py-1.5 rounded border border-rose-200 bg-white"
                      />
                      <button
                        type="submit"
                        disabled={actionBusy}
                        className="px-3 py-1.5 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700 flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" /> Log Issue & Create Ticket
                      </button>
                    </form>
                  )}
                </div>

                {/* Immutable Audit Logs on Order */}
                {data.auditLogs?.length > 0 && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                    <h3 className="font-sans text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-2.5">
                      <History className="w-4 h-4 text-slate-600" /> Admin Security & Audit Log
                    </h3>
                    <div className="space-y-2 max-h-36 overflow-y-auto text-xs">
                      {data.auditLogs.map((al) => (
                        <div key={al._id} className="p-2 bg-slate-50 rounded border border-slate-200">
                          <div className="flex justify-between font-semibold text-slate-800">
                            <span>{al.action}</span>
                            <span className="font-mono text-[11px] text-slate-500">{formatDateTime(al.createdAt)}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            By {al.adminName} ({al.role}) {al.notes ? `— ${al.notes}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
