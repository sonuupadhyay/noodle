import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
import {
  X, UploadCloud, FileText, Trash2, CheckCircle2, AlertTriangle,
  IndianRupee, ShieldCheck, RefreshCw, CreditCard, ExternalLink, Image as ImageIcon,
  Copy, Check
} from 'lucide-react';

const PAYMENT_METHODS = [
  { value: 'IMPS', label: 'IMPS (Instant Bank Transfer)' },
  { value: 'NEFT', label: 'NEFT (National Electronic Funds Transfer)' },
  { value: 'RTGS', label: 'RTGS' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Direct Bank Transfer' },
  { value: 'OTHER', label: 'Other Bank Channel' }
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

export default function DeliveryPaymentSettlementModal({
  partnerId,
  orderId,
  initialDelivery = null,
  partnerName = '',
  onClose,
  onSuccess
}) {
  const [loadingPayable, setLoadingPayable] = useState(true);
  const [deliveryRecord, setDeliveryRecord] = useState(initialDelivery);
  const [partnerInfo, setPartnerInfo] = useState(null);

  // Required Manual Settlement Form Fields
  const [amountRupees, setAmountRupees] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('IMPS');
  const [transactionId, setTransactionId] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentTime, setPaymentTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [adminNotes, setAdminNotes] = useState('');

  // Mandatory Payment Screenshot State (persisted via Cloudinary)
  const [proofUrl, setProofUrl] = useState('');
  const [proofPublicId, setProofPublicId] = useState('');
  const [proofFilename, setProofFilename] = useState('');
  const [proofMime, setProofMime] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Optional Receipt PDF State
  const [receiptFileUrl, setReceiptFileUrl] = useState('');
  const [receiptFilename, setReceiptFilename] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [lastBankSyncAt, setLastBankSyncAt] = useState(null);
  const proofInputRef = useRef(null);
  const receiptInputRef = useRef(null);

  const handleCopy = (label, text) => {
    if (!text || text === 'Not Provided') return;
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 1800);
  };

  // Always fetch authoritative payable balance & latest bank details dynamically from backend
  const loadAuthoritativePayable = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingPayable(true);
      setErrorMsg('');
    }
    try {
      const res = await api.get(`/admin/delivery-settlements/partner/${partnerId}`);
      const payload = res?.data ?? res;
      setPartnerInfo(payload.partnerInfo || null);
      setLastBankSyncAt(new Date());
      const found = (payload.allDeliveries || payload.deliveries || []).find(
        (d) => String(d.orderId) === String(orderId)
      );
      if (!found && !silent) {
        setErrorMsg('Authoritative unpaid delivery record could not be located.');
      } else if (found) {
        setDeliveryRecord(found);
        if (!silent) {
          const remRupees = (Number(found.remainingPayablePaise || 0) / 100).toFixed(2);
          setAmountRupees(remRupees);
        }
      }
    } catch (err) {
      if (!silent) {
        setErrorMsg(err?.message || 'Failed to fetch payable balance from backend.');
      }
    } finally {
      if (!silent) setLoadingPayable(false);
    }
  }, [partnerId, orderId]);

  useEffect(() => {
    loadAuthoritativePayable(false);
  }, [loadAuthoritativePayable]);

  // Real-time Socket.IO listener + live 5s sync for partner bank details & balance changes
  useEffect(() => {
    const unsub = subscribeToRealtimeUpdates((payload) => {
      if (!payload?.partnerId || String(payload.partnerId) === String(partnerId)) {
        loadAuthoritativePayable(true);
      }
    });
    const timer = setInterval(() => {
      loadAuthoritativePayable(true);
    }, 5000);
    return () => {
      if (typeof unsub === 'function') unsub();
      clearInterval(timer);
    };
  }, [partnerId, loadAuthoritativePayable]);

  const remainingPayablePaise = Number(deliveryRecord?.remainingPayablePaise || 0);
  const originalPayablePaise = Number(deliveryRecord?.partnerEarningPaise || 0);
  const paidAlreadyPaise = Number(deliveryRecord?.paidAmountPaise || 0);
  const enteredPaise = Math.round((Number(amountRupees) || 0) * 100);
  const remainingAfterSubmitPaise = Math.max(0, remainingPayablePaise - enteredPaise);

  const uploadEvidenceFile = async (file, target = 'proof') => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg('Unsupported file format. Only JPG, JPEG, PNG, and PDF files are allowed.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg('File size exceeds 10MB limit. Please choose a smaller file.');
      return;
    }

    setErrorMsg('');
    if (target === 'proof') {
      setUploadingProof(true);
      setUploadProgress(15);
    } else {
      setUploadingReceipt(true);
    }

    try {
      const formData = new FormData();
      formData.append('proof', file);

      const res = await api.post('/admin/delivery-settlements/upload-proof', formData, {
        onUploadProgress: (evt) => {
          if (target === 'proof' && evt.total) {
            const pct = Math.min(95, Math.round((evt.loaded / evt.total) * 100));
            setUploadProgress(pct);
          }
        }
      });

      const uploaded = res?.data ?? res;
      if (!uploaded?.url || uploaded.url.startsWith('blob:')) {
        throw new Error('Server storage did not return a persistent URL.');
      }

      if (target === 'proof') {
        setProofUrl(uploaded.url);
        setProofPublicId(uploaded.publicId || '');
        setProofFilename(file.name);
        setProofMime(file.type);
        setUploadProgress(100);
      } else {
        setReceiptFileUrl(uploaded.url);
        setReceiptFilename(file.name);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to upload payment evidence to cloud storage.');
    } finally {
      if (target === 'proof') setUploadingProof(false);
      else setUploadingReceipt(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) uploadEvidenceFile(file, 'proof');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (remainingPayablePaise <= 0) {
      setErrorMsg('This delivery is already settled in full and cannot be paid again.');
      return;
    }
    if (!Number.isFinite(enteredPaise) || enteredPaise <= 0) {
      setErrorMsg('Amount being paid must be greater than ₹0.00.');
      return;
    }
    if (enteredPaise > remainingPayablePaise) {
      setErrorMsg(`Amount being paid (₹${(enteredPaise / 100).toFixed(2)}) exceeds remaining payable balance (₹${(remainingPayablePaise / 100).toFixed(2)}).`);
      return;
    }
    if (!transactionId.trim() || transactionId.trim().length < 4) {
      setErrorMsg('Bank Transaction ID / UTR Number is mandatory.');
      return;
    }
    if (!proofUrl || proofUrl.startsWith('blob:')) {
      setErrorMsg('Uploading a real payment screenshot or PDF proof is mandatory.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/admin/delivery-settlements/settle', {
        partnerId,
        orderId,
        amountRupees: Number(amountRupees),
        paymentMethod,
        transactionId: transactionId.trim(),
        paymentDate,
        paymentTime,
        paymentProofUrl: proofUrl,
        paymentProofPublicId: proofPublicId,
        paymentProofFilename: proofFilename,
        receiptFileUrl,
        adminNotes: adminNotes.trim()
      });

      const payload = res?.data ?? res;
      if (onSuccess) onSuccess(payload);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to record delivery payment settlement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white w-full max-w-3xl max-h-[94vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-sans text-base font-extrabold text-slate-900">
                Settle Delivery Partner Payment
              </h3>
              <p className="text-xs text-slate-500">
                Record genuine bank transfer UTR & upload persistent payment proof
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Verification Disclosure Banner */}
          <div className="p-3 rounded-xl bg-[#FFF3F3] border border-[#F1D9DC] text-[#651B2B] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#C94C5A] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Verification Mode: Admin Recorded / Bank Transfer Proof Submitted</p>
              <p className="text-[11px] text-[#8F2638] mt-0.5">
                All settlements require an authentic Bank Transaction / UTR reference and uploaded proof. Original payable amounts are locked from backend ledger records.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loadingPayable ? (
            <div className="py-10 text-center text-slate-500 flex flex-col items-center">
              <RefreshCw className="w-6 h-6 animate-spin text-[#C94C5A] mb-2" />
              <span>Fetching authoritative unpaid balance from backend ledger...</span>
            </div>
          ) : deliveryRecord && (
            <>
              {/* Read-Only Locked Delivery & Beneficiary Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">Delivery Partner</span>
                  <p className="font-bold text-slate-900 mt-0.5">{partnerInfo?.fullName || partnerName}</p>
                  <p className="font-mono text-[10px] text-slate-500">{partnerInfo?.partnerId}</p>
                </div>
                <div>
                  <span className="text-slate-500 block">Delivery ID</span>
                  <p className="font-mono font-bold text-slate-900 mt-0.5">{deliveryRecord.deliveryId}</p>
                </div>
                <div>
                  <span className="text-slate-500 block">Order ID</span>
                  <p className="font-mono font-bold text-[#8F2638] mt-0.5">{deliveryRecord.orderNumber}</p>
                </div>
                <div>
                  <span className="text-slate-500 block">Delivery Date</span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {deliveryRecord.deliveryDate ? new Date(deliveryRecord.deliveryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </p>
                </div>
                {partnerInfo?.bankDetails && (
                  <div className="col-span-2 sm:col-span-4 mt-1 p-3 rounded-xl bg-white border border-[#F1D9DC] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#8F2638] uppercase tracking-wider flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-[#C94C5A]" />
                        Live Beneficiary Bank Details
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Live Synced {lastBankSyncAt ? lastBankSyncAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => loadAuthoritativePayable(true)}
                          className="p-1 rounded border border-slate-200 text-slate-500 hover:bg-slate-50"
                          title="Sync latest bank details"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Account Holder</span>
                        <span className="font-bold text-slate-900">{partnerInfo.bankDetails.accountHolder || 'Not Provided'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Bank Name</span>
                        <span className="font-bold text-slate-900">{partnerInfo.bankDetails.bankName || 'Not Provided'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Bank Account Number</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-extrabold text-slate-900 break-all">
                            {partnerInfo.bankDetails.accountNumber || partnerInfo.bankDetails.maskedAccountNumber || 'Not Provided'}
                          </span>
                          {partnerInfo.bankDetails.accountNumber && partnerInfo.bankDetails.accountNumber !== 'Not Provided' && (
                            <button
                              type="button"
                              onClick={() => handleCopy('ac', partnerInfo.bankDetails.accountNumber)}
                              className="p-1 rounded bg-slate-100 hover:bg-[#FCE8E8] text-slate-600 shrink-0"
                              title="Copy Account Number"
                            >
                              {copiedField === 'ac' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">IFSC Code</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-extrabold text-[#8F2638]">{partnerInfo.bankDetails.ifsc || 'Not Provided'}</span>
                          {partnerInfo.bankDetails.ifsc && partnerInfo.bankDetails.ifsc !== 'Not Provided' && (
                            <button
                              type="button"
                              onClick={() => handleCopy('ifsc', partnerInfo.bankDetails.ifsc)}
                              className="p-1 rounded bg-slate-100 hover:bg-[#FCE8E8] text-slate-600 shrink-0"
                              title="Copy IFSC Code"
                            >
                              {copiedField === 'ifsc' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Authoritative Financial Breakdown (Locked Original Earning) */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <span className="text-slate-500 block">Original Partner Earning</span>
                  <p className="text-base font-extrabold text-slate-900 mt-0.5">₹{(originalPayablePaise / 100).toFixed(2)}</p>
                  <span className="text-[10px] text-slate-400">Backend locked</span>
                </div>
                <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40">
                  <span className="text-emerald-700 block">Already Paid</span>
                  <p className="text-base font-extrabold text-emerald-700 mt-0.5">₹{(paidAlreadyPaise / 100).toFixed(2)}</p>
                  <span className="text-[10px] text-emerald-600">Settled to date</span>
                </div>
                <div className="p-3 rounded-xl border border-amber-300 bg-amber-50">
                  <span className="text-amber-800 font-semibold block">Amount Payable</span>
                  <p className="text-base font-extrabold text-amber-800 mt-0.5">₹{(remainingPayablePaise / 100).toFixed(2)}</p>
                  <span className="text-[10px] text-amber-700">Max eligible now</span>
                </div>
              </div>

              {/* Settlement Entry Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Amount Being Paid (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={(remainingPayablePaise / 100).toFixed(2)}
                    value={amountRupees}
                    onChange={(e) => setAmountRupees(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-slate-900 focus:outline-none focus:border-[#C94C5A]"
                  />
                  <p className="text-[11px] mt-1 font-medium text-slate-600">
                    Remaining balance after payment:{' '}
                    <span className={`font-bold ${remainingAfterSubmitPaise === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      ₹{(remainingAfterSubmitPaise / 100).toFixed(2)} {remainingAfterSubmitPaise === 0 ? '(Marks Delivery PAID)' : '(Partial Settlement)'}
                    </span>
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900 focus:outline-none focus:border-[#C94C5A]"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Bank Transaction ID / UTR Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. UTR429810482910"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:border-[#C94C5A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Payment Date *</label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      required
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-medium text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Payment Time *</label>
                    <input
                      type="time"
                      value={paymentTime}
                      onChange={(e) => setPaymentTime(e.target.value)}
                      required
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-medium text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Mandatory Drag & Drop Payment Screenshot / Proof Upload */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Upload Payment Screenshot / Proof (JPG, PNG, PDF up to 10MB) <span className="text-red-500">*</span>
                </label>

                {!proofUrl ? (
                  <div
                    onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    onClick={() => !uploadingProof && proofInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                      dragActive ? 'border-[#C94C5A] bg-[#FCE8E8]/50' : 'border-slate-300 hover:border-[#C94C5A] hover:bg-slate-50'
                    }`}
                  >
                    <input
                      ref={proofInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                      onChange={(e) => uploadEvidenceFile(e.target.files?.[0], 'proof')}
                    />
                    <UploadCloud className="w-8 h-8 mx-auto text-[#C94C5A] mb-2" />
                    <p className="font-bold text-slate-800">
                      {uploadingProof ? `Uploading evidence (${uploadProgress}%)...` : 'Drag & drop payment screenshot here, or click to browse'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Supported formats: JPG, JPEG, PNG, PDF (stored securely on Cloudinary)</p>
                    {uploadingProof && (
                      <div className="w-48 mx-auto h-2 bg-slate-200 rounded-full overflow-hidden mt-3">
                        <div className="h-full bg-[#C94C5A] transition-all" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {proofMime === 'application/pdf' || proofUrl.toLowerCase().endsWith('.pdf') ? (
                        <div className="w-12 h-12 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                          <FileText className="w-6 h-6" />
                        </div>
                      ) : (
                        <img src={proofUrl} alt="Payment proof preview" className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 shrink-0" /> Payment Evidence Uploaded
                        </p>
                        <p className="text-[11px] text-slate-600 truncate">{proofFilename || 'payment-proof'}</p>
                        <a href={proofUrl} target="_blank" rel="noreferrer" className="text-[11px] text-[#8F2638] font-semibold hover:underline inline-flex items-center gap-1 mt-0.5">
                          Preview Stored File <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => proofInputRef.current?.click()}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => { setProofUrl(''); setProofPublicId(''); setProofFilename(''); }}
                        className="p-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <input
                        ref={proofInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="hidden"
                        onChange={(e) => uploadEvidenceFile(e.target.files?.[0], 'proof')}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Payment Receipt PDF */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Optional Payment Receipt / PDF</label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={receiptInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={(e) => uploadEvidenceFile(e.target.files?.[0], 'receipt')}
                    />
                    <button
                      type="button"
                      onClick={() => receiptInputRef.current?.click()}
                      disabled={uploadingReceipt}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      {uploadingReceipt ? 'Uploading...' : (receiptFilename ? `Attached: ${receiptFilename}` : 'Attach Optional PDF Receipt')}
                    </button>
                    {receiptFileUrl && (
                      <button type="button" onClick={() => { setReceiptFileUrl(''); setReceiptFilename(''); }} className="text-red-600 font-semibold">
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Admin Notes</label>
                  <textarea
                    rows={2}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Optional payout remark visible on settlement receipt..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-[#C94C5A]"
                  />
                </div>
              </div>
            </>
          )}

          {/* Footer Submit Controls */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || loadingPayable || uploadingProof || remainingPayablePaise <= 0}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 shadow-sm"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{submitting ? 'Submitting Settlement...' : 'Submit Payment & Sync Portals'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
