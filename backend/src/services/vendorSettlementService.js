import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { Order } from '../models/Order.js';
import { VendorSettlement } from '../models/VendorSettlement.js';
import { Ledger } from '../models/Ledger.js';
import { commissionEngine } from './commissionEngine.js';
import { Notification } from '../models/Notification.js';
import { SystemSetting } from '../models/SystemSetting.js';
import { auditService } from './auditService.js';
import { uploadBase64ToCloudinary } from './uploadService.js';
import { broadcastEvent } from '../utils/socket.js';

export class VendorSettlementService {
  /**
   * Resolve start and end dates based on filter string
   */
  getPeriodDateRange(period = 'all', customStart, customEnd) {
    const now = new Date();
    let startDate = null;
    let endDate = new Date(now);

    switch (period.toLowerCase()) {
      case 'today': {
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case 'yesterday': {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(startDate);
        endDate.setHours(23, 59, 59, 999);
        break;
      }
      case 'daily':
      case 'last7days':
      case 'thisweek': {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case 'thismonth': {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      }
      case 'monthly':
      case 'last30days': {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 30);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case 'quarterly': {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 90);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case 'yearly': {
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      }
      case 'custom': {
        if (customStart) startDate = new Date(customStart);
        if (customEnd) {
          endDate = new Date(customEnd);
          endDate.setHours(23, 59, 59, 999);
        }
        break;
      }
      case 'all':
      default: {
        startDate = null;
        endDate = null;
        break;
      }
    }

    return { startDate, endDate };
  }

  /**
   * Vendor Settlement & Reconciliation Dashboard
   * Lists ALL registered & approved vendors with sales, commission, settled, pending balances
   */
  async getDashboard({
    period = 'all',
    startDate: customStart,
    endDate: customEnd,
    search = '',
    statusFilter = 'ALL',
    page = 1,
    limit = 50,
    sortField = 'pendingSettlementPaise',
    sortOrder = 'desc'
  }) {
    const { startDate, endDate } = this.getPeriodDateRange(period, customStart, customEnd);

    // 1. Fetch ALL vendors (even with zero sales)
    const vendorQuery = {};
    if (search && search.trim()) {
      const q = search.trim();
      vendorQuery.$or = [
        { kitchenName: { $regex: q, $options: 'i' } },
        { ownerName: { $regex: q, $options: 'i' } },
        { 'address.city': { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } }
      ];
    }

    const allVendors = await Vendor.find(vendorQuery)
      .select('kitchenName ownerName phone status address createdAt commissionRatePercent customCommission bankDetails')
      .lean();

    // 2. Fetch all orders and settlements
    const orderMatch = { orderStatus: 'DELIVERED' };
    const dateFilteredMatch = { ...orderMatch };
    if (startDate && endDate) {
      dateFilteredMatch.createdAt = { $gte: startDate, $lte: endDate };
    }

    const [allCompletedOrders, periodCompletedOrders, allSettlements] = await Promise.all([
      Order.find(orderMatch).select('vendor pricing createdAt orderNumber orderStatus vendorSettlementStatus').lean(),
      (startDate && endDate) ? Order.find(dateFilteredMatch).select('vendor pricing createdAt').lean() : null,
      VendorSettlement.find().sort({ createdAt: -1 }).lean()
    ]);

    // Group orders and settlements by vendor ID
    const lifetimeOrdersByVendor = {};
    allCompletedOrders.forEach(o => {
      const vId = (o.vendor?._id || o.vendor).toString();
      if (!lifetimeOrdersByVendor[vId]) lifetimeOrdersByVendor[vId] = [];
      lifetimeOrdersByVendor[vId].push(o);
    });

    const periodOrdersByVendor = {};
    const relevantOrders = periodCompletedOrders || allCompletedOrders;
    relevantOrders.forEach(o => {
      const vId = (o.vendor?._id || o.vendor).toString();
      if (!periodOrdersByVendor[vId]) periodOrdersByVendor[vId] = [];
      periodOrdersByVendor[vId].push(o);
    });

    const settlementsByVendor = {};
    allSettlements.forEach(s => {
      const vId = (s.vendor?._id || s.vendor).toString();
      if (!settlementsByVendor[vId]) settlementsByVendor[vId] = [];
      settlementsByVendor[vId].push(s);
    });

    // 3. Compute metrics for every single vendor
    let totalGrossSalesPaise = 0;
    let totalCommissionPaise = 0;
    let totalNetEarningsPaise = 0;
    let totalSettledPaise = 0;
    let totalPendingSettlementPaise = 0;
    let pendingClearanceCount = 0;

    const vendorRows = allVendors.map(vendor => {
      const vId = vendor._id.toString();
      const lifeOrders = lifetimeOrdersByVendor[vId] || [];
      const periodOrders = periodOrdersByVendor[vId] || [];
      const vendorSettlements = settlementsByVendor[vId] || [];

      // Lifetime financial totals (authoritative for balance)
      const lifetimeGrossPaise = lifeOrders.reduce((sum, o) => sum + (o.pricing?.foodSubtotalPaise || 0), 0);
      const lifetimeCommPaise = lifeOrders.reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0), 0);
      const lifetimeNetEarningsPaise = lifeOrders.reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0);

      // Period financial totals (for reporting filters)
      const periodGrossPaise = periodOrders.reduce((sum, o) => sum + (o.pricing?.foodSubtotalPaise || 0), 0);
      const periodCommPaise = periodOrders.reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0), 0);
      const periodPlatformFeePaise = periodOrders.reduce((sum, o) => sum + (o.pricing?.platformFeePaise || 0), 0);
      const periodTaxPaise = periodOrders.reduce((sum, o) => sum + (o.pricing?.taxPaise || 0), 0);
      const periodNetEarningsPaise = periodOrders.reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0);

      // Settlements totals (amounts actually paid to bank)
      const previouslyPaidPaise = vendorSettlements
        .filter(s => ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status))
        .reduce((sum, s) => sum + (s.netPayablePaise || s.paidAmountPaise || 0), 0);

      // Pending settlement balance = Total earned - Total settled
      const pendingSettlementPaise = Math.max(0, lifetimeNetEarningsPaise - previouslyPaidPaise);

      // Last settlement date
      const lastSettlement = vendorSettlements[0];
      const lastSettlementDate = lastSettlement?.settledAt || lastSettlement?.paymentDate || lastSettlement?.createdAt || null;

      // Settlement Status
      let settlementStatus = 'NO_ORDERS';
      if (lifeOrders.length > 0) {
        if (pendingSettlementPaise === 0 && previouslyPaidPaise > 0) {
          settlementStatus = 'PAID';
        } else if (previouslyPaidPaise > 0 && pendingSettlementPaise > 0) {
          settlementStatus = 'PARTIALLY_PAID';
        } else {
          settlementStatus = 'PENDING';
        }
      }

      // Aggregate global KPIs
      totalGrossSalesPaise += periodGrossPaise;
      totalCommissionPaise += periodCommPaise;
      totalNetEarningsPaise += periodNetEarningsPaise;
      totalSettledPaise += previouslyPaidPaise;
      totalPendingSettlementPaise += pendingSettlementPaise;
      if (pendingSettlementPaise > 0) pendingClearanceCount++;

      return {
        vendorId: vendor._id,
        kitchenName: vendor.kitchenName,
        ownerName: vendor.ownerName,
        city: vendor.address?.city || 'Delhi',
        registeredDate: vendor.createdAt,
        totalOrders: lifeOrders.length,
        completedOrders: lifeOrders.length,
        cancelledOrders: 0,
        periodOrderCount: periodOrders.length,
        grossFoodSalesPaise: periodGrossPaise,
        grossFoodSalesRupees: (periodGrossPaise / 100).toFixed(2),
        platformCommissionPaise: periodCommPaise,
        platformCommissionRupees: (periodCommPaise / 100).toFixed(2),
        platformFeesPaise: periodPlatformFeePaise,
        gstPaise: periodTaxPaise,
        refundAdjustmentsPaise: 0,
        otherAdjustmentsPaise: 0,
        netVendorEarningsPaise: periodNetEarningsPaise,
        netVendorEarningsRupees: (periodNetEarningsPaise / 100).toFixed(2),
        lifetimeEarningsPaise: lifetimeNetEarningsPaise,
        previouslyPaidPaise,
        previouslyPaidRupees: (previouslyPaidPaise / 100).toFixed(2),
        pendingSettlementPaise,
        pendingSettlementRupees: (pendingSettlementPaise / 100).toFixed(2),
        lastSettlementDate,
        settlementStatus,
        bankDetails: vendor.bankDetails || {},
        settlementCount: vendorSettlements.length
      };
    });

    // 4. Filter by status if requested
    let filteredRows = vendorRows;
    if (statusFilter && statusFilter !== 'ALL') {
      filteredRows = vendorRows.filter(r => r.settlementStatus === statusFilter);
    }

    // 5. Sorting
    filteredRows.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    // 6. Pagination
    const totalRecords = filteredRows.length;
    const startIndex = (page - 1) * limit;
    const paginatedRows = filteredRows.slice(startIndex, startIndex + limit);

    // 7. Interactive Chart Aggregations
    const timeSeriesMap = {};
    allCompletedOrders.forEach(o => {
      const d = new Date(o.createdAt).toISOString().slice(0, 10);
      if (!timeSeriesMap[d]) {
        timeSeriesMap[d] = { date: d, grossSales: 0, commission: 0, netEarnings: 0 };
      }
      const food = (o.pricing?.foodSubtotalPaise || 0) / 100;
      const comm = (o.pricing?.platformCommissionPaise || 0) / 100;
      const net = (o.pricing?.vendorPayablePaise || 0) / 100;
      timeSeriesMap[d].grossSales += food;
      timeSeriesMap[d].commission += comm;
      timeSeriesMap[d].netEarnings += net;
    });

    const salesTrend = Object.values(timeSeriesMap).sort((a, b) => a.date.localeCompare(b.date));

    // Top 5 vendors by sales
    const vendorSalesComparison = [...vendorRows]
      .sort((a, b) => b.grossFoodSalesPaise - a.grossFoodSalesPaise)
      .slice(0, 6)
      .map(v => ({
        name: v.kitchenName,
        sales: Number(v.grossFoodSalesRupees),
        earnings: Number(v.netVendorEarningsRupees),
        commission: Number(v.platformCommissionRupees)
      }));

    return {
      kpis: {
        totalVendors: allVendors.length,
        grossSalesRupees: (totalGrossSalesPaise / 100).toFixed(2),
        commissionRupees: (totalCommissionPaise / 100).toFixed(2),
        vendorEarningsRupees: (totalNetEarningsPaise / 100).toFixed(2),
        totalSettledRupees: (totalSettledPaise / 100).toFixed(2),
        totalPendingSettlementRupees: (totalPendingSettlementPaise / 100).toFixed(2),
        pendingClearanceCount
      },
      vendors: paginatedRows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit)
      },
      charts: {
        salesTrend: salesTrend.slice(-14),
        vendorSalesComparison,
        settlementDistribution: [
          { name: 'Settled to Bank', value: totalSettledPaise / 100, color: '#16A34A' },
          { name: 'Pending Clearance', value: totalPendingSettlementPaise / 100, color: '#EA580C' }
        ]
      },
      recentSettlements: allSettlements.slice(0, 10).map(s => {
        const v = allVendors.find(vend => vend._id.toString() === (s.vendor?._id || s.vendor)?.toString());
        return {
          ...s,
          vendorName: v?.kitchenName || 'Kitchen Partner',
          netPayableRupees: ((s.netPayablePaise || 0) / 100).toFixed(2),
          paidAmountRupees: ((s.paidAmountPaise || s.netPayablePaise || 0) / 100).toFixed(2)
        };
      })
    };
  }

  /**
   * Detailed Financial Profile for a Specific Vendor
   */
  async getVendorDetails(vendorId) {
    const vendor = await Vendor.findById(vendorId).lean();
    if (!vendor) throw new Error('Vendor not found.');

    const [orders, settlements] = await Promise.all([
      Order.find({ vendor: vendorId, orderStatus: 'DELIVERED' })
        .select('orderNumber createdAt items pricing deliveryAddress orderStatus vendorSettlementStatus')
        .sort({ createdAt: -1 })
        .lean(),
      VendorSettlement.find({ vendor: vendorId }).sort({ createdAt: -1 }).lean()
    ]);

    const totalOrders = orders.length;
    const grossFoodPaise = orders.reduce((sum, o) => sum + (o.pricing?.foodSubtotalPaise || 0), 0);
    const commissionPaise = orders.reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0), 0);
    const netPayablePaise = orders.reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0);

    const settledPaise = settlements
      .filter(s => ['PAID', 'PROCESSED', 'APPROVED'].includes(s.status))
      .reduce((sum, s) => sum + (s.netPayablePaise || s.paidAmountPaise || 0), 0);

    const pendingPaise = Math.max(0, netPayablePaise - settledPaise);
    const lastSettlement = settlements[0];

    const orderBreakdown = orders.map(o => {
      const foodPaise = o.pricing?.foodSubtotalPaise || 0;
      const commPct = o.pricing?.platformCommissionPercent ?? 20;
      const commPaise = o.pricing?.platformCommissionPaise ?? Math.round((foodPaise * commPct) / 100);
      const netPaise = o.pricing?.vendorPayablePaise ?? (foodPaise - commPaise);

      return {
        _id: o._id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        deliveryLocality: o.deliveryAddress?.locality || o.deliveryAddress?.city || 'Doorstep',
        deliveryPincode: o.deliveryAddress?.pincode || '',
        foodItems: (o.items || []).map(i => `${i.name} (x${i.quantity})`).join(', '),
        foodSubtotalRupees: (foodPaise / 100).toFixed(2),
        commissionPercent: commPct,
        commissionRupees: (commPaise / 100).toFixed(2),
        refundAdjustmentRupees: '0.00',
        vendorPayableRupees: (netPaise / 100).toFixed(2),
        vendorPayablePaise: netPaise,
        settlementStatus: o.vendorSettlementStatus || 'PENDING'
      };
    });

    return {
      vendor: {
        _id: vendor._id,
        kitchenName: vendor.kitchenName,
        ownerName: vendor.ownerName,
        phone: vendor.phone,
        city: vendor.address?.city || 'Delhi',
        bankDetails: vendor.bankDetails || {},
        createdAt: vendor.createdAt
      },
      salesSummary: {
        totalOrders,
        completedOrders: totalOrders,
        grossFoodRupees: (grossFoodPaise / 100).toFixed(2),
        commissionDeductedRupees: (commissionPaise / 100).toFixed(2),
        refundDeductionsRupees: '0.00',
        netPayableRupees: (netPayablePaise / 100).toFixed(2)
      },
      settlementSummary: {
        totalEarnedRupees: (netPayablePaise / 100).toFixed(2),
        alreadySettledRupees: (settledPaise / 100).toFixed(2),
        pendingSettlementRupees: (pendingPaise / 100).toFixed(2),
        pendingSettlementPaise: pendingPaise,
        transactionCount: settlements.length,
        lastPaymentDate: lastSettlement?.settledAt || lastSettlement?.paymentDate || null
      },
      settlementHistory: settlements.map(s => ({
        _id: s._id,
        settlementId: s.settlementId || s.settlementBatchId,
        paymentDate: s.paymentDate || s.settledAt || s.createdAt,
        amountRupees: ((s.netPayablePaise || s.paidAmountPaise || 0) / 100).toFixed(2),
        paymentMethod: s.paymentMethod || 'IMPS',
        utrNumber: s.utrNumber || s.transactionReference || 'N/A',
        paymentProofUrl: s.paymentProofUrl || null,
        status: s.status,
        remarks: s.paymentRemarks || '',
        orderCount: s.orderCount || 0
      })),
      orders: orderBreakdown
    };
  }

  /**
   * Process & Settle Vendor Payment
   * Supports Full & Partial settlement with Cloudinary proof upload
   */
  async processPayment({
    vendorId,
    amountRupees,
    paymentMethod = 'IMPS',
    transactionReference,
    bankLastFour,
    paymentRemarks = '',
    paymentDate,
    paymentProofBase64,
    adminUser
  }) {
    if (!vendorId) throw new Error('Vendor ID is required.');
    if (!transactionReference || !transactionReference.trim()) {
      throw new Error('Transaction Reference / Bank UTR Number is required.');
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) throw new Error('Vendor not found.');

    const paymentAmountPaise = Math.round(Number(amountRupees) * 100);
    if (isNaN(paymentAmountPaise) || paymentAmountPaise <= 0) {
      throw new Error('Please enter a valid settlement amount greater than ₹0.');
    }

    // Check available pending balance
    const orders = await Order.find({ vendor: vendorId, orderStatus: 'DELIVERED' }).lean();
    const totalEarnedPaise = orders.reduce((sum, o) => sum + (o.pricing?.vendorPayablePaise || 0), 0);

    const pastSettlements = await VendorSettlement.find({
      vendor: vendorId,
      status: { $in: ['PAID', 'PROCESSED', 'APPROVED'] }
    }).lean();
    const alreadyPaidPaise = pastSettlements.reduce((sum, s) => sum + (s.netPayablePaise || s.paidAmountPaise || 0), 0);

    const availablePendingPaise = Math.max(0, totalEarnedPaise - alreadyPaidPaise);
    if (paymentAmountPaise > availablePendingPaise) {
      throw new Error(`Settlement amount (₹${(paymentAmountPaise / 100).toFixed(2)}) exceeds available pending balance (₹${(availablePendingPaise / 100).toFixed(2)}).`);
    }

    // Upload payment proof if provided
    let proofUrl = null;
    let proofPublicId = null;
    if (paymentProofBase64 && paymentProofBase64.startsWith('data:')) {
      try {
        const uploadResult = await uploadBase64ToCloudinary(paymentProofBase64, {
          folder: 'settlements/vendor-proofs'
        });
        proofUrl = uploadResult.secure_url;
        proofPublicId = uploadResult.public_id;
      } catch (uploadErr) {
        console.warn('Cloudinary upload warning:', uploadErr.message);
      }
    } else if (typeof paymentProofBase64 === 'string' && paymentProofBase64.startsWith('http')) {
      proofUrl = paymentProofBase64;
    }

    // Generate identifiers
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const dateCode = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const settlementId = `SET-VEND-${dateCode}-${randomSuffix}`;
    const settlementReceiptNumber = `REC-${Date.now()}`;

    // Select pending orders covered by this settlement
    const pendingOrders = orders.filter(o => o.vendorSettlementStatus !== 'SETTLED');
    const coveredOrderIds = [];
    let allocated = 0;
    for (const ord of pendingOrders) {
      coveredOrderIds.push(ord._id);
      allocated += (ord.pricing?.vendorPayablePaise || 0);
      if (allocated >= paymentAmountPaise) break;
    }

    const remainingPendingAfterPay = availablePendingPaise - paymentAmountPaise;
    const finalStatus = remainingPendingAfterPay === 0 ? 'PAID' : 'PARTIALLY_PAID';

    // Create Settlement Record
    const settlement = await VendorSettlement.create({
      settlementId,
      settlementBatchId: settlementId,
      vendor: vendor._id,
      orderIds: coveredOrderIds,
      periodStart: orders[orders.length - 1]?.createdAt || new Date(),
      periodEnd: orders[0]?.createdAt || new Date(),
      orderCount: coveredOrderIds.length,
      grossSalesPaise: orders.reduce((sum, o) => sum + (o.pricing?.foodSubtotalPaise || 0), 0),
      commissionDeductedPaise: orders.reduce((sum, o) => sum + (o.pricing?.platformCommissionPaise || 0), 0),
      netEarningsPaise: totalEarnedPaise,
      netPayablePaise: paymentAmountPaise,
      paidAmountPaise: paymentAmountPaise,
      pendingAmountPaise: remainingPendingAfterPay,
      paymentMethod,
      transactionReference: transactionReference.trim(),
      utrNumber: transactionReference.trim(),
      bankLastFour: bankLastFour || vendor.bankDetails?.accountNumber?.slice(-4) || 'XXXX',
      paymentProofUrl: proofUrl,
      paymentProofPublicId: proofPublicId,
      paymentRemarks: paymentRemarks || `Vendor bank disbursement via ${paymentMethod}`,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      status: 'PAID',
      processedBy: adminUser?._id,
      settlementReceiptNumber,
      auditLog: [{
        action: 'PAYMENT_SETTLED',
        adminName: adminUser?.name || 'Super Admin',
        adminId: adminUser?._id,
        timestamp: new Date(),
        note: `Settled ₹${(paymentAmountPaise / 100).toFixed(2)} via ${paymentMethod}. UTR: ${transactionReference}`,
        newStatus: 'PAID'
      }]
    });

    // Mark covered orders
    if (coveredOrderIds.length > 0) {
      await Order.updateMany(
        { _id: { $in: coveredOrderIds } },
        { vendorSettlementStatus: 'SETTLED', vendorSettlementId: settlement._id }
      );
    }

    // Record balanced double-entry Ledger entries
    await commissionEngine.postBalancedJournal({
      referenceType: 'SETTLEMENT',
      referenceId: settlementId,
      adminUser,
      entries: [
        {
          entryType: 'VENDOR_PAYOUT',
          ledgerAccount: 'VENDOR',
          accountName: 'Vendor Kitchen Payable Clearing',
          direction: 'DEBIT',
          amountPaise: paymentAmountPaise,
          partyType: 'VENDOR',
          partyId: vendor._id.toString(),
          description: `Bank payout to kitchen ${vendor.kitchenName} via ${paymentMethod} (UTR: ${transactionReference})`
        },
        {
          entryType: 'BANK_CLEARING',
          ledgerAccount: 'BANK',
          accountName: 'Platform Settlement Bank Account',
          direction: 'CREDIT',
          amountPaise: paymentAmountPaise,
          partyType: 'VENDOR',
          partyId: vendor._id.toString(),
          description: `Bank disbursement to ${vendor.kitchenName} via ${paymentMethod} (UTR: ${transactionReference})`
        }
      ]
    });

    // Audit action log
    await auditService.logAction({
      adminId: adminUser?._id,
      adminName: adminUser?.name || 'Super Admin',
      role: adminUser?.role || 'SUPER_ADMIN',
      action: 'SETTLE_VENDOR_PAYMENT',
      entity: 'VendorSettlement',
      entityId: settlement._id,
      newValue: {
        settlementId,
        vendorId: vendor._id,
        amountRupees: (paymentAmountPaise / 100).toFixed(2),
        paymentMethod,
        utrNumber: transactionReference,
        status: 'PAID'
      }
    });

    // Real-Time Socket Broadcast to synchronize Vendor Dashboard & Admin ERP
    const evtPayload = {
      vendorId: vendor._id.toString(),
      settlementId,
      amountRupees: (paymentAmountPaise / 100).toFixed(2),
      remainingPendingRupees: (remainingPendingAfterPay / 100).toFixed(2),
      paymentMethod,
      utrNumber: transactionReference,
      paymentDate: settlement.paymentDate,
      paymentProofUrl: proofUrl,
      receiptNumber: settlementReceiptNumber,
      timestamp: new Date()
    };
    broadcastEvent('VENDOR_SETTLEMENT_COMPLETED', evtPayload);
    broadcastEvent('VENDOR_PAYMENT_COMPLETED', evtPayload);
    broadcastEvent('settlement_updated', { trigger: 'vendor_payment_settled', vendorId: vendor._id.toString() });
    broadcastEvent('finance:updated', { trigger: 'vendor_payment_settled', vendorId: vendor._id.toString() });
    broadcastEvent('finance:ledger:posted', { referenceId: settlementId, type: 'VENDOR_PAYOUT' });

    // Direct in-app notification to vendor
    try {
      if (vendor.user) {
        await Notification.create({
          recipient: vendor.user,
          type: 'SUCCESS',
          title: 'Bank Settlement Paid',
          message: `Payout of ₹${(paymentAmountPaise / 100).toFixed(2)} has been successfully transferred to your bank account via ${paymentMethod}. Bank UTR: ${transactionReference}. You can download the settlement receipt from your Settlements tab.`
        });
      }
    } catch (notifErr) {
      console.warn('Vendor settlement notification warning:', notifErr.message);
    }

    return {
      settlement,
      receiptNumber: settlementReceiptNumber,
      remainingPendingRupees: (remainingPendingAfterPay / 100).toFixed(2)
    };
  }
}

export const vendorSettlementService = new VendorSettlementService();
