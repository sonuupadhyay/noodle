import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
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
  Check,
  Bike,
  FileSpreadsheet,
  Layers,
  Building2,
  Calendar,
  Plus,
  Trash2,
  History,
  Sparkles,
  Calculator,
  X,
  ChevronRight,
  Download,
  Search,
  Filter,
  Eye,
  RefreshCw,
  Upload,
  FileCheck,
  ExternalLink,
  ChevronLeft,
  AlertTriangle,
  Building,
  CheckCircle,
  Info,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { exportTableToExcel, exportTableToCSV } from '../utils/excelExport';

export default function FinanceView() {
  const location = useLocation();
  const navigate = useNavigate();

  const [data, setData] = useState({ ledgers: [], settlements: [], refunds: [], deliverySummary: {} });
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [commissionForm, setCommissionForm] = useState({
    platformCommissionPercent: 20,
    platformFeeRupees: 10,
    deliveryFeeRupees: 50,
    effectiveDate: new Date().toISOString().slice(0, 10),
    calculationBasis: 'ELIGIBLE_FOOD_SUBTOTAL',
    status: 'ACTIVE',
    changeReason: 'Super Admin dynamic commission rule update'
  });
  const [commissionHistory, setCommissionHistory] = useState([]);
  const [vendorOverrides, setVendorOverrides] = useState([]);
  const [allVendors, setAllVendors] = useState([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [savingCommission, setSavingCommission] = useState(false);

  // Vendor Override State
  const [overrideForm, setOverrideForm] = useState({
    vendorId: '',
    ratePercent: 15,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveUntil: '',
    reason: ''
  });
  const [savingOverride, setSavingOverride] = useState(false);
  const [simSampleAmount, setSimSampleAmount] = useState(1000);

  // ==================== REAL-TIME VENDOR SETTLEMENT DASHBOARD STATE ====================
  const [settlementDashboard, setSettlementDashboard] = useState({
    kpis: {
      totalVendors: 0,
      grossSalesRupees: '0.00',
      commissionRupees: '0.00',
      vendorEarningsRupees: '0.00',
      totalSettledRupees: '0.00',
      totalPendingSettlementRupees: '0.00',
      pendingClearanceCount: 0
    },
    vendors: [],
    pagination: { page: 1, limit: 20, totalRecords: 0, totalPages: 1 },
    charts: { salesTrend: [], vendorSalesComparison: [], settlementDistribution: [] },
    recentSettlements: []
  });
  const [settlementLoading, setSettlementLoading] = useState(false);
  const [settlementPeriod, setSettlementPeriod] = useState('all');
  const [settlementCustomStart, setSettlementCustomStart] = useState('');
  const [settlementCustomEnd, setSettlementCustomEnd] = useState('');
  const [settlementSearch, setSettlementSearch] = useState('');
  const [settlementStatusFilter, setSettlementStatusFilter] = useState('ALL');
  const [settlementPage, setSettlementPage] = useState(1);
  const [settlementSortField, setSettlementSortField] = useState('pendingSettlementPaise');
  const [settlementSortOrder, setSettlementSortOrder] = useState('desc');

  // Settle Payment Modal State
  const [settlingVendor, setSettlingVendor] = useState(null);
  const [settleForm, setSettleForm] = useState({
    amountRupees: '',
    paymentType: 'FULL',
    paymentMethod: 'IMPS',
    transactionReference: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentRemarks: '',
    paymentProofBase64: '',
    paymentProofName: ''
  });
  const [processingSettle, setProcessingSettle] = useState(false);

  // Vendor Detail Profile Drawer State
  const [detailVendorId, setDetailVendorId] = useState(null);
  const [vendorDetailData, setVendorDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailActiveTab, setDetailActiveTab] = useState('orders'); // 'orders' or 'settlements'

  // Payment Proof Receipt Modal
  const [viewingReceiptModal, setViewingReceiptModal] = useState(null);

  // Sync tab with URL query parameter
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = [
      'payments',
      'commission',
      'platform-fees',
      'delivery-charges',
      'vendor-payables',
      'delivery-payables',
      'refunds',
      'gst',
      'settlements',
      'ledgers'
    ];
    if (tab && validTabs.includes(tab)) return tab;
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location.search]);

  // Global ESC key listener to close full screen modals cleanly
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (viewingReceiptModal) setViewingReceiptModal(null);
        else if (settlingVendor) setSettlingVendor(null);
        else if (detailVendorId) setDetailVendorId(null);
        else if (showConfirmModal) setShowConfirmModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingReceiptModal, settlingVendor, detailVendorId, showConfirmModal]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'overview') {
      navigate('/admin/finance');
    } else {
      navigate(`/admin/finance?tab=${tabKey}`);
    }
  };

  const fetchFinance = async () => {
    setLoading(true);
    try {
      const [finRes, commRes] = await Promise.all([
        api.get('/admin/financials'),
        api.get('/admin/commissions')
      ]);

      if (finRes.success && finRes.data) {
        setData(finRes.data);
      }

      if (commRes.success && commRes.data) {
        const g = commRes.data.global || {};
        const activeRate = typeof g.platformCommissionPercent === 'number' ? g.platformCommissionPercent : 20;
        setCommissionForm({
          platformCommissionPercent: activeRate,
          platformFeeRupees: typeof g.platformFeeRupees === 'number' ? g.platformFeeRupees : 10,
          deliveryFeeRupees: typeof g.deliveryFeeRupees === 'number' ? g.deliveryFeeRupees : 50,
          effectiveDate: g.effectiveDate ? new Date(g.effectiveDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          calculationBasis: g.calculationBasis || 'ELIGIBLE_FOOD_SUBTOTAL',
          status: g.status || 'ACTIVE',
          changeReason: ''
        });
        setCommissionHistory(g.history || []);
        setVendorOverrides(commRes.data.vendorOverrides || []);
        setAllVendors(commRes.data.allVendors || []);
      }
    } catch (err) {
      console.error('Failed to load financials', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinance();

    const unsubscribe = subscribeToRealtimeUpdates((eventData) => {
      if (
        eventData?.type === 'GLOBAL_UPDATE' ||
        eventData?.type === 'VENDOR_OVERRIDE' ||
        eventData?.type === 'VENDOR_OVERRIDE_REMOVED' ||
        eventData?.trigger === 'commission_updated' ||
        eventData?.type === 'VENDOR_SETTLEMENT_COMPLETED' ||
        eventData?.trigger === 'settlement_updated' ||
        eventData?.trigger === 'vendor_payment_settled'
      ) {
        fetchFinance();
        fetchSettlementsDashboard();
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const fetchSettlementsDashboard = async () => {
    setSettlementLoading(true);
    try {
      const params = new URLSearchParams({
        period: settlementPeriod,
        search: settlementSearch,
        statusFilter: settlementStatusFilter,
        page: String(settlementPage),
        limit: '20',
        sortField: settlementSortField,
        sortOrder: settlementSortOrder
      });
      if (settlementPeriod === 'custom') {
        if (settlementCustomStart) params.append('startDate', settlementCustomStart);
        if (settlementCustomEnd) params.append('endDate', settlementCustomEnd);
      }
      const res = await api.get(`/admin/settlements/dashboard?${params.toString()}`);
      if (res.success && res.data) {
        setSettlementDashboard(res.data);
      }
    } catch (err) {
      console.error('Failed to load settlement dashboard:', err);
    } finally {
      setSettlementLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlementsDashboard();
  }, [
    settlementPeriod,
    settlementCustomStart,
    settlementCustomEnd,
    settlementSearch,
    settlementStatusFilter,
    settlementPage,
    settlementSortField,
    settlementSortOrder
  ]);

  const handleOpenVendorDetails = async (vendorId) => {
    setDetailVendorId(vendorId);
    setDetailLoading(true);
    setDetailActiveTab('orders');
    try {
      const res = await api.get(`/admin/settlements/vendor/${vendorId}`);
      if (res.success && res.data) {
        setVendorDetailData(res.data);
      }
    } catch (err) {
      alert(err.message || 'Failed to load vendor details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenSettleModal = (vendor) => {
    setSettlingVendor(vendor);
    const pending = Number(vendor.pendingSettlementRupees || 0);
    setSettleForm({
      amountRupees: pending > 0 ? pending.toFixed(2) : '0.00',
      paymentType: 'FULL',
      paymentMethod: 'IMPS',
      transactionReference: '',
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentRemarks: `Vendor disbursement for ${vendor.kitchenName} via bank transfer`,
      paymentProofBase64: '',
      paymentProofName: ''
    });
  };

  const handleProofFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Receipt proof file must be under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSettleForm(prev => ({
        ...prev,
        paymentProofBase64: reader.result,
        paymentProofName: file.name
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitSettlementPayment = async (e) => {
    e.preventDefault();
    if (!settlingVendor) return;

    const amt = Number(settleForm.amountRupees);
    const pending = Number(settlingVendor.pendingSettlementRupees || 0);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid disbursement amount greater than ₹0.');
      return;
    }
    if (amt > pending) {
      alert(`Disbursement amount (₹${amt.toFixed(2)}) cannot exceed available pending balance (₹${pending.toFixed(2)}).`);
      return;
    }
    if (!settleForm.transactionReference.trim()) {
      alert('Bank UTR Number / Transaction Reference is mandatory for banking reconciliation.');
      return;
    }
    if (!settleForm.paymentProofBase64) {
      alert('Mandatory Payment Proof: Please upload the bank transfer voucher or receipt.');
      return;
    }

    setProcessingSettle(true);
    try {
      const payload = {
        vendorId: settlingVendor.vendorId,
        amountRupees: amt,
        paymentMethod: settleForm.paymentMethod,
        transactionReference: settleForm.transactionReference.trim(),
        bankLastFour: settlingVendor.bankDetails?.accountNumber?.slice(-4) || 'XXXX',
        paymentRemarks: settleForm.paymentRemarks,
        paymentDate: settleForm.paymentDate,
        paymentProofBase64: settleForm.paymentProofBase64
      };

      const res = await api.post('/admin/settlements/vendor-payment', payload);
      if (res.success) {
        alert(`Payment of ₹${amt.toFixed(2)} disbursed successfully to ${settlingVendor.kitchenName}!\nSettlement Voucher Ref: ${res.data?.receiptNumber || 'N/A'}`);
        setSettlingVendor(null);
        fetchSettlementsDashboard();
        fetchFinance();
        if (detailVendorId) {
          handleOpenVendorDetails(detailVendorId);
        }
      }
    } catch (err) {
      alert(err.message || 'Payment settlement failed');
    } finally {
      setProcessingSettle(false);
    }
  };

  const handleExportSettlements = (format = 'excel') => {
    const list = settlementDashboard.vendors || [];
    if (list.length === 0) {
      alert('No vendor settlement records to export.');
      return;
    }

    const columns = [
      { key: 'vendorId', label: 'Vendor ID' },
      { key: 'kitchenName', label: 'Kitchen Name' },
      { key: 'ownerName', label: 'Owner Name' },
      { key: 'city', label: 'Station City' },
      { key: 'registeredDate', label: 'Registration Date' },
      { key: 'totalOrders', label: 'Total Orders' },
      { key: 'completedOrders', label: 'Completed Orders' },
      { key: 'grossFoodSalesRupees', label: 'Gross Food Sales (Rs)' },
      { key: 'platformCommissionRupees', label: 'Platform Commission (Rs)' },
      { key: 'netVendorEarningsRupees', label: 'Net Vendor Earnings (Rs)' },
      { key: 'previouslyPaidRupees', label: 'Previously Paid (Rs)' },
      { key: 'pendingSettlementRupees', label: 'Pending Settlement (Rs)' },
      { key: 'lastSettlementDate', label: 'Last Settlement Date' },
      { key: 'settlementStatus', label: 'Settlement Status' },
      { key: 'bankName', label: 'Bank Name' },
      { key: 'accountNumber', label: 'Masked Bank Account' },
      { key: 'ifsc', label: 'Bank IFSC' }
    ];

    const exportRows = list.map(v => ({
      vendorId: String(v.vendorId || '').slice(-8).toUpperCase(),
      kitchenName: v.kitchenName || 'Kitchen Partner',
      ownerName: v.ownerName || 'N/A',
      city: v.city || 'Central',
      registeredDate: v.registeredDate ? new Date(v.registeredDate).toLocaleDateString() : 'N/A',
      totalOrders: v.totalOrders || 0,
      completedOrders: v.completedOrders || 0,
      grossFoodSalesRupees: v.grossFoodSalesRupees || '0.00',
      platformCommissionRupees: v.platformCommissionRupees || '0.00',
      netVendorEarningsRupees: v.netVendorEarningsRupees || '0.00',
      previouslyPaidRupees: v.previouslyPaidRupees || '0.00',
      pendingSettlementRupees: v.pendingSettlementRupees || '0.00',
      lastSettlementDate: v.lastSettlementDate ? new Date(v.lastSettlementDate).toLocaleDateString() : 'None',
      settlementStatus: v.settlementStatus || 'PENDING',
      bankName: v.bankDetails?.bankName || 'Verified Payout Bank',
      accountNumber: v.bankDetails?.accountNumber ? `•••• ${v.bankDetails.accountNumber.slice(-4)}` : 'Not Configured',
      ifsc: v.bankDetails?.ifsc || 'N/A'
    }));

    const dateStr = new Date().toISOString().slice(0, 10);
    if (format === 'excel') {
      exportTableToExcel(exportRows, `vendor_settlements_${settlementPeriod}_${dateStr}.xlsx`, 'Vendor Settlements', columns);
    } else {
      exportTableToCSV(exportRows, `vendor_settlements_${settlementPeriod}_${dateStr}.csv`, columns);
    }
  };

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

  const handlePromptSaveCommission = (e) => {
    e.preventDefault();
    const rate = Number(commissionForm.platformCommissionPercent);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      alert('Commission rate must be a valid percentage between 0% and 100%.');
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmUpdateCommission = async () => {
    setSavingCommission(true);
    try {
      const res = await api.put('/admin/commissions', commissionForm);
      if (res.success && res.data) {
        setShowConfirmModal(false);
        const g = res.data.global || {};
        const savedRate = typeof g.platformCommissionPercent === 'number' ? g.platformCommissionPercent : Number(commissionForm.platformCommissionPercent);
        setCommissionForm(prev => ({
          ...prev,
          platformCommissionPercent: savedRate,
          platformFeeRupees: typeof g.platformFeeRupees === 'number' ? g.platformFeeRupees : prev.platformFeeRupees,
          deliveryFeeRupees: typeof g.deliveryFeeRupees === 'number' ? g.deliveryFeeRupees : prev.deliveryFeeRupees,
          effectiveDate: g.effectiveDate ? new Date(g.effectiveDate).toISOString().slice(0, 10) : prev.effectiveDate,
          calculationBasis: g.calculationBasis || prev.calculationBasis,
          status: g.status || 'ACTIVE',
          changeReason: ''
        }));
        if (g.history) {
          setCommissionHistory(g.history);
        }
        alert(`Platform Commission rules updated to ${savedRate}% successfully!`);
        fetchFinance();
      }
    } catch (err) {
      alert(err.message || 'Failed to update commission parameters');
    } finally {
      setSavingCommission(false);
    }
  };

  const handleSaveVendorOverride = async (e) => {
    e.preventDefault();
    if (!overrideForm.vendorId) {
      alert('Please select a target vendor kitchen.');
      return;
    }
    const rate = Number(overrideForm.ratePercent);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      alert('Commission rate must be between 0% and 100%.');
      return;
    }

    setSavingOverride(true);
    try {
      const res = await api.post('/admin/commissions/vendor-override', overrideForm);
      if (res.success) {
        alert('Vendor-specific commission override applied and vendor notified!');
        setOverrideForm({
          vendorId: '',
          ratePercent: 15,
          effectiveFrom: new Date().toISOString().slice(0, 10),
          effectiveUntil: '',
          reason: ''
        });
        fetchFinance();
      }
    } catch (err) {
      alert(err.message || 'Failed to apply vendor override');
    } finally {
      setSavingOverride(false);
    }
  };

  const handleRemoveVendorOverride = async (vendorId) => {
    if (!window.confirm('Restore this kitchen to the global platform commission baseline?')) return;
    try {
      const res = await api.delete(`/admin/commissions/vendor-override/${vendorId}`);
      if (res.success) {
        alert('Vendor override removed. Kitchen restored to global commission baseline.');
        fetchFinance();
      }
    } catch (err) {
      alert(err.message || 'Failed to remove vendor override');
    }
  };

  const formatPaise = (paise) => `₹${((paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  const pendingSettlements = data.settlements?.filter((s) => s.status !== 'PROCESSED') || [];
  const processedSettlements = data.settlements?.filter((s) => s.status === 'PROCESSED') || [];

  const totalGrossSales = data.settlements?.reduce((sum, s) => sum + (s.grossSalesPaise || 0), 0) || 0;
  const totalCommission = data.settlements?.reduce((sum, s) => sum + (s.commissionDeductedPaise || 0), 0) || 0;
  const totalVendorPayable = data.settlements?.reduce((sum, s) => sum + (s.netPayablePaise || 0), 0) || 0;
  const totalRefunds = data.refunds?.reduce((sum, r) => sum + (r.amountPaise || 0), 0) || 0;

  const activeCommRate = (commissionForm.platformCommissionPercent !== '' && !isNaN(Number(commissionForm.platformCommissionPercent)))
    ? Number(commissionForm.platformCommissionPercent)
    : 20;
  const activeVendorRate = Math.max(0, 100 - activeCommRate);

  const tabs = [
    { id: 'overview', label: '39. Finance Dashboard', icon: DollarSign },
    { id: 'payments', label: '40. Payments & Transactions', icon: CreditCard },
    { id: 'commission', label: `41. Commission Rules (${activeCommRate}%)`, icon: Percent },
    { id: 'platform-fees', label: `42. Platform Fees (₹${commissionForm.platformFeeRupees || 10})`, icon: Layers },
    { id: 'delivery-charges', label: `43. Delivery Charges (₹${commissionForm.deliveryFeeRupees || 50})`, icon: Bike },
    { id: 'vendor-payables', label: `44. Vendor Payables (${activeVendorRate}%)`, icon: ArrowUpRight },
    { id: 'delivery-payables', label: '45. Fleet Payables', icon: ArrowDownLeft },
    { id: 'refunds', label: '46. Refund Management', icon: RotateCcw },
    { id: 'gst', label: '47. GST & Tax Ledgers', icon: FileSpreadsheet },
    { id: 'settlements', label: '48. Settlements & Reconciliation', icon: CheckCircle2 },
    { id: 'ledgers', label: '49. Financial Ledgers', icon: FileText }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Finance & Accounting ERP</h1>
          <p className="text-xs text-gray-500">
            Double-entry ledger accounting, 80/20 vendor settlement approvals, platform commission fee structures & customer refunds
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none border-b border-gray-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-maroon text-white font-bold shadow-xs'
                  : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 39: FINANCE OVERVIEW DASHBOARD */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Gross Food Volume</span>
              <p className="text-xl font-black text-gray-900 mt-1">{formatPaise(totalGrossSales)}</p>
              <span className="text-[10px] text-gray-500">Total passenger meal value</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Platform Revenue (20%)</span>
              <p className="text-xl font-black text-maroon mt-1">{formatPaise(totalCommission)}</p>
              <span className="text-[10px] text-emerald-600 font-semibold">Earned tech commission</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Vendor Payables (80%)</span>
              <p className="text-xl font-black text-green-700 mt-1">{formatPaise(totalVendorPayable)}</p>
              <span className="text-[10px] text-gray-500">Held in escrow for kitchens</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Total Refunds</span>
              <p className="text-xl font-black text-red-700 mt-1">{formatPaise(totalRefunds)}</p>
              <span className="text-[10px] text-red-600 font-semibold">{data.refunds?.length || 0} claims processed</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
              <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
                <CheckCircle2 size={16} className="text-green-600" />
                <span>Pending Vendor Payout Clearances</span>
              </h3>
              <div className="mt-3 space-y-2">
                {pendingSettlements.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">All vendor settlement batches are cleared!</p>
                ) : (
                  pendingSettlements.slice(0, 5).map((s) => (
                    <div key={s._id} className="p-3 bg-cream/30 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-gray-900">{s.vendor?.kitchenName || 'Partner Kitchen'}</p>
                        <span className="text-[10px] text-gray-500">Batch: {s.settlementBatchId}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-700">{formatPaise(s.netPayablePaise)}</p>
                        <button
                          onClick={() => setTab('settlements')}
                          className="text-[10px] text-maroon font-bold hover:underline"
                        >
                          Review & Clear →
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
              <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
                <FileText size={16} className="text-blue-600" />
                <span>Latest General Ledger Postings</span>
              </h3>
              <div className="mt-3 space-y-2">
                {data.ledgers?.slice(0, 5).map((l) => (
                  <div key={l._id} className="p-2.5 border rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono text-[10px] text-gray-400">{new Date(l.createdAt).toLocaleDateString()}</span>
                      <p className="font-medium text-gray-800">{l.description}</p>
                    </div>
                    <span className={`font-bold font-mono ${l.creditPaise ? 'text-green-700' : 'text-red-600'}`}>
                      {l.creditPaise ? `+${formatPaise(l.creditPaise)}` : `-${formatPaise(l.debitPaise)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 41: DYNAMIC COMMISSION RULES & VENDOR OVERRIDES */}
      {activeTab === 'commission' && (
        <div className="space-y-6">
          {/* Main Global Commission Configuration Card */}
          <form onSubmit={handlePromptSaveCommission} className="bg-gradient-to-r from-cream via-cream/80 to-white border-2 border-saffron/40 p-5 rounded-2xl shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-saffron/20 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 bg-maroon text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
                    Platform Revenue Architecture
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                    commissionForm.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                  }`}>
                    Status: {commissionForm.status}
                  </span>
                </div>
                <h2 className="text-base font-bold font-display text-gray-900 mt-1">Dynamic Commission & Fee Split Rules</h2>
                <p className="text-xs text-gray-600 mt-0.5">
                  Platform commission is deducted strictly from the eligible food subtotal. Delivery charges, technology fees, and taxes are managed through dedicated accounting rules and never deducted from kitchen food revenue.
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-white rounded-xl border border-saffron/30">
                <label className="block text-gray-500 font-semibold mb-1">Platform Commission Rate (%)</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={commissionForm.platformCommissionPercent}
                    onChange={(e) => setCommissionForm({ ...commissionForm, platformCommissionPercent: e.target.value })}
                    className="w-20 p-2 border rounded-lg font-bold text-maroon text-base focus:outline-none focus:ring-1 focus:ring-maroon"
                    required
                  />
                  <span className="font-bold text-gray-700">% of Food Subtotal</span>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Vendor Net Share: <strong className="text-green-700">{Math.max(0, 100 - (Number(commissionForm.platformCommissionPercent) || 20))}%</strong></p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-saffron/30">
                <label className="block text-gray-500 font-semibold mb-1">Effective Date</label>
                <div className="flex items-center space-x-1.5">
                  <Calendar size={14} className="text-gray-400" />
                  <input
                    type="date"
                    value={commissionForm.effectiveDate}
                    onChange={(e) => setCommissionForm({ ...commissionForm, effectiveDate: e.target.value })}
                    className="p-1.5 border rounded-lg font-medium text-gray-800 text-xs w-full focus:outline-none focus:ring-1 focus:ring-maroon"
                    required
                  />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Applies to new orders placed on/after date</p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-saffron/30">
                <label className="block text-gray-500 font-semibold mb-1">Calculation Basis</label>
                <select
                  value={commissionForm.calculationBasis}
                  onChange={(e) => setCommissionForm({ ...commissionForm, calculationBasis: e.target.value })}
                  className="w-full p-2 border rounded-lg font-medium text-gray-800 text-xs focus:outline-none focus:ring-1 focus:ring-maroon"
                >
                  <option value="ELIGIBLE_FOOD_SUBTOTAL">Eligible Food Subtotal (Excludes Delivery & Fees)</option>
                  <option value="TOTAL_FOOD_VALUE">Total Food Value (Pure Satvik Items Only)</option>
                </select>
                <p className="text-[10px] text-gray-400 mt-1">Standard decimal-safe formula</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
              <div className="p-3 bg-white rounded-xl border border-saffron/30">
                <label className="block text-gray-500 font-semibold mb-1">Rule Status</label>
                <select
                  value={commissionForm.status}
                  onChange={(e) => setCommissionForm({ ...commissionForm, status: e.target.value })}
                  className="w-full p-2 border rounded-lg font-medium text-gray-800 text-xs focus:outline-none focus:ring-1 focus:ring-maroon"
                >
                  <option value="ACTIVE">ACTIVE (Enforce on checkout)</option>
                  <option value="INACTIVE">INACTIVE (Hold changes)</option>
                </select>
                <p className="text-[10px] text-gray-400 mt-1">Active status enables immediate enforcement</p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-saffron/30 sm:col-span-2">
                <label className="block text-gray-500 font-semibold mb-1">Reason for Change / Admin Note</label>
                <input
                  type="text"
                  value={commissionForm.changeReason}
                  onChange={(e) => setCommissionForm({ ...commissionForm, changeReason: e.target.value })}
                  placeholder="e.g. Festival corridor adjustment, Q4 vendor margin revision..."
                  className="w-full p-2 border rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-maroon"
                  required
                />
                <p className="text-[10px] text-gray-400 mt-1">Recorded in permanent audit log</p>
              </div>
            </div>
          </form>

          {/* Interactive Calculation Simulator (Live Preview) */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
                  <Calculator size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">Dynamic Order Calculation Simulator</h3>
                  <p className="text-xs text-gray-500">Preview live revenue split, GST, and customer checkout before publishing rules</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 text-xs">
                <span className="text-gray-600 font-semibold">Test Food Order: ₹</span>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={simSampleAmount}
                  onChange={(e) => setSimSampleAmount(Math.max(1, Number(e.target.value) || 0))}
                  className="w-24 p-1.5 border rounded-lg font-bold text-gray-900 text-sm focus:outline-none focus:ring-1 focus:ring-maroon text-right"
                />
              </div>
            </div>

            {(() => {
              const food = Number(simSampleAmount) || 1000;
              const rate = (commissionForm.platformCommissionPercent !== '' && !isNaN(Number(commissionForm.platformCommissionPercent)))
                ? Number(commissionForm.platformCommissionPercent)
                : 20;
              const comm = (food * rate) / 100;
              const vendor = food - comm;
              const tech = Number(commissionForm.platformFeeRupees) || 10;
              const delivery = Number(commissionForm.deliveryFeeRupees) || 50;
              const gst = ((comm + tech) * 5) / 100;
              const total = food + tech + delivery + gst;

              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="text-[10px] text-gray-400 font-bold uppercase block">Food Subtotal</span>
                    <span className="text-base font-bold text-gray-900 mt-1 block">₹{food.toFixed(2)}</span>
                    <span className="text-[10px] text-gray-500">100% meal value</span>
                  </div>

                  <div className="p-3 bg-red-50 rounded-xl border border-red-200">
                    <span className="text-[10px] text-red-700 font-bold uppercase block">Commission ({rate}%)</span>
                    <span className="text-base font-bold text-red-700 mt-1 block">₹{comm.toFixed(2)}</span>
                    <span className="text-[10px] text-red-600">Platform revenue</span>
                  </div>

                  <div className="p-3 bg-green-50 rounded-xl border border-green-200">
                    <span className="text-[10px] text-green-800 font-bold uppercase block">Vendor Net ({100 - rate}%)</span>
                    <span className="text-base font-bold text-green-700 mt-1 block">₹{vendor.toFixed(2)}</span>
                    <span className="text-[10px] text-green-700">Kitchen payable</span>
                  </div>

                  <div className="p-3 bg-sky-50 rounded-xl border border-sky-200">
                    <span className="text-[10px] text-sky-800 font-bold uppercase block">Platform Fee</span>
                    <span className="text-base font-bold text-sky-700 mt-1 block">₹{tech.toFixed(2)}</span>
                    <span className="text-[10px] text-sky-600">Tech & coordination</span>
                  </div>

                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <span className="text-[10px] text-amber-900 font-bold uppercase block">Delivery Fee</span>
                    <span className="text-base font-bold text-amber-700 mt-1 block">₹{delivery.toFixed(2)}</span>
                    <span className="text-[10px] text-amber-700">100% to runner</span>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="text-[10px] text-gray-400 font-bold uppercase block">GST (5% Services)</span>
                    <span className="text-base font-bold text-gray-900 mt-1 block">₹{gst.toFixed(2)}</span>
                    <span className="text-[10px] text-gray-500">Tax authority</span>
                  </div>

                  <div className="p-3 bg-maroon/10 rounded-xl border border-maroon/30">
                    <span className="text-[10px] text-maroon font-bold uppercase block">Total Passenger Pay</span>
                    <span className="text-base font-bold text-maroon mt-1 block">₹{total.toFixed(2)}</span>
                    <span className="text-[10px] text-gray-500">Gross checkout</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Section: Vendor-Specific Commission Overrides */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-bold text-sm text-gray-900">Vendor-Specific Commission Overrides</h3>
                <p className="text-xs text-gray-500">
                  Priority Hierarchy: Active vendor-specific override take precedence over global platform commission.
                </p>
              </div>
              <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold rounded-full self-start sm:self-auto">
                {vendorOverrides.length} Active Kitchen Overrides
              </span>
            </div>

            {/* Add Vendor Override Form */}
            <form onSubmit={handleSaveVendorOverride} className="p-4 bg-gray-50 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end">
              <div className="lg:col-span-2">
                <label className="block text-gray-600 font-bold mb-1">Target Vendor Kitchen</label>
                <select
                  value={overrideForm.vendorId}
                  onChange={(e) => setOverrideForm({ ...overrideForm, vendorId: e.target.value })}
                  className="w-full p-2 border rounded-lg bg-white font-medium text-xs focus:outline-none focus:ring-1 focus:ring-maroon"
                  required
                >
                  <option value="">-- Select Approved Vendor Kitchen --</option>
                  {allVendors.map(v => (
                    <option key={v._id} value={v._id}>
                      {v.kitchenName} ({v.ownerName} - {v.city || 'Central'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Override Rate (%)</label>
                <div className="flex items-center space-x-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={overrideForm.ratePercent}
                    onChange={(e) => setOverrideForm({ ...overrideForm, ratePercent: e.target.value })}
                    className="w-full p-2 border rounded-lg font-bold text-maroon text-xs bg-white focus:outline-none focus:ring-1 focus:ring-maroon"
                    required
                  />
                  <span className="text-gray-500 font-bold">%</span>
                </div>
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Effective From</label>
                <input
                  type="date"
                  value={overrideForm.effectiveFrom}
                  onChange={(e) => setOverrideForm({ ...overrideForm, effectiveFrom: e.target.value })}
                  className="w-full p-2 border rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-maroon"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Reason / Contract</label>
                <input
                  type="text"
                  placeholder="e.g. Flagship kitchen, volume deal"
                  value={overrideForm.reason}
                  onChange={(e) => setOverrideForm({ ...overrideForm, reason: e.target.value })}
                  className="w-full p-2 border rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-maroon"
                  required
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={savingOverride}
                  className="w-full py-2 px-3 bg-[#0C4A6E] text-white font-bold rounded-lg hover:bg-sky-900 transition flex items-center justify-center space-x-1"
                >
                  <Plus size={14} />
                  <span>{savingOverride ? 'Applying...' : 'Save Override'}</span>
                </button>
              </div>
            </form>

            {/* Overrides Table */}
            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">Kitchen Name</th>
                    <th className="py-2.5 px-3">Owner & City</th>
                    <th className="py-2.5 px-3">Commission %</th>
                    <th className="py-2.5 px-3">Vendor Share %</th>
                    <th className="py-2.5 px-3">Effective Window</th>
                    <th className="py-2.5 px-3">Contract Reason</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {vendorOverrides.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-6 text-center text-gray-400">
                        No vendor-specific overrides configured. All kitchens operate under the global {activeCommRate}% commission baseline.
                      </td>
                    </tr>
                  ) : (
                    vendorOverrides.map((ov) => (
                      <tr key={ov.vendorId} className="hover:bg-gray-50">
                        <td className="py-2.5 px-3 font-bold text-gray-900">{ov.kitchenName}</td>
                        <td className="py-2.5 px-3 text-gray-600">{ov.ownerName} • {ov.city}</td>
                        <td className="py-2.5 px-3 font-bold text-maroon">{ov.ratePercent}%</td>
                        <td className="py-2.5 px-3 font-bold text-green-700">{ov.vendorSharePercent}%</td>
                        <td className="py-2.5 px-3 text-gray-500 text-[11px]">
                          {ov.effectiveFrom ? new Date(ov.effectiveFrom).toLocaleDateString() : 'Immediate'}
                          {ov.effectiveUntil ? ` to ${new Date(ov.effectiveUntil).toLocaleDateString()}` : ' (Indefinite)'}
                        </td>
                        <td className="py-2.5 px-3 text-gray-700 italic">{ov.reason}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => handleRemoveVendorOverride(ov.vendorId)}
                            className="text-red-600 hover:text-red-800 font-medium text-[11px] underline"
                          >
                            Restore Baseline
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section: Commission Change History Audit Log */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                  <History size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">Commission Change History & Audit Trail</h3>
                  <p className="text-xs text-gray-500">Immutable chronological record of previous commission rules and Super Admin modifications</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gray-500 font-mono">
                {commissionHistory.length} Previous Entries
              </span>
            </div>

            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">Date Modified</th>
                    <th className="py-2.5 px-3">Admin</th>
                    <th className="py-2.5 px-3">Commission %</th>
                    <th className="py-2.5 px-3">Vendor Share %</th>
                    <th className="py-2.5 px-3">Effective Date</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Change Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {commissionHistory.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-6 text-center text-gray-400">
                        No previous commission revisions on record. Current parameters are operating under system defaults.
                      </td>
                    </tr>
                  ) : (
                    commissionHistory.map((h, idx) => (
                      <tr key={idx} className={`hover:bg-gray-50 transition ${h.status === 'ACTIVE' ? 'bg-cream/30' : ''}`}>
                        <td className="py-2.5 px-3 text-gray-500 font-mono text-[11px]">
                          {h.createdAt ? new Date(h.createdAt).toLocaleString() : 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-gray-800">{h.adminName || 'Super Admin'}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-maroon text-sm">{h.platformCommissionPercent}%</span>
                          {h.previousCommissionPercent !== undefined && h.previousCommissionPercent !== null && h.previousCommissionPercent !== h.platformCommissionPercent && (
                            <span className="text-[10px] text-gray-400 block font-normal">was {h.previousCommissionPercent}%</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-green-700 text-sm">{h.vendorSharePercent}%</span>
                          {h.previousVendorSharePercent !== undefined && h.previousVendorSharePercent !== null && h.previousVendorSharePercent !== h.vendorSharePercent && (
                            <span className="text-[10px] text-gray-400 block font-normal">was {h.previousVendorSharePercent}%</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600">
                          {h.effectiveDate ? new Date(h.effectiveDate).toLocaleDateString() : 'Immediate'}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                            h.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : h.status === 'SUPERSEDED'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-gray-100 text-gray-600 border border-gray-200'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${h.status === 'ACTIVE' ? 'bg-emerald-600' : 'bg-gray-400'}`}></span>
                            {h.status || 'SUPERSEDED'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 italic">{h.changeReason || 'Rule adjustment'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Super Admin Confirmation Dialog Modal */}
          {showConfirmModal && createPortal(
            <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/60 z-[99999] flex items-center justify-center p-4 m-0">
              <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="flex items-center space-x-2 text-maroon">
                    <AlertCircle size={20} />
                    <h3 className="font-bold text-base text-gray-900">Confirm Commission Update</h3>
                  </div>
                  <button onClick={() => setShowConfirmModal(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-3 text-xs text-gray-600">
                  <p>
                    You are about to update the global platform commission parameters:
                  </p>

                  <div className="p-3 bg-cream rounded-xl border border-saffron/40 space-y-1.5 font-medium">
                    <div className="flex justify-between">
                      <span className="text-gray-600">New Commission Rate:</span>
                      <strong className="text-maroon font-bold text-sm">{commissionForm.platformCommissionPercent}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vendor Net Share:</span>
                      <strong className="text-green-700 font-bold text-sm">{Math.max(0, 100 - Number(commissionForm.platformCommissionPercent))}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Effective Date:</span>
                      <strong className="text-gray-900">{commissionForm.effectiveDate}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Rule Status:</span>
                      <strong className="text-gray-900">{commissionForm.status}</strong>
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-500">
                    <strong>Note:</strong> Historical orders finalized prior to this update will retain their original rates. Real-time updates will be broadcast to all vendor panels immediately.
                  </p>
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmUpdateCommission}
                    disabled={savingCommission}
                    className="px-4 py-2 bg-maroon hover:bg-red-950 text-white font-bold rounded-xl text-xs shadow transition flex items-center space-x-1"
                  >
                    <Save size={13} />
                    <span>{savingCommission ? 'Broadcasting...' : 'Confirm & Publish Update'}</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
        </div>
      )}

      {/* TAB 40: PAYMENTS & TRANSACTIONS */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Payment Gateway Transactions (Razorpay / UPI / Cards)
            </h3>
            <span className="text-xs text-gray-500 font-medium">{data.ledgers?.filter(l => l.transactionType === 'ORDER_PAYMENT').length || 0} Successful Payments</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Transaction Type</th>
                  <th className="py-3 px-4">Order / Reference</th>
                  <th className="py-3 px-4 text-right">Amount Paid</th>
                  <th className="py-3 px-4 text-center">Gateway Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.ledgers?.filter(l => l.transactionType === 'ORDER_PAYMENT' || l.creditPaise > 0).map((l) => (
                  <tr key={l._id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono text-gray-500">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 font-semibold text-gray-800">{l.transactionType}</td>
                    <td className="py-3 px-4 font-medium text-gray-700">{l.description}</td>
                    <td className="py-3 px-4 text-right font-black font-mono text-green-700">{formatPaise(l.creditPaise || l.debitPaise)}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                        CAPTURED (SUCCESS)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 42: PLATFORM FEES */}
      {activeTab === 'platform-fees' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Platform Technology Fee (Fixed ₹10/Order)</h3>
            <p className="text-xs text-gray-600 mt-2">
              Every order placed on Pavitra Jain Meals includes a nominal technology coordination fee (₹10) dedicated to live train tracking, PNR audits, and runner platform maintenance.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-cream/40 rounded-xl">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Fixed Tech Fee</span>
                <p className="text-lg font-bold text-maroon mt-1">₹{commissionForm.platformFeeRupees}.00</p>
              </div>
              <div className="p-3 bg-cream/40 rounded-xl">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Billing Model</span>
                <p className="text-lg font-bold text-gray-800 mt-1">Non-Commissionable</p>
              </div>
              <div className="p-3 bg-cream/40 rounded-xl">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Accounting Policy</span>
                <p className="text-lg font-bold text-green-700 mt-1">100% Platform Direct</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 43 & 45: DELIVERY CHARGES & FLEET PAYABLES */}
      {(activeTab === 'delivery-charges' || activeTab === 'delivery-payables') && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-gray-500 font-semibold block uppercase text-[10px]">Total Delivery Charges Collected</span>
              <p className="text-xl font-bold text-gray-900 mt-1">
                {formatPaise(data.deliverySummary?.totalDeliveryChargesCollectedPaise)}
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5">Paid by passengers for coach delivery</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-gray-500 font-semibold block uppercase text-[10px]">Total Delivery Partner Earnings</span>
              <p className="text-xl font-bold text-emerald-700 mt-1">
                {formatPaise(data.deliverySummary?.totalDeliveryPartnerEarningsPaise)}
              </p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">100% credited to runners</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm bg-amber-50/20">
              <span className="text-amber-800 font-semibold block uppercase text-[10px]">Pending Delivery Settlements</span>
              <p className="text-xl font-bold text-amber-700 mt-1">
                {formatPaise(data.deliverySummary?.pendingDeliverySettlementsPaise)}
              </p>
              <p className="text-[10px] text-amber-700 mt-0.5">Weekly Tuesday cycle</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-gray-500 font-semibold block uppercase text-[10px]">Completed Settlements</span>
              <p className="text-xl font-bold text-railBlue mt-1">
                {data.deliverySummary?.completedSettlementsCount || 0} batches
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5">Cleared via NEFT / IMPS</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                  Order-Wise Delivery Fee Breakdown & Runner Reconciliation
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Dynamic customer delivery fee matched 1:1 with delivery partner earnings for verified drop-offs.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Kitchen Vendor</th>
                    <th className="py-3 px-4">Delivery Partner</th>
                    <th className="py-3 px-4">Station</th>
                    <th className="py-3 px-4 text-right">Customer Delivery Fee</th>
                    <th className="py-3 px-4 text-right">Partner Earning</th>
                    <th className="py-3 px-4 text-center">Settlement Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(!data.deliverySummary?.recentOrders || data.deliverySummary.recentOrders.length === 0) ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-gray-400">
                        No delivery fee records logged yet.
                      </td>
                    </tr>
                  ) : (
                    data.deliverySummary.recentOrders.map((ord, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-mono font-bold text-gray-900">#{ord.orderNumber}</td>
                        <td className="py-3 px-4 font-bold text-gray-800">{ord.restaurantName}</td>
                        <td className="py-3 px-4 font-semibold text-railBlue">{ord.deliveryPartnerName}</td>
                        <td className="py-3 px-4 font-mono">{ord.deliveryStation}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900">₹{Number(ord.deliveryCharge || 0).toFixed(2)}</td>
                        <td className="py-3 px-4 text-right font-mono font-black text-emerald-700 text-sm">₹{Number(ord.partnerEarnings || 0).toFixed(2)}</td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ord.settlementStatus === 'SETTLED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {ord.settlementStatus || 'PENDING'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 44 & 48: VENDOR PAYABLES & SETTLEMENTS */}
      {(activeTab === 'vendor-payables' || activeTab === 'settlements') && (
        <div className="space-y-6">
          {/* Top Title & Quick Actions */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="p-2 rounded-xl bg-amber-50 text-amber-700 font-bold">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-gray-900 font-display">
                    Vendor Settlement & Financial Reconciliation Hub
                  </h2>
                  <p className="text-xs text-gray-500">
                    Live vendor ledger reconciliation, automated commission deductions, and proof-verified bank disbursement management
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => fetchSettlementsDashboard()}
                disabled={settlementLoading}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition shadow-xs"
                title="Refresh Live Data"
              >
                <RefreshCw size={13} className={settlementLoading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>

              <button
                onClick={() => handleExportSettlements('csv')}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold transition shadow-xs"
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>

              <button
                onClick={() => handleExportSettlements('excel')}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                <FileSpreadsheet size={13} />
                <span>Export Excel (.xlsx)</span>
              </button>
            </div>
          </div>

          {/* 6 Top Financial KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 text-xs">
            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Vendors</span>
                <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700"><Building2 size={14} /></span>
              </div>
              <p className="text-xl font-black text-gray-900 mt-2 font-display">
                {settlementDashboard.kpis?.totalVendors || 0}
              </p>
              <span className="text-[10px] text-gray-500 font-medium">Approved Satvik Kitchens</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Gross Food Sales</span>
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700"><DollarSign size={14} /></span>
              </div>
              <p className="text-xl font-black text-gray-900 mt-2 font-display">
                ₹{Number(settlementDashboard.kpis?.grossSalesRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <span className="text-[10px] text-emerald-600 font-medium">100% customer food value</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Platform Commission</span>
                <span className="p-1.5 rounded-lg bg-red-50 text-red-700"><Percent size={14} /></span>
              </div>
              <p className="text-xl font-black text-maroon mt-2 font-display">
                ₹{Number(settlementDashboard.kpis?.commissionRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <span className="text-[10px] text-gray-500 font-medium">Platform baseline share</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Net Vendor Earnings</span>
                <span className="p-1.5 rounded-lg bg-green-50 text-green-700"><TrendingUp size={14} /></span>
              </div>
              <p className="text-xl font-black text-green-700 mt-2 font-display">
                ₹{Number(settlementDashboard.kpis?.vendorEarningsRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <span className="text-[10px] text-gray-500 font-medium">Vendor payable food share</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Previously Settled</span>
                <span className="p-1.5 rounded-lg bg-sky-50 text-railBlue"><CheckCircle2 size={14} /></span>
              </div>
              <p className="text-xl font-black text-railBlue mt-2 font-display">
                ₹{Number(settlementDashboard.kpis?.totalSettledRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <span className="text-[10px] text-gray-500 font-medium">Disbursed via bank transfer</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-amber-300 shadow-xs bg-amber-50/30 hover:border-amber-400 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Pending Settlement</span>
                <span className="p-1.5 rounded-lg bg-amber-100 text-amber-800"><Clock size={14} /></span>
              </div>
              <p className="text-xl font-black text-amber-700 mt-2 font-display">
                ₹{Number(settlementDashboard.kpis?.totalPendingSettlementRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <span className="text-[10px] font-bold text-amber-800">
                {settlementDashboard.kpis?.pendingClearanceCount || 0} Kitchens Awaiting Payout
              </span>
            </div>
          </div>

          {/* Reporting Controls Bar: Period Selector, Custom Dates, Status & Search */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Period Filter Buttons */}
              <div className="flex items-center flex-wrap gap-1.5 text-xs">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mr-1">Period:</span>
                {[
                  { key: 'all', label: 'All Time' },
                  { key: 'today', label: 'Today' },
                  { key: 'yesterday', label: 'Yesterday' },
                  { key: 'daily', label: 'Daily (7D)' },
                  { key: 'thisweek', label: 'This Week' },
                  { key: 'thismonth', label: 'This Month' },
                  { key: 'last30days', label: 'Last 30 Days' },
                  { key: 'quarterly', label: 'Quarterly' },
                  { key: 'yearly', label: 'Yearly' },
                  { key: 'custom', label: 'Custom Range' }
                ].map((periodItem) => (
                  <button
                    key={periodItem.key}
                    onClick={() => {
                      setSettlementPeriod(periodItem.key);
                      setSettlementPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-bold transition text-xs ${
                      settlementPeriod === periodItem.key
                        ? 'bg-maroon text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {periodItem.label}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-2">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Status:</label>
                <select
                  value={settlementStatusFilter}
                  onChange={(e) => {
                    setSettlementStatusFilter(e.target.value);
                    setSettlementPage(1);
                  }}
                  className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:ring-1 focus:ring-maroon"
                >
                  <option value="ALL">All Statuses ({settlementDashboard.vendors?.length || 0})</option>
                  <option value="PENDING">Pending Settlement</option>
                  <option value="PARTIALLY_PAID">Partially Settled</option>
                  <option value="PAID">Fully Settled</option>
                  <option value="NO_ORDERS">Zero Orders</option>
                </select>
              </div>
            </div>

            {/* Custom Date Range Picker when 'custom' is active */}
            {settlementPeriod === 'custom' && (
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-gray-700">From Date:</span>
                  <input
                    type="date"
                    value={settlementCustomStart}
                    onChange={(e) => setSettlementCustomStart(e.target.value)}
                    className="p-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-gray-700">To Date:</span>
                  <input
                    type="date"
                    value={settlementCustomEnd}
                    onChange={(e) => setSettlementCustomEnd(e.target.value)}
                    className="p-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                  />
                </div>
                <button
                  onClick={() => {
                    setSettlementPage(1);
                    fetchSettlementsDashboard();
                  }}
                  className="px-3 py-1.5 bg-maroon text-white font-bold rounded-lg hover:bg-maroon-dark transition"
                >
                  Apply Date Range
                </button>
              </div>
            )}

            {/* Search Input & Quick Metrics */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1 border-t border-gray-100">
              <div className="relative flex-1 max-w-md">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={settlementSearch}
                  onChange={(e) => {
                    setSettlementSearch(e.target.value);
                    setSettlementPage(1);
                  }}
                  placeholder="Search by kitchen name, owner, city, or phone..."
                  className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-maroon focus:bg-white transition"
                />
              </div>

              <div className="flex items-center space-x-3 text-xs">
                <span className="text-gray-500 font-medium">
                  Showing <strong>{settlementDashboard.vendors?.length || 0}</strong> of <strong>{settlementDashboard.pagination?.totalRecords || 0}</strong> kitchens
                </span>
                <span className="text-gray-300">|</span>
                <div className="flex items-center space-x-1">
                  <span className="text-gray-500">Sort by:</span>
                  <select
                    value={settlementSortField}
                    onChange={(e) => setSettlementSortField(e.target.value)}
                    className="bg-transparent font-bold text-gray-800 focus:outline-none cursor-pointer"
                  >
                    <option value="pendingSettlementPaise">Pending Balance</option>
                    <option value="grossFoodSalesPaise">Gross Sales</option>
                    <option value="totalOrders">Total Orders</option>
                    <option value="kitchenName">Kitchen Name</option>
                  </select>
                  <button
                    onClick={() => setSettlementSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="p-1 hover:bg-gray-100 rounded text-gray-600 font-bold"
                    title="Toggle Sort Order"
                  >
                    {settlementSortOrder === 'asc' ? '↑' : '↓'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Financial Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Sales & Payout Trajectory Chart */}
            <div className="lg:col-span-2 bg-white p-4 rounded-2xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                    Daily Food Volume & Vendor Revenue Trajectory
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Gross customer sales vs Net vendor payable share across completed deliveries
                  </p>
                </div>
                <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                  Live Sync
                </span>
              </div>
              <div className="h-56 w-full text-xs">
                {(!settlementDashboard.charts?.salesTrend || settlementDashboard.charts.salesTrend.length === 0) ? (
                  <div className="h-full flex items-center justify-center text-gray-400">
                    No timeline records logged for the selected period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={settlementDashboard.charts.salesTrend}>
                      <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0C4A6E" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#0C4A6E" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#16A34A" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
                      <YAxis tick={{ fontSize: 10 }} stroke="#9CA3AF" tickFormatter={(v) => `₹${v}`} />
                      <Tooltip formatter={(value) => [`₹${Number(value).toFixed(2)}`, '']} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                      <Area type="monotone" dataKey="grossSales" name="Gross Food Sales" stroke="#0C4A6E" fillOpacity={1} fill="url(#colorSales)" />
                      <Area type="monotone" dataKey="netEarnings" name="Net Vendor Payout" stroke="#16A34A" fillOpacity={1} fill="url(#colorNet)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Top Kitchens Comparison Bar Chart */}
            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b pb-2 mb-3">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                    Top Kitchens by Food Volume
                  </h3>
                  <span className="text-[10px] text-gray-400">Net vs Gross</span>
                </div>
                <div className="h-56 w-full text-xs">
                  {(!settlementDashboard.charts?.vendorSalesComparison || settlementDashboard.charts.vendorSalesComparison.length === 0) ? (
                    <div className="h-full flex items-center justify-center text-gray-400">
                      No kitchen comparison data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={settlementDashboard.charts.vendorSalesComparison} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                        <XAxis type="number" tick={{ fontSize: 9 }} stroke="#9CA3AF" tickFormatter={(v) => `₹${v}`} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} stroke="#6B7280" width={85} />
                        <Tooltip formatter={(v) => [`₹${Number(v).toFixed(2)}`, '']} />
                        <Bar dataKey="sales" name="Gross Food" fill="#CBD5E1" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="earnings" name="Vendor Net" fill="#7F1D1D" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Complete Vendor Settlements Directory Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet size={16} className="text-maroon" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                  Registered & Approved Kitchens Settlement Registry
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {settlementDashboard.kpis?.pendingClearanceCount || 0} Pending Clearance
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {settlementDashboard.kpis?.totalVendors || 0} Total Active Kitchens
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5">Kitchen ID & Name</th>
                    <th className="py-3 px-3">Owner & City</th>
                    <th className="py-3 px-3 text-center">Orders</th>
                    <th className="py-3 px-3 text-right">Gross Sales</th>
                    <th className="py-3 px-3 text-right">Commission</th>
                    <th className="py-3 px-3 text-right">Net Earned</th>
                    <th className="py-3 px-3 text-right">Previously Paid</th>
                    <th className="py-3 px-3.5 text-right font-black">Pending Settlement</th>
                    <th className="py-3 px-3 text-center">Last Payout</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {settlementLoading ? (
                    <tr>
                      <td colSpan="11" className="py-12 text-center text-gray-500">
                        <div className="w-6 h-6 border-2 border-maroon border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                        <p className="font-semibold">Loading real-time vendor settlements...</p>
                      </td>
                    </tr>
                  ) : (!settlementDashboard.vendors || settlementDashboard.vendors.length === 0) ? (
                    <tr>
                      <td colSpan="11" className="py-12 text-center text-gray-400">
                        <FileSpreadsheet size={32} className="mx-auto text-gray-300 mb-2" />
                        <p className="font-semibold text-gray-700">No matching vendor accounts found.</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">Try clearing your search query or setting the period filter to 'All Time'.</p>
                      </td>
                    </tr>
                  ) : (
                    settlementDashboard.vendors.map((v) => {
                      const hasPending = Number(v.pendingSettlementRupees || 0) > 0;
                      return (
                        <tr key={v.vendorId} className="hover:bg-gray-50/80 transition">
                          <td className="py-3 px-3.5">
                            <span className="font-mono text-[10px] text-gray-400 block">
                              #{String(v.vendorId || '').slice(-6).toUpperCase()}
                            </span>
                            <span className="font-bold text-gray-900 text-xs block">
                              {v.kitchenName}
                            </span>
                            <span className="text-[10px] text-gray-500 font-medium">
                              Reg: {v.registeredDate ? new Date(v.registeredDate).toLocaleDateString() : 'N/A'}
                            </span>
                          </td>

                          <td className="py-3 px-3">
                            <span className="font-semibold text-gray-800 block">{v.ownerName}</span>
                            <span className="text-[11px] text-gray-500 flex items-center space-x-1">
                              <span>📍 {v.city || 'Central'}</span>
                            </span>
                          </td>

                          <td className="py-3 px-3 text-center font-mono">
                            <span className="font-bold text-gray-900">{v.completedOrders || 0}</span>
                            <span className="text-[10px] text-gray-400 block">
                              ({v.totalOrders || 0} total)
                            </span>
                          </td>

                          <td className="py-3 px-3 text-right font-mono font-bold text-gray-900">
                            ₹{Number(v.grossFoodSalesRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 px-3 text-right font-mono text-red-700 font-semibold">
                            -₹{Number(v.platformCommissionRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 px-3 text-right font-mono font-bold text-gray-900">
                            ₹{Number(v.netVendorEarningsRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 px-3 text-right font-mono font-bold text-railBlue">
                            ₹{Number(v.previouslyPaidRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 px-3.5 text-right font-mono">
                            {hasPending ? (
                              <span className="inline-block px-2 py-0.5 bg-amber-100 text-amber-900 font-black rounded-lg text-xs shadow-2xs border border-amber-300">
                                ₹{Number(v.pendingSettlementRupees).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-gray-400 font-medium">₹0.00</span>
                            )}
                          </td>

                          <td className="py-3 px-3 text-center text-[11px] font-mono text-gray-600">
                            {v.lastSettlementDate ? new Date(v.lastSettlementDate).toLocaleDateString() : '—'}
                          </td>

                          <td className="py-3 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              v.settlementStatus === 'PAID'
                                ? 'bg-green-100 text-green-800'
                                : v.settlementStatus === 'PARTIALLY_PAID'
                                ? 'bg-blue-100 text-blue-800'
                                : v.settlementStatus === 'PENDING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-600'
                            }`}>
                              {v.settlementStatus === 'NO_ORDERS' ? 'NO SALES' : v.settlementStatus}
                            </span>
                          </td>

                          <td className="py-3 px-3.5 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => handleOpenSettleModal(v)}
                              className={`px-2.5 py-1 text-xs font-bold rounded-lg shadow-xs transition inline-flex items-center space-x-1 ${
                                hasPending
                                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                              }`}
                              title={hasPending ? 'Disburse payment to verified bank' : 'Record manual payout'}
                            >
                              <CreditCard size={11} />
                              <span>{hasPending ? 'Settle Payment' : 'Pay Out'}</span>
                            </button>

                            <button
                              onClick={() => handleOpenVendorDetails(v.vendorId)}
                              className="px-2 py-1 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-xs font-bold transition inline-flex items-center space-x-1"
                              title="View sales summary, orders and settlement history"
                            >
                              <Eye size={11} />
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {settlementDashboard.pagination?.totalPages > 1 && (
              <div className="p-3 border-t bg-gray-50 flex items-center justify-between text-xs text-gray-600">
                <span>
                  Page <strong>{settlementDashboard.pagination?.page}</strong> of <strong>{settlementDashboard.pagination?.totalPages}</strong> ({settlementDashboard.pagination?.totalRecords} records)
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    disabled={settlementDashboard.pagination?.page <= 1}
                    onClick={() => setSettlementPage(prev => Math.max(1, prev - 1))}
                    className="px-2.5 py-1 bg-white border rounded-lg hover:bg-gray-100 disabled:opacity-40 font-bold"
                  >
                    Previous
                  </button>
                  <button
                    disabled={settlementDashboard.pagination?.page >= settlementDashboard.pagination?.totalPages}
                    onClick={() => setSettlementPage(prev => prev + 1)}
                    className="px-2.5 py-1 bg-white border rounded-lg hover:bg-gray-100 disabled:opacity-40 font-bold"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Historical Weekly Payout Batches Section (Preserved for compatibility) */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                  Weekly Auto-Compiled Batches & Historical Statements
                </h3>
                <p className="text-[11px] text-gray-400">
                  Batches auto-compiled every Monday morning for recurring scheduled deposits
                </p>
              </div>
              <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                {pendingSettlements.length} Batches Pending Approval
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
                    <th className="py-3 px-4">Commission</th>
                    <th className="py-3 px-4">Net Payout</th>
                    <th className="py-3 px-4">Status & UTR</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.settlements?.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-6 text-center text-gray-400 text-xs">
                        No weekly compiled batches logged yet. All on-demand disbursements appear in the live registry above.
                      </td>
                    </tr>
                  ) : (
                    data.settlements?.map((s) => (
                      <tr key={s._id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-mono font-bold text-gray-900">{s.settlementBatchId}</td>
                        <td className="py-3 px-4 font-bold text-gray-800">{s.vendor?.kitchenName || 'Kitchen Partner'}</td>
                        <td className="py-3 px-4 font-semibold text-gray-600">{s.orderCount}</td>
                        <td className="py-3 px-4 font-bold text-gray-900">{formatPaise(s.grossSalesPaise)}</td>
                        <td className="py-3 px-4 text-red-600 font-semibold">-{formatPaise(s.commissionDeductedPaise)}</td>
                        <td className="py-3 px-4 text-green-700 font-black text-sm">{formatPaise(s.netPayablePaise)}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.status === 'PROCESSED' || s.status === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {s.status}
                          </span>
                          {s.utrNumber && <p className="text-[10px] font-mono text-gray-500 mt-0.5">UTR: {s.utrNumber}</p>}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {s.status !== 'PROCESSED' && s.status !== 'PAID' ? (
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
        </div>
      )}

      {/* TAB 46: REFUND MANAGEMENT */}
      {activeTab === 'refunds' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Customer Disputed / Cancelled Order Refunds
            </h3>
            <span className="text-xs bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded-full">
              {data.refunds?.length || 0} Refunds Processed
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
                {(!data.refunds || data.refunds.length === 0) ? (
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

      {/* TAB 47: GST & TAX MANAGEMENT */}
      {activeTab === 'gst' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Goods and Services Tax (GST) Filing Schedule</h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Food Item GST (Restaurant)</span>
                <p className="text-base font-bold text-gray-900 mt-1">5% (Composite / Regular)</p>
                <span className="text-[10px] text-gray-400">Included in vendor price</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl border">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Platform Tech Fee GST</span>
                <p className="text-base font-bold text-maroon mt-1">18% SAC 998315</p>
                <span className="text-[10px] text-gray-400">E-commerce facilitation fee</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl border">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Delivery Runner Services</span>
                <p className="text-base font-bold text-green-700 mt-1">Exempt / Individual</p>
                <span className="text-[10px] text-gray-400">Direct courier payout</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 49: FINANCIAL LEDGERS */}
      {activeTab === 'ledgers' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
              Multi-Entry Reconcilable General Ledger
            </h3>
            <span className="text-xs text-gray-500 font-medium">{data.ledgers?.length || 0} Transactions</span>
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
                {(!data.ledgers || data.ledgers.length === 0) ? (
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
      {/* ========================================================================= */}
      {/* MODAL 1: SETTLE VENDOR PAYMENT (FULL SCREEN WORKSPACE)                    */}
      {/* ========================================================================= */}
      {settlingVendor && createPortal(
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[99999] bg-[#F8F9FA] flex flex-col overflow-hidden m-0 p-0">
          {/* Full Screen Top Navigation Bar */}
          <div className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between shadow-xs shrink-0">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-2xl bg-emerald-700 text-white shadow-xs">
                <CreditCard size={22} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-lg text-gray-900 font-display">
                    Disburse Vendor Bank Settlement
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Full Screen Banking Workspace
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Direct banking payout to verified kitchen account with mandatory UTR & receipt audit proof
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <span className="hidden sm:inline-block font-mono text-xs text-gray-500 bg-gray-100 px-3 py-1.5 rounded-xl border">
                Vendor: <strong>{settlingVendor.kitchenName}</strong> (#{String(settlingVendor.vendorId).slice(-6).toUpperCase()})
              </span>
              <button
                onClick={() => setSettlingVendor(null)}
                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition flex items-center space-x-1"
                title="Close Full Screen"
              >
                <X size={16} />
                <span>Close (ESC)</span>
              </button>
            </div>
          </div>

          {/* Full Screen Body with 2-Column Responsive Layout */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-8">
            <form onSubmit={handleSubmitSettlementPayment} className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Vendor Profile, Verified Bank & Live Ledger Summary (lg:col-span-5) */}
              <div className="lg:col-span-5 space-y-4">
                {/* Outstanding Balance Banner */}
                <div className="p-5 bg-gradient-to-br from-amber-500 to-amber-600 rounded-3xl text-white shadow-md space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-100 block">
                    Outstanding Payable Balance
                  </span>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-3xl font-black font-mono font-display">
                      ₹{Number(settlingVendor.pendingSettlementRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-amber-100 font-medium">Awaiting Payout</span>
                  </div>
                  <p className="text-[11px] text-amber-100/90 pt-1 border-t border-amber-400/40">
                    Net vendor earnings from completed deliveries minus historical disbursements
                  </p>
                </div>

                {/* Vendor Kitchen Information Card */}
                <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b pb-2.5">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Partner Kitchen Dossier
                    </span>
                    <span className="font-mono text-xs font-bold text-maroon">
                      #{String(settlingVendor.vendorId).slice(-8).toUpperCase()}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Kitchen Name:</span>
                      <strong className="text-gray-900">{settlingVendor.kitchenName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Owner Name:</span>
                      <strong className="text-gray-900">{settlingVendor.ownerName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Station / City:</span>
                      <strong className="text-gray-900">📍 {settlingVendor.city || 'Central'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Registration Date:</span>
                      <span className="text-gray-700 font-mono">
                        {settlingVendor.registeredDate ? new Date(settlingVendor.registeredDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Completed Orders:</span>
                      <span className="font-mono font-bold text-gray-900">{settlingVendor.completedOrders || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Verified Payout Bank Card */}
                <div className="bg-white p-5 rounded-3xl border border-sky-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b pb-2.5">
                    <span className="text-xs font-bold text-sky-800 uppercase tracking-wider flex items-center space-x-1">
                      <ShieldCheck size={14} className="text-sky-700" />
                      <span>Verified Beneficiary Bank</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                      Active
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Bank Name:</span>
                      <strong className="text-gray-900">{settlingVendor.bankDetails?.bankName || 'Verified Payout Account'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Account Number:</span>
                      <strong className="text-gray-900 font-mono">
                        •••• •••• {settlingVendor.bankDetails?.accountNumber?.slice(-4) || 'XXXX'}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">IFSC Code:</span>
                      <strong className="text-gray-900 font-mono">{settlingVendor.bankDetails?.ifsc || 'N/A'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Account Holder:</span>
                      <span className="text-gray-800 font-medium">
                        {settlingVendor.bankDetails?.accountHolderName || settlingVendor.ownerName}
                      </span>
                    </div>
                    {settlingVendor.bankDetails?.branch && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Branch:</span>
                        <span className="text-gray-700">{settlingVendor.bankDetails.branch}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Disbursement Form (lg:col-span-7) */}
              <div className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-gray-200 shadow-xs space-y-5">
                <div className="border-b pb-3">
                  <h4 className="font-bold text-sm text-gray-900 uppercase tracking-wider">
                    Bank Transfer Parameters & Audit Documentation
                  </h4>
                  <p className="text-xs text-gray-500">
                    Configure payment amount, banking channel, UTR number, and attach transfer proof voucher
                  </p>
                </div>

                {/* Settlement Mode Toggle */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">
                    Settlement Mode
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSettleForm(prev => ({
                          ...prev,
                          paymentType: 'FULL',
                          amountRupees: Number(settlingVendor.pendingSettlementRupees || 0).toFixed(2)
                        }));
                      }}
                      className={`p-3 rounded-2xl font-bold border transition text-left flex items-center justify-between ${
                        settleForm.paymentType === 'FULL'
                          ? 'bg-maroon text-white border-maroon shadow-xs'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <div>
                        <span className="block text-xs">Full Outstanding Payout</span>
                        <span className={`text-[11px] block mt-0.5 ${settleForm.paymentType === 'FULL' ? 'text-amber-200' : 'text-gray-500'}`}>
                          ₹{Number(settlingVendor.pendingSettlementRupees || 0).toFixed(2)}
                        </span>
                      </div>
                      <CheckCircle2 size={18} className={settleForm.paymentType === 'FULL' ? 'text-amber-300' : 'text-gray-300'} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSettleForm(prev => ({
                          ...prev,
                          paymentType: 'PARTIAL'
                        }));
                      }}
                      className={`p-3 rounded-2xl font-bold border transition text-left flex items-center justify-between ${
                        settleForm.paymentType === 'PARTIAL'
                          ? 'bg-maroon text-white border-maroon shadow-xs'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <div>
                        <span className="block text-xs">Partial Settlement</span>
                        <span className={`text-[11px] block mt-0.5 ${settleForm.paymentType === 'PARTIAL' ? 'text-amber-200' : 'text-gray-500'}`}>
                          Custom amount entry
                        </span>
                      </div>
                      <CheckCircle2 size={18} className={settleForm.paymentType === 'PARTIAL' ? 'text-amber-300' : 'text-gray-300'} />
                    </button>
                  </div>
                </div>

                {/* Amount to Pay & Payment Method */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                      Disbursement Amount (₹) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-gray-500 font-bold text-base">₹</span>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        max={Number(settlingVendor.pendingSettlementRupees || 9999999)}
                        value={settleForm.amountRupees}
                        onChange={(e) => setSettleForm({ ...settleForm, amountRupees: e.target.value })}
                        className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-xl font-mono font-bold text-gray-900 text-base focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon"
                        placeholder="0.00"
                        required
                      />
                    </div>
                    <span className="text-[11px] text-gray-500 mt-1 block font-medium">
                      Maximum allowable: ₹{Number(settlingVendor.pendingSettlementRupees || 0).toFixed(2)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                      Transfer Channel / Method *
                    </label>
                    <select
                      value={settleForm.paymentMethod}
                      onChange={(e) => setSettleForm({ ...settleForm, paymentMethod: e.target.value })}
                      className="w-full p-2.5 border border-gray-300 rounded-xl font-bold text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon bg-white"
                    >
                      <option value="IMPS">IMPS (Immediate Payment Service - 24/7)</option>
                      <option value="NEFT">NEFT (National Electronic Funds Transfer)</option>
                      <option value="RTGS">RTGS (Real Time Gross Settlement)</option>
                      <option value="UPI">UPI Direct Beneficiary VPA</option>
                      <option value="DIRECT_BANK_TRANSFER">Direct Corporate Banking Wire / Portal</option>
                    </select>
                  </div>
                </div>

                {/* Bank UTR Reference & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                      Bank UTR / Transaction Reference Number *
                    </label>
                    <input
                      type="text"
                      value={settleForm.transactionReference}
                      onChange={(e) => setSettleForm({ ...settleForm, transactionReference: e.target.value })}
                      placeholder="e.g. UTR202611280918237"
                      className="w-full p-2.5 border border-gray-300 rounded-xl font-mono font-bold text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon"
                      required
                    />
                    <span className="text-[10px] text-gray-400 mt-0.5 block">Official banking transaction reference issued by transferring bank</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                      Transfer Value Date *
                    </label>
                    <input
                      type="date"
                      value={settleForm.paymentDate}
                      onChange={(e) => setSettleForm({ ...settleForm, paymentDate: e.target.value })}
                      className="w-full p-2.5 border border-gray-300 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon"
                      required
                    />
                  </div>
                </div>

                {/* Mandatory Payment Proof Upload */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                    Bank Transfer Proof / Receipt Voucher (Mandatory) *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-2xl p-5 bg-gray-50/70 text-center hover:bg-gray-100 transition">
                    <input
                      type="file"
                      id="paymentProofFileFullscreen"
                      accept="image/*,application/pdf"
                      onChange={handleProofFileChange}
                      className="hidden"
                    />
                    <label htmlFor="paymentProofFileFullscreen" className="cursor-pointer block">
                      <Upload size={28} className="mx-auto text-maroon mb-1.5" />
                      <span className="text-sm font-bold text-maroon hover:underline block">
                        {settleForm.paymentProofName ? settleForm.paymentProofName : 'Click or Drag & Drop Bank Transfer Receipt Voucher'}
                      </span>
                      <span className="text-xs text-gray-400 block mt-1">
                        Accepts JPG, PNG, WebP or PDF voucher (Stored securely in Cloudinary)
                      </span>
                    </label>

                    {/* Live Receipt Thumbnail Preview */}
                    {settleForm.paymentProofBase64 && (
                      <div className="mt-3.5 p-3 bg-white rounded-2xl border border-gray-200 inline-flex items-center space-x-3 shadow-xs">
                        {settleForm.paymentProofBase64.startsWith('data:image/') ? (
                          <img
                            src={settleForm.paymentProofBase64}
                            alt="Receipt Preview"
                            className="w-16 h-16 object-cover rounded-xl border border-gray-200"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-red-50 text-red-700 rounded-xl flex items-center justify-center font-bold text-xs border border-red-200">
                            PDF
                          </div>
                        )}
                        <div className="text-left">
                          <span className="text-xs font-bold text-gray-900 block truncate max-w-sm">{settleForm.paymentProofName}</span>
                          <span className="text-[11px] text-green-700 font-bold flex items-center space-x-1 mt-0.5">
                            <CheckCircle2 size={13} />
                            <span>Proof Attached & Ready for Cloud Upload</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSettleForm(prev => ({ ...prev, paymentProofBase64: '', paymentProofName: '' }))}
                          className="text-gray-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-gray-100"
                          title="Remove attachment"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                    Settlement Remarks / Internal Audit Notes
                  </label>
                  <input
                    type="text"
                    value={settleForm.paymentRemarks}
                    onChange={(e) => setSettleForm({ ...settleForm, paymentRemarks: e.target.value })}
                    placeholder="e.g. Weekly net clearance for Nov 2026 orders"
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon"
                  />
                </div>
              </div>

              {/* Invisible submit button to allow Enter key submit */}
              <button type="submit" className="hidden" />
            </form>
          </div>

          {/* Sticky Fullscreen Footer */}
          <div className="bg-white border-t border-gray-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg shrink-0">
            <div className="flex items-center space-x-2 text-xs text-gray-600">
              <ShieldCheck size={16} className="text-emerald-700" />
              <span>
                Verified Beneficiary Account • A double-entry ledger debit will be finalized upon confirmation
              </span>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setSettlingVendor(null)}
                disabled={processingSettle}
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmitSettlementPayment}
                disabled={processingSettle}
                className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm shadow-md transition flex items-center space-x-2 disabled:opacity-50"
              >
                <Check size={16} />
                <span>
                  {processingSettle
                    ? 'Recording Disbursement & Ledger...'
                    : `Confirm & Disburse ₹${Number(settleForm.amountRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: VENDOR FINANCIAL PROFILE & BREAKDOWN (FULL SCREEN WORKSPACE)     */}
      {/* ========================================================================= */}
      {detailVendorId && createPortal(
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[99999] bg-[#F8F9FA] flex flex-col overflow-hidden m-0 p-0">
          {/* Full Screen Top Navigation Bar */}
          <div className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between shadow-xs shrink-0">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-2xl bg-maroon text-white font-bold shadow-xs">
                <Building2 size={22} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-lg text-gray-900 font-display">
                    {vendorDetailData?.vendor?.kitchenName || 'Vendor Financial Dossier'}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cream text-maroon border border-saffron/40">
                    Comprehensive Financial Dossier
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Owner: <strong>{vendorDetailData?.vendor?.ownerName}</strong> • Station: <strong>{vendorDetailData?.vendor?.city}</strong> • Contact: <strong>{vendorDetailData?.vendor?.phone || 'N/A'}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setDetailVendorId(null)}
                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition flex items-center space-x-1"
                title="Close Full Screen"
              >
                <X size={16} />
                <span>Close (ESC)</span>
              </button>
            </div>
          </div>

          {/* Full Screen Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-8">
            <div className="max-w-7xl mx-auto w-full space-y-6 text-xs">
              {detailLoading ? (
                <div className="py-24 text-center text-gray-500">
                  <div className="w-10 h-10 border-3 border-maroon border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                  <p className="font-bold text-sm">Loading comprehensive vendor ledger & orders...</p>
                </div>
              ) : !vendorDetailData ? (
                <div className="py-24 text-center text-gray-400">
                  Failed to load vendor financial dossier.
                </div>
              ) : (
                <>
                  {/* Top 3 Financial Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Bank Info */}
                    <div className="p-4 bg-sky-50/70 rounded-3xl border border-sky-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider flex items-center space-x-1">
                          <ShieldCheck size={14} className="text-sky-700" />
                          <span>Verified Beneficiary Bank</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                          Active
                        </span>
                      </div>
                      <p className="font-bold text-gray-900 text-base">{vendorDetailData.vendor?.bankDetails?.bankName || 'Verified Payout Account'}</p>
                      <p className="text-gray-700 font-mono text-xs">
                        A/C: <strong>•••• •••• {vendorDetailData.vendor?.bankDetails?.accountNumber?.slice(-4) || 'XXXX'}</strong>
                      </p>
                      <p className="text-gray-600 font-mono text-xs">IFSC: {vendorDetailData.vendor?.bankDetails?.ifsc || 'N/A'}</p>
                      <p className="text-gray-500 text-[11px]">Beneficiary: {vendorDetailData.vendor?.bankDetails?.accountHolderName || vendorDetailData.vendor?.ownerName}</p>
                    </div>

                    {/* Sales Summary */}
                    <div className="p-4 bg-white rounded-3xl border border-gray-200 shadow-xs space-y-2">
                      <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">Food Revenue Summary</span>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Gross Food Sales:</span>
                        <strong className="text-gray-900 font-mono text-sm">₹{vendorDetailData.salesSummary?.grossFoodRupees}</strong>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Platform Commission:</span>
                        <strong className="text-red-700 font-mono text-sm">-₹{vendorDetailData.salesSummary?.commissionDeductedRupees}</strong>
                      </div>
                      <div className="flex justify-between text-xs pt-2 border-t">
                        <span className="font-bold text-gray-700">Total Net Earned:</span>
                        <strong className="text-green-700 font-mono font-bold text-base">₹{vendorDetailData.salesSummary?.netPayableRupees}</strong>
                      </div>
                    </div>

                    {/* Settlement Status Balance */}
                    <div className="p-4 bg-amber-50/70 rounded-3xl border border-amber-200 shadow-xs space-y-2">
                      <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">Current Settlement Position</span>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Already Settled to Bank:</span>
                        <strong className="text-railBlue font-mono text-sm">₹{vendorDetailData.settlementSummary?.alreadySettledRupees}</strong>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Past Vouchers Count:</span>
                        <strong className="text-gray-900 font-bold">{vendorDetailData.settlementSummary?.transactionCount || 0} disbursements</strong>
                      </div>
                      <div className="flex justify-between text-xs pt-2 border-t border-amber-200">
                        <span className="font-bold text-amber-900 text-sm">Outstanding Balance:</span>
                        <strong className="text-amber-900 font-mono font-black text-lg">₹{vendorDetailData.settlementSummary?.pendingSettlementRupees}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Navigation Tabs Inside Dossier */}
                  <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-xs flex items-center space-x-2">
                    <button
                      onClick={() => setDetailActiveTab('orders')}
                      className={`py-2 px-4 rounded-xl font-bold transition text-xs ${
                        detailActiveTab === 'orders'
                          ? 'bg-maroon text-white shadow-xs'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Completed Orders Breakdown ({vendorDetailData.orders?.length || 0})
                    </button>
                    <button
                      onClick={() => setDetailActiveTab('settlements')}
                      className={`py-2 px-4 rounded-xl font-bold transition text-xs ${
                        detailActiveTab === 'settlements'
                          ? 'bg-maroon text-white shadow-xs'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Bank Disbursement Vouchers ({vendorDetailData.settlementHistory?.length || 0})
                    </button>
                  </div>

                  {/* TAB A: Itemized Orders Breakdown */}
                  {detailActiveTab === 'orders' && (
                    <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase text-[11px] tracking-wider">
                            <tr>
                              <th className="py-3 px-4">Order #</th>
                              <th className="py-3 px-4">Date & Time</th>
                              <th className="py-3 px-4">Train / Station</th>
                              <th className="py-3 px-4">Food Items</th>
                              <th className="py-3 px-4 text-right">Food Value</th>
                              <th className="py-3 px-4 text-right">Commission</th>
                              <th className="py-3 px-4 text-right">Vendor Share</th>
                              <th className="py-3 px-4 text-center">Settlement Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {(!vendorDetailData.orders || vendorDetailData.orders.length === 0) ? (
                              <tr>
                                <td colSpan="8" className="py-12 text-center text-gray-400">
                                  No completed orders found for this vendor.
                                </td>
                              </tr>
                            ) : (
                              vendorDetailData.orders.map((o) => (
                                <tr key={o._id} className="hover:bg-gray-50">
                                  <td className="py-3 px-4 font-mono font-bold text-gray-900">#{o.orderNumber}</td>
                                  <td className="py-3 px-4 text-gray-500 font-mono text-xs">
                                    {new Date(o.createdAt).toLocaleString()}
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="font-bold text-gray-800 block">Train {o.trainNumber}</span>
                                    <span className="text-[11px] text-gray-500">{o.deliveryStationName || 'Station Platform'}</span>
                                  </td>
                                  <td className="py-3 px-4 text-gray-700 max-w-sm truncate" title={o.foodItems}>
                                    {o.foodItems || 'Pure Jain Satvik Meals'}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 text-xs">
                                    ₹{o.foodSubtotalRupees}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono text-red-700 text-xs">
                                    -₹{o.commissionRupees} ({o.commissionPercent}%)
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-black text-green-700 text-sm">
                                    ₹{o.vendorPayableRupees}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      o.settlementStatus === 'SETTLED'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}>
                                      {o.settlementStatus}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* TAB B: Settlement & Payout History */}
                  {detailActiveTab === 'settlements' && (
                    <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase text-[11px] tracking-wider">
                            <tr>
                              <th className="py-3 px-4">Voucher ID</th>
                              <th className="py-3 px-4">Payment Value Date</th>
                              <th className="py-3 px-4 text-right">Amount Disbursed</th>
                              <th className="py-3 px-4">Payment Channel</th>
                              <th className="py-3 px-4">Bank UTR Number</th>
                              <th className="py-3 px-4">Audit Remarks</th>
                              <th className="py-3 px-4 text-center">Receipt Proof</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {(!vendorDetailData.settlementHistory || vendorDetailData.settlementHistory.length === 0) ? (
                              <tr>
                                <td colSpan="7" className="py-12 text-center text-gray-400">
                                  No past bank disbursements recorded yet.
                                </td>
                              </tr>
                            ) : (
                              vendorDetailData.settlementHistory.map((s) => (
                                <tr key={s._id} className="hover:bg-gray-50">
                                  <td className="py-3 px-4 font-mono font-bold text-gray-900">{s.settlementId}</td>
                                  <td className="py-3 px-4 font-mono text-gray-500 text-xs">
                                    {new Date(s.paymentDate).toLocaleString()}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-black text-green-700 text-sm">
                                    ₹{s.amountRupees}
                                  </td>
                                  <td className="py-3 px-4 font-bold text-gray-800">{s.paymentMethod}</td>
                                  <td className="py-3 px-4 font-mono font-bold text-gray-900">{s.utrNumber}</td>
                                  <td className="py-3 px-4 text-gray-600 italic">{s.remarks || 'Standard payout'}</td>
                                  <td className="py-3 px-4 text-center">
                                    {s.paymentProofUrl ? (
                                      <button
                                        onClick={() => setViewingReceiptModal(s)}
                                        className="inline-flex items-center space-x-1 px-3 py-1 bg-green-50 text-green-800 hover:bg-green-100 border border-green-200 rounded-lg font-bold text-xs"
                                      >
                                        <FileCheck size={13} />
                                        <span>View Proof Voucher</span>
                                      </button>
                                    ) : (
                                      <span className="text-gray-400 text-xs">No File Attached</span>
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
                </>
              )}
            </div>
          </div>

          {/* Sticky Fullscreen Footer */}
          <div className="bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-between shadow-lg shrink-0">
            <span className="text-xs text-gray-500 font-mono">
              Database Vendor ID: {vendorDetailData?.vendor?._id}
            </span>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setDetailVendorId(null)}
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition"
              >
                Close Dossier
              </button>
              {Number(vendorDetailData?.settlementSummary?.pendingSettlementRupees || 0) > 0 && (
                <button
                  onClick={() => {
                    const v = settlementDashboard.vendors?.find(vnd => vnd.vendorId === detailVendorId);
                    if (v) {
                      setDetailVendorId(null);
                      handleOpenSettleModal(v);
                    }
                  }}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center space-x-1.5"
                >
                  <CreditCard size={14} />
                  <span>Disburse Outstanding Balance</span>
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: PAYMENT PROOF RECEIPT VIEWER MODAL                               */}
      {/* ========================================================================= */}
      {viewingReceiptModal && createPortal(
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/70 z-[100000] flex items-center justify-center p-4 overflow-y-auto m-0">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <FileCheck size={20} className="text-emerald-700" />
                <div>
                  <h3 className="font-bold text-base text-gray-900 font-display">
                    Bank Transfer Voucher & Receipt
                  </h3>
                  <p className="text-[11px] text-gray-500">Official audit proof stored on Cloudinary</p>
                </div>
              </div>
              <button
                onClick={() => setViewingReceiptModal(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-cream/40 rounded-2xl border border-gray-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Settlement ID:</span>
                <span className="font-mono font-bold text-gray-900">{viewingReceiptModal.settlementId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Disbursed Amount:</span>
                <span className="font-bold text-green-700 text-sm font-mono">₹{viewingReceiptModal.amountRupees}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Bank UTR Number:</span>
                <span className="font-mono font-bold text-gray-900">{viewingReceiptModal.utrNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Transfer Method:</span>
                <span className="font-bold text-gray-800">{viewingReceiptModal.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Value Date:</span>
                <span className="text-gray-700 font-medium">{new Date(viewingReceiptModal.paymentDate).toLocaleString()}</span>
              </div>
              {viewingReceiptModal.remarks && (
                <div className="pt-1 border-t text-[11px] text-gray-600">
                  <span className="font-semibold text-gray-500">Notes:</span> {viewingReceiptModal.remarks}
                </div>
              )}
            </div>

            {viewingReceiptModal.paymentProofUrl && (
              <div className="border border-gray-200 rounded-2xl p-2 bg-gray-50 text-center">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Uploaded Bank Transfer Proof</p>
                {viewingReceiptModal.paymentProofUrl.endsWith('.pdf') ? (
                  <iframe src={viewingReceiptModal.paymentProofUrl} title="Proof Document" className="w-full h-64 rounded-xl border" />
                ) : (
                  <img
                    src={viewingReceiptModal.paymentProofUrl}
                    alt="Payment Transfer Proof"
                    className="max-h-80 mx-auto rounded-xl shadow-xs object-contain border border-gray-200"
                  />
                )}
                <div className="mt-2.5 flex justify-center">
                  <a
                    href={viewingReceiptModal.paymentProofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center space-x-1 text-xs text-railBlue hover:underline font-bold"
                  >
                    <span>Open Original Document</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setViewingReceiptModal(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
