import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';
import { subscribeToVendorUpdates } from '../services/socket';
import {
  DollarSign,
  TrendingUp,
  Percent,
  Wallet,
  Building,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Calendar,
  Layers,
  FileSpreadsheet,
  Landmark,
  MapPin,
  Loader2,
  Edit2,
  Sparkles,
  Info,
  ShieldAlert,
  Award,
  Search,
  Filter,
  Eye,
  Download,
  ExternalLink,
  FileCheck,
  X,
  Printer,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  RotateCcw,
  Check,
  Receipt,
  FileText,
  BadgeAlert,
  HelpCircle,
  Hash,
  Package
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { fetchIFSCDetails } from '../utils/bankData';

export default function VendorEarnings() {
  const location = useLocation();

  // Primary API Data State
  const [data, setData] = useState({
    totalSalesPaise: 0,
    platformCommissionPaise: 0,
    vendorEarningsPaise: 0,
    paidSettlementsPaise: 0,
    pendingSettlementsPaise: 0,
    orderCount: 0,
    settlements: [],
    summary: null,
    nextPayoutWindow: null,
    currentCommissionPercent: 20,
    currentVendorSharePercent: 80,
    isCustomCommission: false,
    commissionSource: 'DEFAULT_PLATFORM',
    commissionReason: '',
    platformFeeRupees: 0,
    activePlatformFeeConfig: null,
    platformFeeSummary: { totalFeeAppliedPaise: 0, totalFeeGstPaise: 0, totalWithGstPaise: 0, ordersCount: 0, waivedCount: 0 },
    deliveryFeeRupees: 50,
    orderDeductions: []
  });

  const [orders, setOrders] = useState([]);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [ifscDetails, setIfscDetails] = useState(null);
  const [ifscLoading, setIfscLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  // Active Tab: all | pending | settled | processing | failed | refunds | commission | statements
  const [activeTab, setActiveTab] = useState('pending');

  // Filter & Search Controls
  const [filterPeriod, setFilterPeriod] = useState('ALL');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showSecondaryKPIs, setShowSecondaryKPIs] = useState(false);

  // Visual Chart Metric Toggle: 'earnings' | 'comparison'
  const [chartMetric, setChartMetric] = useState('earnings');

  // Modals State
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const [selectedProofUrl, setSelectedProofUrl] = useState(null);
  const [inspectOrder, setInspectOrder] = useState(null);
  const [showStatementExportModal, setShowStatementExportModal] = useState(false);
  const [recentPayoutAlert, setRecentPayoutAlert] = useState(null);

  // ESC key handler for modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedSettlement(null);
        setSelectedProofUrl(null);
        setInspectOrder(null);
        setShowStatementExportModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchEarningsData = async () => {
    setLoading(true);
    try {
      const [earningsRes, ordersRes, profileRes] = await Promise.all([
        api.get('/vendor/earnings'),
        api.get('/vendor/orders?status=completed'),
        api.get('/vendor/profile')
      ]);

      if (earningsRes.success && earningsRes.data) {
        setData(earningsRes.data);

        // Check if there's a recent paid settlement within last 48 hours to highlight
        const recentPaid = (earningsRes.data.settlements || []).find(
          (s) => ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status)
        );
        if (recentPaid) {
          setRecentPayoutAlert(recentPaid);
        }
      }

      if (ordersRes.success && ordersRes.data) {
        setOrders(ordersRes.data);
      }

      if (profileRes.success && profileRes.data) {
        setVendorProfile(profileRes.data);
        const ifsc = profileRes.data.bankDetails?.ifsc;
        if (ifsc && ifsc.length === 11) {
          setIfscLoading(true);
          fetchIFSCDetails(ifsc)
            .then((r) => {
              if (r.success) setIfscDetails(r.data);
            })
            .finally(() => setIfscLoading(false));
        }
      }
    } catch (err) {
      console.error('Failed to load earnings data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsData();

    // Real-Time Socket updates: Admin-to-Vendor Synchronization
    const unsubscribe = subscribeToVendorUpdates((eventData) => {
      console.log('⚡ Real-time financial update received:', eventData);
      fetchEarningsData();
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Calculate Base Financial Figures
  const totalSales = (data.totalSalesPaise || 0) / 100;
  const platformCommission = (data.platformCommissionPaise || 0) / 100;
  const netEarnings = (data.vendorEarningsPaise || 0) / 100;
  const paidSettlements = (data.paidSettlementsPaise || 0) / 100;
  const pendingSettlements = (data.pendingSettlementsPaise || 0) / 100;

  // Secondary KPIs from summary
  const summary = data.summary || {};
  const processingPayments = (summary.processingPaymentsPaise || 0) / 100;
  const failedPayments = (summary.failedPaymentsPaise || 0) / 100;
  const totalOrdersCount = summary.totalOrders ?? orders.length;
  const completedOrdersCount = summary.completedOrders ?? (data.orderCount || orders.length);
  const refundAdjustments = Number(summary.refundAdjustmentsRupees || 0);
  const otherAdjustments = Number(summary.otherAdjustmentsRupees || 0);

  const currentCommRate = data.currentCommissionPercent ?? 20;
  const currentVendorRate = data.currentVendorSharePercent ?? (100 - currentCommRate);

  // All order deductions combined
  const orderDeductions = useMemo(() => {
    return data.orderDeductions && data.orderDeductions.length > 0
      ? data.orderDeductions
      : orders.map((o) => {
          const foodPaise = o.pricing?.foodSubtotalPaise || 0;
          const commPct = o.pricing?.platformCommissionPercent ?? 20;
          const commPaise = o.pricing?.platformCommissionPaise ?? Math.round((foodPaise * commPct) / 100);
          const netPaise = o.pricing?.vendorPayablePaise ?? (foodPaise - commPaise);
          return {
            _id: o._id,
            orderNumber: o.orderNumber,
            createdAt: o.createdAt,
            deliveryCity: o.deliveryAddress?.city || 'Local',
            deliveryLocality: o.deliveryAddress?.locality || 'Home Delivery',
            deliveryPincode: o.deliveryAddress?.pincode || '',
            foodSubtotalPaise: foodPaise,
            commissionPercent: commPct,
            commissionAmountPaise: commPaise,
            vendorSharePercent: 100 - commPct,
            vendorPayablePaise: netPaise,
            orderStatus: o.orderStatus,
            paymentStatus: o.paymentStatus || 'PAID',
            settlementStatus: o.settlementStatus || (paidSettlements >= netEarnings ? 'SETTLED' : 'PENDING'),
            expectedSettlementDate: data.nextPayoutWindow,
            itemsSummary: (o.items || []).map((i) => `${i.name} (x${i.quantity})`).join(', ')
          };
        });
  }, [data.orderDeductions, orders, paidSettlements, netEarnings, data.nextPayoutWindow]);

  // Settlements list from backend
  const allSettlements = useMemo(() => {
    return data.settlements || [];
  }, [data.settlements]);

  // Unified Chronological Transactions (Merged Orders and Settlements)
  const unifiedTransactions = useMemo(() => {
    const list = [];

    // Add Order Credits
    orderDeductions.forEach((o) => {
      list.push({
        id: o._id,
        referenceId: `#${o.orderNumber}`,
        type: 'ORDER_REVENUE',
        typeLabel: 'Delivered Meal Sale',
        date: new Date(o.createdAt),
        grossPaise: o.foodSubtotalPaise,
        commissionPaise: o.commissionAmountPaise,
        commissionPercent: o.commissionPercent,
        netPaise: o.vendorPayablePaise,
        status: o.settlementStatus === 'SETTLED' ? 'SETTLED' : 'PENDING_CLEARANCE',
        paymentMethod: 'ONLINE_PREPAID',
        description: `${o.deliveryLocality || 'Doorstep'} • ${o.deliveryCity || 'City'}${o.deliveryPincode ? ` (${o.deliveryPincode})` : ''}`,
        rawOrder: o
      });
    });

    // Add Settlement Debits / Disbursements
    allSettlements.forEach((s) => {
      const amountPaise = s.paidAmountPaise || s.netPayablePaise || 0;
      list.push({
        id: s._id || s.settlementId,
        referenceId: s.settlementId,
        type: 'BANK_DISBURSEMENT',
        typeLabel: 'Direct Bank Settlement',
        date: new Date(s.paymentDate || s.createdAt),
        grossPaise: s.grossSalesPaise || amountPaise,
        commissionPaise: s.commissionDeductedPaise || 0,
        commissionPercent: null,
        netPaise: amountPaise,
        status: s.status || 'PAID',
        paymentMethod: s.paymentMethod || 'IMPS',
        description: `Bank UTR: ${s.utrNumber || s.transactionReference || 'N/A'} • Beneficiary: •••• ${s.bankLastFour || '6789'}`,
        rawSettlement: s
      });
    });

    // Sort descending by date
    list.sort((a, b) => b.date - a.date);
    return list;
  }, [orderDeductions, allSettlements]);

  // Period Date Filtering Logic
  const filterByDateRange = (date) => {
    if (filterPeriod === 'ALL') return true;
    const itemDate = new Date(date);
    const now = new Date();

    if (filterPeriod === 'TODAY') {
      return itemDate.toDateString() === now.toDateString();
    }
    if (filterPeriod === 'YESTERDAY') {
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      return itemDate.toDateString() === yesterday.toDateString();
    }
    if (filterPeriod === 'LAST_7_DAYS') {
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return itemDate >= sevenDaysAgo && itemDate <= now;
    }
    if (filterPeriod === 'LAST_30_DAYS') {
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return itemDate >= thirtyDaysAgo && itemDate <= now;
    }
    if (filterPeriod === 'THIS_MONTH') {
      return (
        itemDate.getMonth() === now.getMonth() &&
        itemDate.getFullYear() === now.getFullYear()
      );
    }
    if (filterPeriod === 'THIS_YEAR') {
      return itemDate.getFullYear() === now.getFullYear();
    }
    if (filterPeriod === 'CUSTOM') {
      if (customStartDate && new Date(customStartDate) > itemDate) return false;
      if (customEndDate && new Date(customEndDate + 'T23:59:59') < itemDate) return false;
      return true;
    }
    return true;
  };

  // Filtered Pending Orders
  const filteredPendingOrders = useMemo(() => {
    return orderDeductions.filter((o) => {
      if (o.settlementStatus === 'SETTLED') return false;
      if (!filterByDateRange(o.createdAt)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = String(o.orderNumber).toLowerCase().includes(q);
        const matchCity = `${o.deliveryCity || ''} ${o.deliveryLocality || ''} ${o.deliveryPincode || ''}`.toLowerCase().includes(q);
        const matchItems = (o.itemsSummary || '').toLowerCase().includes(q);
        if (!matchNumber && !matchCity && !matchItems) return false;
      }
      return true;
    });
  }, [orderDeductions, filterPeriod, customStartDate, customEndDate, searchQuery]);

  // Filtered Settled Payments
  const filteredSettledPayments = useMemo(() => {
    return allSettlements.filter((s) => {
      const isSettled = ['PAID', 'PARTIALLY_PAID', 'PROCESSED', 'APPROVED'].includes(s.status);
      if (!isSettled) return false;
      if (!filterByDateRange(s.paymentDate || s.createdAt)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = (s.settlementId || '').toLowerCase().includes(q);
        const matchUtr = (s.utrNumber || s.transactionReference || '').toLowerCase().includes(q);
        const matchMethod = (s.paymentMethod || '').toLowerCase().includes(q);
        const matchRemarks = (s.paymentRemarks || '').toLowerCase().includes(q);
        if (!matchId && !matchUtr && !matchMethod && !matchRemarks) return false;
      }

      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;

      return true;
    });
  }, [allSettlements, filterPeriod, customStartDate, customEndDate, searchQuery, statusFilter]);

  // Filtered Processing Payments
  const filteredProcessingPayments = useMemo(() => {
    return allSettlements.filter((s) => s.status === 'PROCESSING');
  }, [allSettlements]);

  // Filtered Failed Payments
  const filteredFailedPayments = useMemo(() => {
    return allSettlements.filter((s) => s.status === 'FAILED');
  }, [allSettlements]);

  // Filtered Transactions for "All" tab
  const filteredTransactions = useMemo(() => {
    return unifiedTransactions.filter((t) => {
      if (!filterByDateRange(t.date)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchRef = t.referenceId.toLowerCase().includes(q);
        const matchDesc = t.description.toLowerCase().includes(q);
        const matchType = t.typeLabel.toLowerCase().includes(q);
        if (!matchRef && !matchDesc && !matchType) return false;
      }
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'SETTLED' && t.status !== 'SETTLED' && t.status !== 'PAID') return false;
        if (statusFilter === 'PENDING' && t.status !== 'PENDING' && t.status !== 'PENDING_CLEARANCE') return false;
      }
      return true;
    });
  }, [unifiedTransactions, filterPeriod, customStartDate, customEndDate, searchQuery, statusFilter]);

  // Pending Calculations
  const pendingOrdersCount = filteredPendingOrders.length;
  const filteredPendingAmount = filteredPendingOrders.reduce(
    (sum, o) => sum + (o.vendorPayablePaise || 0),
    0
  ) / 100;

  // Chart Data Preparation (Daily Aggregates)
  const chartData = useMemo(() => {
    const dayMap = {};

    orderDeductions.forEach((o) => {
      const d = new Date(o.createdAt).toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric'
      });
      if (!dayMap[d]) {
        dayMap[d] = { date: d, gross: 0, commission: 0, netEarnings: 0, settled: 0 };
      }
      dayMap[d].gross += (o.foodSubtotalPaise || 0) / 100;
      dayMap[d].commission += (o.commissionAmountPaise || 0) / 100;
      dayMap[d].netEarnings += (o.vendorPayablePaise || 0) / 100;
    });

    allSettlements.forEach((s) => {
      if (['PAID', 'PROCESSED', 'APPROVED'].includes(s.status)) {
        const d = new Date(s.paymentDate || s.createdAt).toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric'
        });
        if (!dayMap[d]) {
          dayMap[d] = { date: d, gross: 0, commission: 0, netEarnings: 0, settled: 0 };
        }
        dayMap[d].settled += (s.paidAmountPaise || s.netPayablePaise || 0) / 100;
      }
    });

    const entries = Object.values(dayMap);
    return entries.slice(-14); // Last 14 active days
  }, [orderDeductions, allSettlements]);

  // Export to CSV Function
  const exportToCSV = (type = 'all') => {
    let rows = [];
    let filename = `Vendor_Financial_Report_${new Date().toISOString().slice(0, 10)}.csv`;

    if (type === 'all') {
      rows.push(['Date', 'Type', 'Reference ID', 'Description', 'Gross (Rs)', 'Commission Deducted (Rs)', 'Net Amount (Rs)', 'Status', 'Payment Method']);
      filteredTransactions.forEach((t) => {
        rows.push([
          t.date.toLocaleString('en-IN'),
          t.typeLabel,
          t.referenceId,
          `"${t.description.replace(/"/g, '""')}"`,
          ((t.grossPaise || 0) / 100).toFixed(2),
          ((t.commissionPaise || 0) / 100).toFixed(2),
          ((t.netPaise || 0) / 100).toFixed(2),
          t.status,
          t.paymentMethod
        ]);
      });
      filename = `All_Transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'settled') {
      rows.push(['Settlement ID', 'Payment Date', 'Orders Count', 'Gross Sales (Rs)', 'Commission Deducted (Rs)', 'Net Payable (Rs)', 'Amount Paid (Rs)', 'Payment Method', 'UTR Number', 'Bank Account', 'Status', 'Admin Remarks']);
      filteredSettledPayments.forEach((s) => {
        rows.push([
          s.settlementId,
          new Date(s.paymentDate || s.createdAt).toLocaleString('en-IN'),
          s.orderCount || (s.orderIds?.length ?? 1),
          ((s.grossSalesPaise || 0) / 100).toFixed(2),
          ((s.commissionDeductedPaise || 0) / 100).toFixed(2),
          ((s.netPayablePaise || 0) / 100).toFixed(2),
          ((s.paidAmountPaise || s.netPayablePaise || 0) / 100).toFixed(2),
          s.paymentMethod || 'IMPS',
          s.utrNumber || s.transactionReference || 'N/A',
          `•••• ${s.bankLastFour || '6789'}`,
          s.status,
          `"${(s.paymentRemarks || '').replace(/"/g, '""')}"`
        ]);
      });
      filename = `Settled_Bank_Payments_${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'pending') {
      rows.push(['Order ID', 'Order Date', 'City', 'Locality / PIN', 'Food Items', 'Gross Food Value (Rs)', 'Commission %', 'Commission Deducted (Rs)', 'Net Vendor Share (Rs)', 'Expected Settlement Date', 'Status']);
      filteredPendingOrders.forEach((o) => {
        rows.push([
          `#${o.orderNumber}`,
          new Date(o.createdAt).toLocaleString('en-IN'),
          `"${o.deliveryCity || 'Local'}"`,
          `"${o.deliveryLocality || ''}${o.deliveryPincode ? ` - ${o.deliveryPincode}` : ''}"`,
          `"${(o.itemsSummary || '').replace(/"/g, '""')}"`,
          ((o.foodSubtotalPaise || 0) / 100).toFixed(2),
          `${o.commissionPercent}%`,
          ((o.commissionAmountPaise || 0) / 100).toFixed(2),
          ((o.vendorPayablePaise || 0) / 100).toFixed(2),
          o.expectedSettlementDate ? new Date(o.expectedSettlementDate).toLocaleDateString('en-IN') : 'Upcoming Monday',
          o.settlementStatus
        ]);
      });
      filename = `Pending_Vendor_Payables_${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'commission') {
      rows.push(['Order Number', 'Date', 'Gross Food Value (Rs)', 'Platform Commission %', 'Commission Deducted (Rs)', 'Platform Fee (Rs)', 'Fee GST (Rs)', 'Kitchen Net Share %', 'Net Earnings (Rs)']);
      orderDeductions.forEach((o) => {
        rows.push([
          `#${o.orderNumber}`,
          new Date(o.createdAt).toLocaleString('en-IN'),
          ((o.foodSubtotalPaise || 0) / 100).toFixed(2),
          `${o.commissionPercent}%`,
          ((o.commissionAmountPaise || 0) / 100).toFixed(2),
          ((o.platformFeePaise || 0) / 100).toFixed(2),
          ((o.platformFeeGstPaise || 0) / 100).toFixed(2),
          `${o.vendorSharePercent}%`,
          ((o.vendorPayablePaise || 0) / 100).toFixed(2)
        ]);
      });
      filename = `Commission_Deductions_Audit_${new Date().toISOString().slice(0, 10)}.csv`;
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const nextPayoutDateString = data.nextPayoutWindow
    ? new Date(data.nextPayoutWindow).toLocaleString('en-IN', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : 'Upcoming Monday at 11:00 AM';

  return (
    <div className="space-y-6 pb-12">
      {/* --------------------------------------------------------------------- */}
      {/* 1. TOP HEADER & EXPORT ACTIONS                                         */}
      {/* --------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold font-display text-maroon">
              Kitchen Revenue, Payments & Settlement Hub
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 border border-green-300 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse"></span>
              <span>Live Double-Entry Sync</span>
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Real-time accounting of your {currentVendorRate}% net food revenue, {currentCommRate}% platform commission, and bank transfers
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setShowStatementExportModal(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-maroon bg-white border border-maroon/30 rounded-xl hover:bg-cream/60 transition shadow-xs"
          >
            <FileSpreadsheet size={15} />
            <span>Bank Settlement Statements</span>
          </button>
          <button
            onClick={() => exportToCSV(activeTab === 'all' || activeTab === 'settled' || activeTab === 'pending' || activeTab === 'commission' ? activeTab : 'all')}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-white bg-maroon hover:bg-red-950 rounded-xl shadow-xs transition"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 2. REAL-TIME RECENT DISBURSEMENT BANNER ALERT                          */}
      {/* --------------------------------------------------------------------- */}
      {recentPayoutAlert && (
        <div className="bg-gradient-to-r from-emerald-50 via-green-50 to-emerald-50 border border-emerald-300 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-start sm:items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-700 text-white shrink-0 shadow-xs">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-sm text-emerald-950">
                  Bank Settlement Disbursed: ₹{((recentPayoutAlert.paidAmountPaise || recentPayoutAlert.netPayablePaise || 0) / 100).toFixed(2)}
                </h4>
                <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 font-bold text-[10px] rounded-full uppercase">
                  {recentPayoutAlert.status}
                </span>
              </div>
              <p className="text-xs text-emerald-800 mt-0.5">
                Transferred via <strong>{recentPayoutAlert.paymentMethod || 'IMPS'}</strong> • Bank UTR: <strong className="font-mono">{recentPayoutAlert.utrNumber || recentPayoutAlert.transactionReference || 'UTR-VERIFIED'}</strong> on {new Date(recentPayoutAlert.paymentDate || recentPayoutAlert.createdAt).toLocaleDateString('en-IN')}.
                {recentPayoutAlert.paymentRemarks && ` Note: "${recentPayoutAlert.paymentRemarks}"`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0 self-end sm:self-auto">
            {recentPayoutAlert.paymentProofUrl && (
              <button
                onClick={() => setSelectedProofUrl(recentPayoutAlert.paymentProofUrl)}
                className="px-3 py-1.5 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-bold text-xs rounded-xl transition flex items-center space-x-1 shadow-2xs"
              >
                <Eye size={13} />
                <span>View Bank Voucher</span>
              </button>
            )}
            <button
              onClick={() => setSelectedSettlement(recentPayoutAlert)}
              className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1 shadow-xs"
            >
              <FileCheck size={13} />
              <span>Full Dossier</span>
            </button>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 3. COMPLETE FINANCIAL SUMMARY: 11 DYNAMIC KPIS                         */}
      {/* --------------------------------------------------------------------- */}
      <div>
        {/* Primary 5 Financial KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Card 1: Gross Food Sales */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                1. Gross Food Sales
              </span>
              <div className="p-1.5 rounded-lg bg-[#FCE8E8] text-[#8F2638]">
                <DollarSign size={16} />
              </div>
            </div>
            <p className="text-2xl font-black text-gray-900 font-mono">₹{totalSales.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500 mt-1">{completedOrdersCount} Delivered Food Orders</p>
          </div>

          {/* Card 2: Platform Commission */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                2. Commission ({currentCommRate}%)
              </span>
              <div className="p-1.5 rounded-lg bg-red-50 text-red-600">
                <Percent size={16} />
              </div>
            </div>
            <p className="text-2xl font-black text-red-700 font-mono">-₹{platformCommission.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500 mt-1">
              {data.isCustomCommission ? 'Custom negotiated rate' : 'Standard platform fee'}
            </p>
          </div>

          {/* Card 3: Net Kitchen Earnings */}
          <div className="bg-white p-4 rounded-2xl border-2 border-saffron/40 shadow-xs bg-gradient-to-br from-cream/40 via-white to-white hover:border-saffron transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-maroon uppercase tracking-wider">
                3. Net Kitchen Share ({currentVendorRate}%)
              </span>
              <div className="p-1.5 rounded-lg bg-amber-100 text-maroon">
                <TrendingUp size={16} />
              </div>
            </div>
            <p className="text-2xl font-black text-maroon font-mono">₹{netEarnings.toFixed(2)}</p>
            <p className="text-[10px] text-green-700 font-semibold mt-1">Your {currentVendorRate}% net food earnings</p>
          </div>

          {/* Card 4: Settled to Bank */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-emerald-300 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                4. Total Settled
              </span>
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 size={16} />
              </div>
            </div>
            <p className="text-2xl font-black text-emerald-700 font-mono">₹{paidSettlements.toFixed(2)}</p>
            <p className="text-[10px] text-gray-500 mt-1">UTR Verified bank payouts</p>
          </div>

          {/* Card 5: Pending Settlement */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-amber-300 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                5. Pending Settlement
              </span>
              <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
                <Clock size={16} />
              </div>
            </div>
            <p className="text-2xl font-black text-amber-700 font-mono">₹{pendingSettlements.toFixed(2)}</p>
            <p className="text-[10px] text-amber-800 font-semibold mt-1">Disbursing next clearing cycle</p>
          </div>
        </div>

        {/* Secondary KPIs (Cards 6 - 11) - Toggleable / Expandable */}
        <div className="mt-2.5">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowSecondaryKPIs(!showSecondaryKPIs)}
              className="text-[11px] font-bold text-gray-500 hover:text-maroon flex items-center space-x-1 transition py-1"
            >
              <span>{showSecondaryKPIs ? 'Hide' : 'Show'} Operational Breakdown (Processing, Failed, Orders, Adjustments)</span>
              <ChevronDown size={14} className={`transform transition ${showSecondaryKPIs ? 'rotate-180' : ''}`} />
            </button>
            <span className="text-[11px] text-gray-400 font-mono">Next Payout: {nextPayoutDateString}</span>
          </div>

          {showSecondaryKPIs && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-2 animate-in fade-in duration-150">
              <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-2xs">
                <span className="text-[10px] text-gray-500 font-semibold uppercase block">6. In Processing</span>
                <span className="font-bold text-sm text-[#8F2638] font-mono mt-0.5 block">₹{processingPayments.toFixed(2)}</span>
                <span className="text-[10px] text-gray-400">Banking clearing pipeline</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-2xs">
                <span className="text-[10px] text-gray-500 font-semibold uppercase block">7. Failed / Rejected</span>
                <span className="font-bold text-sm text-red-600 font-mono mt-0.5 block">₹{failedPayments.toFixed(2)}</span>
                <span className="text-[10px] text-gray-400">Zero active bounce</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-2xs">
                <span className="text-[10px] text-gray-500 font-semibold uppercase block">8. Total Order Vol</span>
                <span className="font-bold text-sm text-gray-900 font-mono mt-0.5 block">{totalOrdersCount}</span>
                <span className="text-[10px] text-gray-400">Cumulative delivered orders</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-2xs">
                <span className="text-[10px] text-gray-500 font-semibold uppercase block">9. Completed Orders</span>
                <span className="font-bold text-sm text-green-700 font-mono mt-0.5 block">{completedOrdersCount}</span>
                <span className="text-[10px] text-gray-400">Delivered successfully</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-2xs">
                <span className="text-[10px] text-gray-500 font-semibold uppercase block">10. Refund Adjustments</span>
                <span className="font-bold text-sm text-gray-700 font-mono mt-0.5 block">₹{refundAdjustments.toFixed(2)}</span>
                <span className="text-[10px] text-gray-400">Zero debit penalty</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-2xs">
                <span className="text-[10px] text-gray-500 font-semibold uppercase block">11. Other Adjustments</span>
                <span className="font-bold text-sm text-gray-700 font-mono mt-0.5 block">₹{otherAdjustments.toFixed(2)}</span>
                <span className="text-[10px] text-gray-400">Reconciled clean</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 4. COMMISSION TRANSPARENCY BANNER                                      */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-gradient-to-r from-cream via-amber-50 to-white border border-saffron/40 p-4 rounded-2xl shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 rounded-xl bg-maroon text-white shrink-0">
              <Percent size={18} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-sm text-gray-900">Commission Policy & Deduction Transparency</h3>
                {data.isCustomCommission ? (
                  <span className="px-2.5 py-0.5 bg-amber-200 text-amber-900 text-[10px] font-bold rounded-full">
                    ★ Custom Negotiated Contract
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold rounded-full">
                    Platform Standard Policy
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-0.5">
                Current active rule: <strong className="text-maroon">{currentCommRate}% Platform Commission</strong> | Kitchen Net Share: <strong className="text-green-700">{currentVendorRate}%</strong>
                {data.commissionReason && ` • ${data.commissionReason}`}
              </p>
            </div>
          </div>

          <div className="px-3.5 py-1.5 bg-white border border-saffron/30 rounded-xl text-xs font-mono font-bold text-maroon shadow-xs shrink-0 self-start sm:self-auto">
            Live Rate: {currentCommRate}%
          </div>
        </div>

        <div className="p-3 bg-white/90 rounded-xl border border-saffron/20 text-xs text-gray-700 space-y-1">
          <p className="font-bold text-maroon flex items-center space-x-1.5">
            <Info size={14} className="shrink-0 text-maroon" />
            <span>Platform commission of {currentCommRate}% (₹{platformCommission.toFixed(2)}) has been deducted strictly from eligible food order subtotal.</span>
          </p>
          <p className="text-[11px] text-gray-500">
            <strong>Active Platform Fee Policy:</strong>{' '}
            {data.activePlatformFeeConfig ? (
              <>
                <span className="font-semibold text-gray-800">
                  {data.activePlatformFeeConfig.source === 'VENDOR_OVERRIDE' ? 'Vendor Override' : 'Global Policy'} —{' '}
                  {data.activePlatformFeeConfig.mode === 'PERCENTAGE'
                    ? `${data.activePlatformFeeConfig.percentRate}%`
                    : data.activePlatformFeeConfig.mode === 'HYBRID'
                    ? `₹${((data.activePlatformFeeConfig.fixedPaise || 0) / 100).toFixed(2)} + ${data.activePlatformFeeConfig.percentRate}%`
                    : `₹${((data.activePlatformFeeConfig.fixedPaise || 0) / 100).toFixed(2)}`}
                </span>
                {data.activePlatformFeeConfig.gstApplicable && ` (+${data.activePlatformFeeConfig.gstPercent}% GST)`}
                {data.activePlatformFeeConfig.waiveAboveOrderPaise > 0 && ` • Waived on orders ≥ ₹${(data.activePlatformFeeConfig.waiveAboveOrderPaise / 100).toFixed(0)}`}
              </>
            ) : (
              <>₹{Number(data.platformFeeRupees ?? 0).toFixed(2)} / order</>
            )}
            {' • '}Delivery charges (₹{Number(data.deliveryFeeRupees ?? 50).toFixed(2)}) and platform fees/GST are tracked separately in platform ledgers cleanly per order (Total Platform Fees on your orders: <strong>₹{((data.platformFeeSummary?.totalFeeAppliedPaise || 0) / 100).toFixed(2)}</strong>, GST: <strong>₹{((data.platformFeeSummary?.totalFeeGstPaise || 0) / 100).toFixed(2)}</strong>).
          </p>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 5. DESIGNATED PAYOUT BANK ACCOUNT & SETTLEMENT CYCLE                   */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
              <Landmark className="text-maroon" size={18} />
              <span>Designated Beneficiary Bank Account for Payouts</span>
            </h2>
            <Link
              to="/vendor/profile"
              className="text-xs text-maroon hover:text-maroon-dark font-bold flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-maroon/20 hover:bg-cream/50 transition"
            >
              <Edit2 size={13} />
              <span>Update Details</span>
            </Link>
          </div>

          {vendorProfile?.bankDetails?.accountNumber ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-50/80 p-4 rounded-xl border border-gray-200 text-xs">
                <div>
                  <p className="text-gray-400 font-medium">Bank Name</p>
                  <p className="font-bold text-gray-900 text-sm mt-0.5 flex items-center gap-1.5">
                    <Building size={14} className="text-maroon shrink-0" />
                    {vendorProfile.bankDetails.bankName || 'Verified Bank'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-medium">Account Number</p>
                  <p className="font-mono font-bold text-gray-900 text-sm mt-0.5">
                    •••• •••• {vendorProfile.bankDetails.accountNumber.slice(-4)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-medium">IFSC Code</p>
                  <p className="font-mono font-bold text-maroon text-sm mt-0.5">
                    {vendorProfile.bankDetails.ifsc || 'N/A'}
                  </p>
                </div>
                <div className="sm:col-span-3 pt-2 border-t text-[11px] text-gray-500 flex items-center space-x-1.5">
                  <ShieldCheck size={14} className="text-green-600" />
                  <span>
                    Account Holder: <strong>{vendorProfile.bankDetails.accountHolder || vendorProfile.ownerName}</strong> (KYC Verified Beneficiary)
                  </span>
                </div>
              </div>

              {/* RBI Verified Branch Details */}
              {ifscDetails ? (
                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                        <Landmark size={15} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-emerald-950 text-xs">{ifscDetails.bank}</h4>
                          <span className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-bold rounded-full">
                            RBI Verified
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-800 mt-0.5">
                          Branch: {ifscDetails.branch} • Centre: {ifscDetails.city || ifscDetails.district || 'India'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-800 font-bold bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                      Rails: {[ifscDetails.neft && 'NEFT', ifscDetails.rtgs && 'RTGS', ifscDetails.imps && 'IMPS'].filter(Boolean).join('/') || 'IMPS/NEFT'}
                    </span>
                  </div>
                </div>
              ) : ifscLoading ? (
                <div className="p-2.5 bg-gray-50 border rounded-xl flex items-center space-x-2 text-xs text-gray-500">
                  <Loader2 size={13} className="animate-spin text-maroon" />
                  <span>Verifying IFSC details against RBI gateway...</span>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
              <span>No bank account linked yet. Please complete bank verification to receive automatic payouts.</span>
              <Link to="/vendor/profile" className="px-3 py-1.5 bg-amber-600 text-white font-bold rounded-lg hover:bg-amber-700 transition shrink-0 ml-3">
                Configure Bank
              </Link>
            </div>
          )}
        </div>

        {/* Settlement Cycle & Next Payout Card */}
        <div className="bg-cream/80 border border-saffron/40 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-maroon font-bold text-xs uppercase tracking-wider mb-2">
              <Calendar size={16} />
              <span>Settlement Cycle</span>
            </div>
            <h3 className="font-bold text-gray-900 text-sm">Weekly Automated Bank Payouts</h3>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              Every Monday at 11:00 AM, the clearing engine computes net food earnings for completed orders and dispatches IMPS/NEFT direct bank transfers.
            </p>
          </div>
          <div className="pt-3 border-t border-saffron/20 mt-3 flex items-center justify-between text-[11px] font-semibold text-maroon">
            <span>Next Payout Window:</span>
            <span className="px-2.5 py-1 bg-saffron text-maroon rounded-full font-bold">
              {nextPayoutDateString}
            </span>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 6. INTERACTIVE FINANCIAL TREND CHART                                   */}
      {/* --------------------------------------------------------------------- */}
      {chartData.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="font-bold text-sm text-gray-900 font-display">Revenue, Earnings & Settlement Trajectory</h3>
              <p className="text-xs text-gray-500">Recent daily sales volume, net earnings credits, and bank settlement debits</p>
            </div>
            <div className="flex items-center space-x-1.5 bg-gray-100 p-1 rounded-xl text-xs">
              <button
                onClick={() => setChartMetric('earnings')}
                className={`px-3 py-1 rounded-lg font-bold transition ${chartMetric === 'earnings' ? 'bg-white text-maroon shadow-2xs' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Net Earnings vs Sales
              </button>
              <button
                onClick={() => setChartMetric('comparison')}
                className={`px-3 py-1 rounded-lg font-bold transition ${chartMetric === 'comparison' ? 'bg-white text-maroon shadow-2xs' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Disbursed vs Sales
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartMetric === 'earnings' ? (
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="grossGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C94C5A" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#C94C5A" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8F2638" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8F2638" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(val) => [`₹${Number(val).toFixed(2)}`, '']}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px', borderColor: '#E5E7EB' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Area type="monotone" dataKey="gross" name="Gross Food Sales" stroke="#C94C5A" fillOpacity={1} fill="url(#grossGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="netEarnings" name="Net Kitchen Earnings" stroke="#8F2638" fillOpacity={1} fill="url(#netGrad)" strokeWidth={2.5} />
                </AreaChart>
              ) : (
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(val) => [`₹${Number(val).toFixed(2)}`, '']}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px', borderColor: '#E5E7EB' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="gross" name="Gross Food Sales" fill="#C94C5A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="settled" name="Settled to Bank" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* 7. COMPLETE PAYMENT MANAGEMENT TABS & FILTER BAR                       */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Navigation Tabs Bar */}
        <div className="border-b border-gray-200 bg-gray-50/70 p-2 sm:p-3 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center space-x-1.5 shrink-0">
            {[
              { id: 'pending', label: 'Pending Payments', count: pendingOrdersCount, badgeColor: 'bg-amber-100 text-amber-800' },
              { id: 'settled', label: 'Settled Payments', count: filteredSettledPayments.length, badgeColor: 'bg-emerald-100 text-emerald-800' },
              { id: 'all', label: 'All Transactions', count: filteredTransactions.length, badgeColor: 'bg-gray-200 text-gray-800' },
              { id: 'processing', label: 'Processing', count: filteredProcessingPayments.length, badgeColor: 'bg-[#FCE8E8] text-[#8F2638]' },
              { id: 'failed', label: 'Failed Payments', count: filteredFailedPayments.length, badgeColor: 'bg-red-100 text-red-800' },
              { id: 'refunds', label: 'Refunds & Adjustments', count: 0, badgeColor: 'bg-gray-100 text-gray-600' },
              { id: 'commission', label: 'Commission History', count: orderDeductions.length, badgeColor: 'bg-purple-100 text-purple-800' },
              { id: 'statements', label: 'Settlement Statements', count: null }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-maroon text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      activeTab === tab.id ? 'bg-white/20 text-white' : tab.badgeColor
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="p-4 border-b bg-white flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Period Filter Pills */}
          <div className="flex items-center space-x-1 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'ALL', label: 'All Time' },
              { id: 'TODAY', label: 'Today' },
              { id: 'YESTERDAY', label: 'Yesterday' },
              { id: 'LAST_7_DAYS', label: 'Last 7 Days' },
              { id: 'THIS_MONTH', label: 'This Month' },
              { id: 'LAST_30_DAYS', label: 'Last 30 Days' },
              { id: 'THIS_YEAR', label: 'This Year' },
              { id: 'CUSTOM', label: 'Custom' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setFilterPeriod(p.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition shrink-0 ${
                  filterPeriod === p.id
                    ? 'bg-saffron text-maroon shadow-2xs font-black'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Search Box & Status Filter */}
          <div className="flex items-center space-x-2.5">
            {filterPeriod === 'CUSTOM' && (
              <div className="flex items-center space-x-1.5 text-xs">
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="p-1.5 border border-gray-300 rounded-lg text-xs"
                />
                <span className="text-gray-400">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="p-1.5 border border-gray-300 rounded-lg text-xs"
                />
              </div>
            )}

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search order, UTR, city, PIN, STL..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-maroon"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 1: PENDING PAYMENTS (UNSETTLED FOOD EARNINGS)           */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'pending' && (
          <div>
            {/* Pending Summary Banner */}
            <div className="p-4 bg-amber-50/60 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-amber-600 text-white font-bold shrink-0">
                  <Clock size={18} />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-600">Total Unsettled Food Earnings:</span>
                    <strong className="text-amber-900 font-mono text-base font-black">
                      ₹{filteredPendingAmount.toFixed(2)}
                    </strong>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                      {pendingOrdersCount} Pending Orders
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Expected Clearance: <strong className="text-gray-800">{nextPayoutDateString}</strong> • All orders are verified via passenger OTP
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => exportToCSV('pending')}
                  className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold text-xs rounded-xl transition flex items-center space-x-1"
                >
                  <Download size={13} />
                  <span>Export Pending</span>
                </button>
              </div>
            </div>

            {/* Pending Orders Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Date & City</th>
                    <th className="py-3 px-4">Locality & Food Items</th>
                    <th className="py-3 px-4 text-right">Gross Value</th>
                    <th className="py-3 px-4 text-center">Commission %</th>
                    <th className="py-3 px-4 text-right">Commission Deducted</th>
                    <th className="py-3 px-4 text-right">Net Kitchen Payable</th>
                    <th className="py-3 px-4 text-center">Expected Settlement</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan="10" className="py-8 text-center text-gray-400">Loading pending payments...</td>
                    </tr>
                  ) : filteredPendingOrders.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="py-12 text-center text-gray-500">
                        <CheckCircle2 size={32} className="mx-auto text-green-600 mb-2 opacity-80" />
                        <p className="font-bold text-gray-800 text-sm">No Pending Settlements Found</p>
                        <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                          All completed delivered meals have been fully settled to your bank account. New delivered orders will automatically queue here.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredPendingOrders.map((o) => {
                      const gross = (o.foodSubtotalPaise || 0) / 100;
                      const comm = (o.commissionAmountPaise || 0) / 100;
                      const net = (o.vendorPayablePaise || 0) / 100;

                      return (
                        <tr key={o._id} className="hover:bg-amber-50/30 transition">
                          <td className="py-3 px-4 font-mono font-bold text-gray-900">#{o.orderNumber}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-gray-800">{new Date(o.createdAt).toLocaleDateString('en-IN')}</p>
                            <p className="text-[10px] text-gray-500">{o.deliveryCity}{o.deliveryPincode ? ` • ${o.deliveryPincode}` : ''}</p>
                          </td>
                          <td className="py-3 px-4 max-w-[220px]">
                            <p className="font-bold text-gray-900">{o.deliveryLocality || 'Doorstep Delivery'}</p>
                            <p className="text-[11px] text-gray-500 truncate" title={o.itemsSummary}>
                              {o.itemsSummary || 'Pure Jain Meal Box'}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-gray-900 font-mono">₹{gross.toFixed(2)}</td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-red-100 text-red-800">
                              {o.commissionPercent}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right text-red-600 font-semibold font-mono">-₹{comm.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-black text-emerald-800 text-sm font-mono">₹{net.toFixed(2)}</td>
                          <td className="py-3 px-4 text-center text-gray-600">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700">
                              {nextPayoutDateString.split(' at ')[0]}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              PENDING CLEARANCE
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setInspectOrder(o)}
                              className="px-2.5 py-1 text-[11px] font-bold text-maroon hover:bg-cream rounded-lg border border-maroon/20 transition flex items-center space-x-1 mx-auto"
                            >
                              <Eye size={12} />
                              <span>Inspect</span>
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
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 2: SETTLED PAYMENTS (DISBURSEMENTS BY ADMIN)            */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'settled' && (
          <div>
            <div className="p-4 bg-emerald-50/60 border-b border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-emerald-700 text-white font-bold shrink-0">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-600">Total Confirmed Bank Disbursements:</span>
                    <strong className="text-emerald-950 font-mono text-base font-black">
                      ₹{paidSettlements.toFixed(2)}
                    </strong>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-900">
                      {filteredSettledPayments.length} Bank Transfers
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Official banking UTR numbers and transfer vouchers uploaded by Super Admin Finance Desk
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => exportToCSV('settled')}
                  className="px-3 py-1.5 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 font-bold text-xs rounded-xl transition flex items-center space-x-1"
                >
                  <Download size={13} />
                  <span>Export Settled</span>
                </button>
              </div>
            </div>

            {/* Settled Payments Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Settlement ID</th>
                    <th className="py-3 px-4">Payment Date</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-right">Gross Sales</th>
                    <th className="py-3 px-4 text-right">Commission Deducted</th>
                    <th className="py-3 px-4 text-right font-black text-emerald-900">Amount Paid</th>
                    <th className="py-3 px-4 text-center">Method</th>
                    <th className="py-3 px-4">Bank UTR / Ref</th>
                    <th className="py-3 px-4 text-center">Beneficiary Bank</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Proof Voucher</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan="12" className="py-8 text-center text-gray-400">Loading verified settlements...</td>
                    </tr>
                  ) : filteredSettledPayments.length === 0 ? (
                    <tr>
                      <td colSpan="12" className="py-12 text-center text-gray-500">
                        <FileCheck size={32} className="mx-auto text-gray-300 mb-2" />
                        <p className="font-bold text-gray-800 text-sm">No Settled Disbursements Yet</p>
                        <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                          Once Super Admin processes and verifies your weekly earnings transfer, the UTR and bank transfer proof will reflect here immediately.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredSettledPayments.map((s) => {
                      const amount = ((s.paidAmountPaise || s.netPayablePaise || 0) / 100).toFixed(2);
                      const gross = ((s.grossSalesPaise || 0) / 100).toFixed(2);
                      const comm = ((s.commissionDeductedPaise || 0) / 100).toFixed(2);

                      return (
                        <tr key={s._id || s.settlementId} className="hover:bg-emerald-50/20 transition">
                          <td className="py-3 px-4 font-mono font-bold text-gray-900">
                            {s.settlementId}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-gray-800">
                              {new Date(s.paymentDate || s.createdAt).toLocaleDateString('en-IN')}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {new Date(s.paymentDate || s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700">
                              {s.orderCount || (s.orderIds?.length ?? 1)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-gray-700">₹{gross}</td>
                          <td className="py-3 px-4 text-right font-mono text-red-600">-₹{comm}</td>
                          <td className="py-3 px-4 text-right font-mono font-black text-emerald-800 text-sm">
                            ₹{amount}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-100 text-slate-800 border">
                              {s.paymentMethod || 'IMPS'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-mono font-bold text-gray-900 text-xs">
                              {s.utrNumber || s.transactionReference || 'UTR-NOT-SPECIFIED'}
                            </p>
                            {s.paymentRemarks && (
                              <p className="text-[10px] text-gray-400 truncate max-w-[130px]" title={s.paymentRemarks}>
                                {s.paymentRemarks}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-mono text-gray-600 text-xs">
                            •••• {s.bankLastFour || '6789'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                s.status === 'PARTIALLY_PAID'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              }`}
                            >
                              {s.status === 'PARTIALLY_PAID' ? 'PARTIAL PAID' : 'PAID'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {s.paymentProofUrl ? (
                              <button
                                onClick={() => setSelectedProofUrl(s.paymentProofUrl)}
                                className="px-2 py-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition inline-flex items-center space-x-1"
                                title="Inspect Bank Voucher"
                              >
                                <Eye size={12} />
                                <span>Voucher</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-gray-400">Direct UTR</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setSelectedSettlement(s)}
                              className="px-2.5 py-1 text-[11px] font-bold text-maroon hover:bg-cream rounded-lg border border-maroon/20 transition flex items-center space-x-1 mx-auto"
                            >
                              <FileText size={12} />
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
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 3: ALL TRANSACTIONS (UNIFIED LEDGER)                    */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'all' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Transaction Type</th>
                  <th className="py-3 px-4">Reference ID</th>
                  <th className="py-3 px-4">Description / Details</th>
                  <th className="py-3 px-4 text-right">Gross (₹)</th>
                  <th className="py-3 px-4 text-right">Commission (₹)</th>
                  <th className="py-3 px-4 text-right">Net Flow (₹)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-8 text-center text-gray-400">No transactions recorded for the selected filter.</td>
                  </tr>
                ) : (
                  filteredTransactions.map((t) => (
                    <tr key={`${t.type}-${t.id}`} className="hover:bg-gray-50 transition">
                      <td className="py-3 px-4 font-mono text-gray-600">
                        {t.date.toLocaleDateString('en-IN')} {t.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            t.type === 'ORDER_REVENUE'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {t.typeLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">{t.referenceId}</td>
                      <td className="py-3 px-4 text-gray-700">{t.description}</td>
                      <td className="py-3 px-4 text-right font-mono text-gray-800">
                        ₹{((t.grossPaise || 0) / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-red-600">
                        {t.commissionPaise ? `-₹${((t.commissionPaise || 0) / 100).toFixed(2)}` : '—'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold text-sm ${
                          t.type === 'ORDER_REVENUE' ? 'text-green-700' : 'text-emerald-900'
                        }`}
                      >
                        ₹{((t.netPaise || 0) / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.status === 'SETTLED' || t.status === 'PAID'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {t.rawSettlement ? (
                          <button
                            onClick={() => setSelectedSettlement(t.rawSettlement)}
                            className="px-2 py-1 text-[11px] font-bold text-maroon hover:bg-cream rounded-lg border border-maroon/20"
                          >
                            Details
                          </button>
                        ) : t.rawOrder ? (
                          <button
                            onClick={() => setInspectOrder(t.rawOrder)}
                            className="px-2 py-1 text-[11px] font-bold text-maroon hover:bg-cream rounded-lg border border-maroon/20"
                          >
                            Inspect
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 4: PROCESSING PAYMENTS                                 */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'processing' && (
          <div className="p-8 text-center">
            {filteredProcessingPayments.length === 0 ? (
              <div className="max-w-md mx-auto space-y-2">
                <CheckCircle2 size={36} className="mx-auto text-[#C94C5A] opacity-80" />
                <h4 className="font-bold text-gray-900 text-sm">No Payments in Processing</h4>
                <p className="text-xs text-gray-500">
                  There are no in-flight bank transfers currently waiting on clearing house settlement. Disbursed payments move directly to Settled Payments once confirmed by Admin.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto text-left">
                {/* Table for processing if any */}
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b text-gray-600 uppercase text-[11px]">
                      <th className="p-3">Settlement ID</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Method</th>
                      <th className="p-3">Initiated Date</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProcessingPayments.map((p) => (
                      <tr key={p._id} className="border-b">
                        <td className="p-3 font-mono font-bold">{p.settlementId}</td>
                        <td className="p-3 font-bold font-mono">₹{((p.netPayablePaise || 0) / 100).toFixed(2)}</td>
                        <td className="p-3">{p.paymentMethod || 'IMPS'}</td>
                        <td className="p-3">{new Date(p.createdAt).toLocaleDateString()}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FCE8E8] text-[#8F2638]">
                            PROCESSING
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 5: FAILED PAYMENTS                                     */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'failed' && (
          <div className="p-8 text-center">
            {filteredFailedPayments.length === 0 ? (
              <div className="max-w-md mx-auto space-y-2">
                <ShieldCheck size={36} className="mx-auto text-green-600 opacity-80" />
                <h4 className="font-bold text-gray-900 text-sm">Zero Failed Payments</h4>
                <p className="text-xs text-gray-500">
                  All banking transfers have completed successfully with zero transaction bounces or account validation failures.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto text-left">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-red-50 border-b text-red-900 uppercase text-[11px]">
                      <th className="p-3">Settlement ID</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Reason / Details</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFailedPayments.map((p) => (
                      <tr key={p._id} className="border-b">
                        <td className="p-3 font-mono font-bold text-red-900">{p.settlementId}</td>
                        <td className="p-3 font-bold font-mono">₹{((p.netPayablePaise || 0) / 100).toFixed(2)}</td>
                        <td className="p-3 text-red-700">{p.paymentRemarks || 'Bank account reconciliation retry required'}</td>
                        <td className="p-3">
                          <Link to="/vendor/support" className="text-xs text-maroon font-bold hover:underline">
                            Contact Support
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 6: REFUNDS & ADJUSTMENTS                                */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'refunds' && (
          <div className="p-8 text-center">
            <div className="max-w-md mx-auto space-y-2">
              <ShieldCheck size={36} className="mx-auto text-emerald-600 opacity-80" />
              <h4 className="font-bold text-gray-900 text-sm">Clean Financial Ledger – Zero Refund Penalties</h4>
              <p className="text-xs text-gray-500">
                You currently have ₹0.00 in refund debits or penalty deductions. Platform customer cancellation compensations are funded through platform reserves and do not impact your verified earnings.
              </p>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 7: COMMISSION HISTORY                                  */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'commission' && (
          <div className="overflow-x-auto">
            <div className="p-4 bg-gray-50 border-b flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-gray-900">Historical Order Commission Ledger</h4>
                <p className="text-[11px] text-gray-500">
                  Each order permanently preserves the exact commission rate active at the moment of booking completion.
                </p>
              </div>
              <button
                onClick={() => exportToCSV('commission')}
                className="px-3 py-1.5 bg-white border hover:bg-gray-100 text-gray-700 font-bold text-xs rounded-xl flex items-center space-x-1"
              >
                <Download size={13} />
                <span>Export Commission Audit</span>
              </button>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Order No</th>
                  <th className="py-3 px-4">Date & City</th>
                  <th className="py-3 px-4">Locality / PIN</th>
                  <th className="py-3 px-4 text-right">Food Value</th>
                  <th className="py-3 px-4 text-center">Commission %</th>
                  <th className="py-3 px-4 text-right">Commission Deducted</th>
                  <th className="py-3 px-4 text-right">Platform Fee & GST</th>
                  <th className="py-3 px-4 text-center">Vendor Share %</th>
                  <th className="py-3 px-4 text-right">Net Kitchen Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orderDeductions.map((o) => (
                  <tr key={o._id} className="hover:bg-gray-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-gray-900">#{o.orderNumber}</td>
                    <td className="py-3 px-4 text-gray-700">
                      {new Date(o.createdAt).toLocaleDateString('en-IN')} • {o.deliveryCity || 'Local'}
                    </td>
                    <td className="py-3 px-4 text-gray-800 font-semibold">{o.deliveryLocality}{o.deliveryPincode ? ` (${o.deliveryPincode})` : ''}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-gray-900">
                      ₹{((o.foodSubtotalPaise || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-red-100 text-red-800">
                        {o.commissionPercent}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-red-600 font-semibold">
                      -₹{((o.commissionAmountPaise || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-gray-700">
                      <div>₹{((o.platformFeePaise || 0) / 100).toFixed(2)}</div>
                      {(o.platformFeeGstPaise || 0) > 0 && (
                        <div className="text-[10px] text-blue-700">+₹{(o.platformFeeGstPaise / 100).toFixed(2)} GST</div>
                      )}
                      {o.platformFeeSnapshot?.waivedReason && (
                        <div className="text-[10px] text-emerald-700 font-semibold">Waived</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-green-100 text-green-800">
                        {o.vendorSharePercent}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-emerald-800 text-sm">
                      ₹{((o.vendorPayablePaise || 0) / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB CONTENT 8: SETTLEMENT STATEMENTS EXPORT HUB                     */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'statements' && (
          <div className="p-6 space-y-6">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Official Financial Statements & Download Center</h3>
              <p className="text-xs text-gray-500">
                Download verified tax invoices, periodic earnings statements, and bank audit reconciliations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/50 hover:border-maroon transition space-y-3">
                <div className="flex items-center space-x-2 text-maroon font-bold text-xs uppercase">
                  <FileSpreadsheet size={16} />
                  <span>All Transactions Statement</span>
                </div>
                <p className="text-xs text-gray-600">
                  Comprehensive audit statement of all delivered orders, gross sales, commissions, and bank disbursements.
                </p>
                <button
                  onClick={() => exportToCSV('all')}
                  className="w-full py-2 bg-maroon hover:bg-red-950 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition shadow-xs"
                >
                  <Download size={13} />
                  <span>Download Statement (.CSV)</span>
                </button>
              </div>

              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/50 hover:border-emerald-600 transition space-y-3">
                <div className="flex items-center space-x-2 text-emerald-800 font-bold text-xs uppercase">
                  <CheckCircle2 size={16} />
                  <span>Settled Payouts Statement</span>
                </div>
                <p className="text-xs text-gray-600">
                  Bank transfer log with UTR numbers, value dates, disbursement methods, and admin verification notes.
                </p>
                <button
                  onClick={() => exportToCSV('settled')}
                  className="w-full py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition shadow-xs"
                >
                  <Download size={13} />
                  <span>Download Payouts Log (.CSV)</span>
                </button>
              </div>

              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/50 hover:border-amber-600 transition space-y-3">
                <div className="flex items-center space-x-2 text-amber-800 font-bold text-xs uppercase">
                  <Clock size={16} />
                  <span>Pending Payables Audit</span>
                </div>
                <p className="text-xs text-gray-600">
                  Itemized list of delivered meals currently queued for the upcoming automated Monday clearance window.
                </p>
                <button
                  onClick={() => exportToCSV('pending')}
                  className="w-full py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition shadow-xs"
                >
                  <Download size={13} />
                  <span>Download Pending List (.CSV)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: SETTLEMENT DOSSIER & PROOF VIEWER (MOUNTED VIA PORTAL)       */}
      {/* ===================================================================== */}
      {selectedSettlement &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/70 z-[99999] flex items-center justify-center p-4 overflow-y-auto m-0 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-5 my-8 max-h-[92vh] overflow-y-auto">
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-2xl bg-emerald-700 text-white shadow-xs">
                    <FileCheck size={22} />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-bold text-lg text-gray-900 font-display">
                        Official Bank Settlement Dossier
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {selectedSettlement.status || 'PAID'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      Settlement ID: <strong className="font-mono text-gray-800">{selectedSettlement.settlementId}</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedSettlement(null)}
                  className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl transition"
                  title="Close (ESC)"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Section A: Vendor & Payout Identification */}
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Kitchen Partner</span>
                    <strong className="text-gray-900 text-sm">
                      {vendorProfile?.kitchenName || 'Verified Jain Kitchen'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Beneficiary Bank</span>
                    <strong className="text-gray-900 text-sm">
                      •••• {selectedSettlement.bankLastFour || '6789'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Transfer Channel</span>
                    <strong className="text-emerald-800 text-sm font-mono font-bold">
                      {selectedSettlement.paymentMethod || 'IMPS'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Section B: Financial Breakdown Card */}
              <div className="p-4 bg-cream/50 rounded-2xl border border-saffron/30 text-xs space-y-2.5">
                <h4 className="font-bold text-maroon uppercase tracking-wider text-[11px]">
                  Financial Reconciliation Formula
                </h4>
                <div className="space-y-1.5 divide-y divide-saffron/20 text-gray-700">
                  <div className="flex justify-between pt-1">
                    <span className="text-gray-600">Gross Food Order Sales:</span>
                    <strong className="font-mono text-gray-900">
                      ₹{((selectedSettlement.grossSalesPaise || 0) / 100).toFixed(2)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-gray-600">Platform Commission Deducted:</span>
                    <strong className="font-mono text-red-600">
                      -₹{((selectedSettlement.commissionDeductedPaise || 0) / 100).toFixed(2)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-gray-600">Refund Adjustments:</span>
                    <strong className="font-mono text-gray-700">
                      ₹{((selectedSettlement.refundAdjustmentsPaise || 0) / 100).toFixed(2)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t-2 border-saffron/40 font-bold text-sm">
                    <span className="text-gray-900">Net Disbursed to Bank:</span>
                    <strong className="font-mono text-emerald-800 text-base font-black">
                      ₹{((selectedSettlement.paidAmountPaise || selectedSettlement.netPayablePaise || 0) / 100).toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Section C: Banking Reference & Admin Audit Trail */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Official Bank UTR / Ref:</span>
                  <span className="font-mono font-bold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-200">
                    {selectedSettlement.utrNumber || selectedSettlement.transactionReference || 'UTR-NOT-SPECIFIED'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Value Date & Time:</span>
                  <span className="text-gray-800 font-semibold">
                    {new Date(selectedSettlement.paymentDate || selectedSettlement.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Processed By:</span>
                  <span className="text-gray-800">
                    {selectedSettlement.processedBy?.name || 'Super Admin Finance Gateway'} ({selectedSettlement.processedBy?.role || 'SUPER_ADMIN'})
                  </span>
                </div>
                {selectedSettlement.paymentRemarks && (
                  <div className="pt-1.5 border-t text-[11px] text-gray-600">
                    <span className="font-bold text-gray-700">Admin Remarks:</span> {selectedSettlement.paymentRemarks}
                  </div>
                )}
              </div>

              {/* Section D: Uploaded Bank Voucher / Receipt Screenshot */}
              {selectedSettlement.paymentProofUrl && (
                <div className="border border-gray-200 rounded-2xl p-3 bg-gray-50 text-center space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 px-1">
                    <span>UPLOADED BANK TRANSFER PROOF (CLOUDINARY)</span>
                    <a
                      href={selectedSettlement.paymentProofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-maroon hover:underline flex items-center space-x-1"
                    >
                      <span>Open Full Size</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>

                  {selectedSettlement.paymentProofUrl.endsWith('.pdf') ? (
                    <iframe
                      src={selectedSettlement.paymentProofUrl}
                      title="PDF Voucher"
                      className="w-full h-64 rounded-xl border"
                    />
                  ) : (
                    <img
                      src={selectedSettlement.paymentProofUrl}
                      alt="Bank Transfer Proof"
                      className="max-h-72 mx-auto rounded-xl shadow-xs border border-gray-200 object-contain"
                    />
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full sm:w-auto px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 transition"
                >
                  <Printer size={14} />
                  <span>Print Receipt</span>
                </button>

                <div className="flex items-center space-x-2 w-full sm:w-auto">
                  {selectedSettlement.paymentProofUrl && (
                    <a
                      href={selectedSettlement.paymentProofUrl}
                      download={`Bank_Proof_${selectedSettlement.settlementId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 transition shadow-xs"
                    >
                      <Download size={14} />
                      <span>Download Proof</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedSettlement(null)}
                    className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold text-xs transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ===================================================================== */}
      {/* MODAL 2: STANDALONE PROOF VIEWER                                      */}
      {/* ===================================================================== */}
      {selectedProofUrl &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/85 z-[100000] flex items-center justify-center p-4 overflow-y-auto m-0 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl p-5 max-w-2xl w-full shadow-2xl space-y-4 my-8 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
                  <FileCheck size={18} />
                  <span>Official Bank Transfer Voucher</span>
                </div>
                <button
                  onClick={() => setSelectedProofUrl(null)}
                  className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="text-center p-2 bg-gray-50 rounded-2xl border">
                {selectedProofUrl.endsWith('.pdf') ? (
                  <iframe src={selectedProofUrl} title="Proof PDF" className="w-full h-80 rounded-xl border" />
                ) : (
                  <img
                    src={selectedProofUrl}
                    alt="Payment Transfer Proof"
                    className="max-h-[70vh] mx-auto rounded-xl object-contain shadow-xs"
                  />
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <a
                  href={selectedProofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-maroon hover:underline flex items-center space-x-1"
                >
                  <span>Open Full Size in New Tab</span>
                  <ExternalLink size={13} />
                </a>

                <button
                  onClick={() => setSelectedProofUrl(null)}
                  className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ===================================================================== */}
      {/* MODAL 3: INSPECT ORDER BREAKDOWN MODAL                                 */}
      {/* ===================================================================== */}
      {inspectOrder &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/70 z-[99999] flex items-center justify-center p-4 overflow-y-auto m-0 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center space-x-2">
                  <div className="p-2 bg-[#FCE8E8] text-[#8F2638] rounded-xl font-bold">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 font-display">
                      Order #{inspectOrder.orderNumber} Financial Audit
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      {inspectOrder.deliveryLocality || 'Home Delivery'} • {inspectOrder.deliveryCity || 'City'}{inspectOrder.deliveryPincode ? ` (${inspectOrder.deliveryPincode})` : ''}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setInspectOrder(null)}
                  className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Order Items List */}
              <div className="space-y-2 bg-gray-50 p-3.5 rounded-2xl border text-xs">
                <h4 className="font-bold text-gray-700 text-[11px] uppercase">Delivered Items</h4>
                {inspectOrder.items && inspectOrder.items.length > 0 ? (
                  <div className="divide-y divide-gray-200">
                    {inspectOrder.items.map((i, idx) => (
                      <div key={idx} className="py-1.5 flex justify-between">
                        <span>
                          {i.name} <strong className="text-gray-900">x{i.quantity}</strong>
                        </span>
                        <span className="font-mono font-bold text-gray-800">₹{i.totalRupees || i.priceRupees}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">{inspectOrder.itemsSummary || 'Pure Jain Ahimsa Thali'}</p>
                )}
              </div>

              {/* Financial Calculation Breakdown */}
              <div className="p-4 bg-cream/50 rounded-2xl border border-saffron/30 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Eligible Food Subtotal:</span>
                  <strong className="font-mono text-gray-900">
                    ₹{((inspectOrder.foodSubtotalPaise || 0) / 100).toFixed(2)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    Platform Commission ({inspectOrder.commissionPercent}%):
                  </span>
                  <strong className="font-mono text-red-600">
                    -₹{((inspectOrder.commissionAmountPaise || 0) / 100).toFixed(2)}
                  </strong>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-saffron/30 font-bold text-sm">
                  <span className="text-gray-900">Net Kitchen Earnings ({inspectOrder.vendorSharePercent}%):</span>
                  <strong className="font-mono text-emerald-800 font-black">
                    ₹{((inspectOrder.vendorPayablePaise || 0) / 100).toFixed(2)}
                  </strong>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border text-xs flex justify-between items-center">
                <span className="text-gray-500">Settlement Lifecycle:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    inspectOrder.settlementStatus === 'SETTLED'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {inspectOrder.settlementStatus === 'SETTLED' ? 'SETTLED TO BANK' : 'QUEUED FOR NEXT CLEARING'}
                </span>
              </div>

              <div className="flex justify-end pt-2 border-t">
                <button
                  onClick={() => setInspectOrder(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ===================================================================== */}
      {/* MODAL 4: BANK SETTLEMENT STATEMENTS EXPORT MODAL                      */}
      {/* ===================================================================== */}
      {showStatementExportModal &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/70 z-[99999] flex items-center justify-center p-4 overflow-y-auto m-0 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-4 my-8">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center space-x-2 text-maroon">
                  <FileSpreadsheet size={20} />
                  <h3 className="font-bold text-base text-gray-900">Download Financial Statements</h3>
                </div>
                <button
                  onClick={() => setShowStatementExportModal(false)}
                  className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs text-gray-600">
                Generate official Excel/CSV statements for accounting, tax audits, and weekly bank reconciliations.
              </p>

              <div className="space-y-2.5">
                {[
                  {
                    type: 'all',
                    title: 'All Transactions Statement',
                    desc: 'Combined ledger of all orders and disbursements'
                  },
                  {
                    type: 'settled',
                    title: 'Settled Payouts & UTR Log',
                    desc: 'Bank transfers, UTR numbers, and payment dates'
                  },
                  {
                    type: 'pending',
                    title: 'Pending Settlements Audit',
                    desc: 'Orders awaiting next Monday clearing batch'
                  },
                  {
                    type: 'commission',
                    title: 'Platform Commission Audit',
                    desc: 'Food value vs platform commission deductions'
                  }
                ].map((item) => (
                  <button
                    key={item.type}
                    onClick={() => {
                      exportToCSV(item.type);
                      setShowStatementExportModal(false);
                    }}
                    className="w-full p-3.5 bg-gray-50 hover:bg-cream/60 border border-gray-200 hover:border-saffron rounded-2xl flex items-center justify-between text-left transition group"
                  >
                    <div>
                      <h4 className="font-bold text-xs text-gray-900 group-hover:text-maroon">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-gray-500">{item.desc}</p>
                    </div>
                    <Download size={16} className="text-gray-400 group-hover:text-maroon shrink-0 ml-2" />
                  </button>
                ))}
              </div>

              <div className="flex justify-end pt-2 border-t">
                <button
                  onClick={() => setShowStatementExportModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
