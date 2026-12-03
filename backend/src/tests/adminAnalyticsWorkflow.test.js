import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import {
  calculateDateRange,
  getOverviewAnalytics,
  getVendorRegistrationAnalytics,
  getVendorSalesAnalytics,
  getVendorPerformanceReport,
  getPeriodAggregatedReports,
  getFullExportDataset
} from '../services/adminAnalyticsService.js';
import { Vendor, User, Order } from '../models/index.js';

test('Real-Time Admin Analytics & Business Intelligence Workflow Test', async (t) => {
  await connectDB();

  await t.test('1. Global Date Filter System: calculation of all 8 date intervals', async () => {
    const todayRange = calculateDateRange('today');
    assert.equal(todayRange.granularity, 'hour');
    assert.ok(todayRange.startDate <= todayRange.endDate);

    const yesterdayRange = calculateDateRange('yesterday');
    assert.equal(yesterdayRange.granularity, 'hour');
    assert.ok(yesterdayRange.startDate < todayRange.startDate);

    const weekRange = calculateDateRange('thisWeek');
    assert.equal(weekRange.granularity, 'day');

    const last7DaysRange = calculateDateRange('last7days');
    assert.equal(last7DaysRange.granularity, 'day');

    const monthRange = calculateDateRange('thisMonth');
    assert.equal(monthRange.granularity, 'day');

    const last30DaysRange = calculateDateRange('last30days');
    assert.equal(last30DaysRange.granularity, 'day');

    const yearRange = calculateDateRange('thisYear');
    assert.equal(yearRange.granularity, 'month');

    const customRange = calculateDateRange('custom', '2026-01-01', '2026-06-30');
    assert.ok(customRange.startDate instanceof Date);
    assert.ok(customRange.endDate instanceof Date);
    assert.equal(customRange.granularity, 'month');
  });

  await t.test('2. Overview Analytics computes live database KPIs & time-series', async () => {
    const overview = await getOverviewAnalytics({ range: 'last30days' });
    assert.ok(overview);
    assert.ok(overview.kpis);
    assert.ok(typeof overview.kpis.grossOrderValuePaise === 'number');
    assert.ok(typeof overview.kpis.netPlatformRevenuePaise === 'number');
    assert.ok(typeof overview.kpis.totalOrders === 'number');
    assert.ok(Array.isArray(overview.charts.salesAndOrdersTrend));
    assert.ok(Array.isArray(overview.charts.stationDistribution));
  });

  await t.test('3. Vendor Registration Analytics returns KPIs, trend buckets, and Excel table records', async () => {
    const regReport = await getVendorRegistrationAnalytics({
      range: 'thisYear',
      status: 'ALL',
      page: 1,
      limit: 10
    });
    assert.ok(regReport);
    assert.ok(regReport.kpis);
    assert.ok(typeof regReport.kpis.totalRegisteredVendors === 'number');
    assert.ok(typeof regReport.kpis.approvedVendors === 'number');
    assert.ok(Array.isArray(regReport.registrationTrend));
    assert.ok(Array.isArray(regReport.table.records));
    assert.ok(regReport.table.pagination);

    if (regReport.table.records.length > 0) {
      const first = regReport.table.records[0];
      assert.ok(first.vendorId);
      assert.ok(first.restaurantName);
      assert.ok(first.status);
    }
  });

  await t.test('4. Vendor Sales Analytics computes financial breakdown & order sales records', async () => {
    const salesReport = await getVendorSalesAnalytics({
      range: 'last30days',
      page: 1,
      limit: 10
    });
    assert.ok(salesReport);
    assert.ok(salesReport.kpis);
    assert.ok(typeof salesReport.kpis.totalVendorSalesPaise === 'number');
    assert.ok(typeof salesReport.kpis.totalCompletedOrders === 'number');
    assert.ok(Array.isArray(salesReport.charts.salesTrend));
    assert.ok(Array.isArray(salesReport.table.records));

    if (salesReport.table.records.length > 0) {
      const firstOrd = salesReport.table.records[0];
      assert.ok(firstOrd.orderId);
      assert.ok(firstOrd.grandTotal !== undefined);
      assert.ok(firstOrd.vendorPayable !== undefined);
      assert.ok(firstOrd.orderStatus);
    }
  });

  await t.test('5. Combined Vendor Performance Report: Registration vs Sales correlation', async () => {
    const perfReport = await getVendorPerformanceReport({ range: 'thisYear' });
    assert.ok(perfReport);
    assert.ok(perfReport.kpis);
    assert.ok(typeof perfReport.kpis.vendorsGeneratingSales === 'number');
    assert.ok(typeof perfReport.kpis.vendorsWithZeroSales === 'number');
    assert.ok(Array.isArray(perfReport.performanceList));
    assert.ok(perfReport.activationTrends);
  });

  await t.test('6. Period Aggregated Reports: Daily, Weekly, Monthly, and Yearly', async () => {
    const daily = await getPeriodAggregatedReports({ period: 'daily', limit: 10 });
    assert.equal(daily.period, 'daily');
    assert.ok(Array.isArray(daily.records));

    const monthly = await getPeriodAggregatedReports({ period: 'monthly', limit: 12 });
    assert.equal(monthly.period, 'monthly');
    assert.ok(Array.isArray(monthly.records));

    const yearly = await getPeriodAggregatedReports({ period: 'yearly', limit: 3 });
    assert.equal(yearly.period, 'yearly');
    assert.ok(Array.isArray(yearly.records));
  });

  await t.test('7. Master Excel Export Dataset contains all 8 required worksheets data', async () => {
    const exportDataset = await getFullExportDataset({ range: 'thisMonth' });
    assert.ok(exportDataset);
    assert.ok(exportDataset.overview);
    assert.ok(Array.isArray(exportDataset.registrations));
    assert.ok(Array.isArray(exportDataset.sales));
    assert.ok(Array.isArray(exportDataset.performance));
    assert.ok(Array.isArray(exportDataset.daily));
    assert.ok(Array.isArray(exportDataset.weekly));
    assert.ok(Array.isArray(exportDataset.monthly));
    assert.ok(Array.isArray(exportDataset.yearly));
  });

  await mongoose.disconnect();
});
