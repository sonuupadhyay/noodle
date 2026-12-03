import * as XLSX from 'xlsx';

/**
 * Downloads a Blob as a file in the browser
 */
function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}

/**
 * Computes dynamic column widths based on content length
 */
function calculateColumnWidths(data, headers) {
  const colWidths = headers.map((header) => ({ wch: Math.max(header.label.length, 12) }));

  data.forEach((row) => {
    headers.forEach((header, colIndex) => {
      const val = row[header.key] !== undefined && row[header.key] !== null ? String(row[header.key]) : '';
      if (val.length > colWidths[colIndex].wch) {
        colWidths[colIndex].wch = Math.min(val.length + 3, 50);
      }
    });
  });

  return colWidths;
}

/**
 * Export single table data to formatted .xlsx
 */
export function exportTableToExcel(data, filename = 'report.xlsx', sheetName = 'Report', columns) {
  if (!data || data.length === 0) {
    alert('No data available to export.');
    return;
  }

  const effectiveColumns = columns || Object.keys(data[0]).map((k) => ({ key: k, label: k }));
  const formattedRows = data.map((row) => {
    const formatted = {};
    effectiveColumns.forEach((col) => {
      formatted[col.label] = row[col.key] !== undefined && row[col.key] !== null ? row[col.key] : '';
    });
    return formatted;
  });

  const worksheet = XLSX.utils.json_to_sheet(formattedRows);
  worksheet['!cols'] = calculateColumnWidths(data, effectiveColumns);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));

  const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

/**
 * Export single table data to standard CSV
 */
export function exportTableToCSV(data, filename = 'report.csv', columns) {
  if (!data || data.length === 0) {
    alert('No data available to export.');
    return;
  }

  const effectiveColumns = columns || Object.keys(data[0]).map((k) => ({ key: k, label: k }));
  const headers = effectiveColumns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');

  const rows = data.map((row) => {
    return effectiveColumns
      .map((col) => {
        const val = row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '';
        return `"${val.replace(/"/g, '""')}"`;
      })
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/**
 * Master Enterprise Excel Export: Multi-Worksheet Comprehensive Workbook
 * Generates: Jain_Rail_Bhojan_Analytics_Report_<date>.xlsx with 8 worksheets:
 * 1. Executive Summary
 * 2. Vendor Registrations
 * 3. Vendor Sales
 * 4. Vendor Performance
 * 5. Daily Reports
 * 6. Weekly Reports
 * 7. Monthly Reports
 * 8. Yearly Reports
 */
export function exportMasterAnalyticsWorkbook(dataset, rangeLabel = 'All') {
  if (!dataset) return;

  const workbook = XLSX.utils.book_new();
  const timestamp = new Date().toISOString().slice(0, 10);

  // 1. Executive Summary Sheet
  const overview = dataset.overview?.kpis || {};
  const summaryRows = [
    { Metric: 'REPORT TITLE', Value: 'Jain Rail Bhojan – Super Admin Real-Time Analytics & Financial Report' },
    { Metric: 'GENERATED AT (IST)', Value: new Date().toLocaleString('en-IN') },
    { Metric: 'SELECTED DATE RANGE', Value: rangeLabel },
    { Metric: '----------------------------------------', Value: '----------------------------------------' },
    { Metric: 'Gross Order Value (₹)', Value: `₹${((overview.grossOrderValuePaise || 0) / 100).toFixed(2)}` },
    { Metric: 'Net Platform Revenue / Commission (₹)', Value: `₹${((overview.netPlatformRevenuePaise || 0) / 100).toFixed(2)}` },
    { Metric: 'Total Vendor Payables (₹)', Value: `₹${((overview.vendorPayablesPaise || 0) / 100).toFixed(2)}` },
    { Metric: 'Total Delivery Partner Payables (₹)', Value: `₹${((overview.deliveryPayablesPaise || 0) / 100).toFixed(2)}` },
    { Metric: 'Total Order Volume', Value: overview.totalOrders || 0 },
    { Metric: 'Completed Deliveries', Value: overview.completedOrders || 0 },
    { Metric: 'Pending / In-Kitchen Orders', Value: overview.pendingOrders || 0 },
    { Metric: 'Cancelled / Failed Orders', Value: overview.cancelledOrders || 0 },
    { Metric: 'Average Order Value (AOV)', Value: `₹${((overview.averageOrderValuePaise || 0) / 100).toFixed(2)}` },
    { Metric: '----------------------------------------', Value: '----------------------------------------' },
    { Metric: 'Total Registered Vendors (Lifetime)', Value: overview.totalVendors || 0 },
    { Metric: 'Active Approved Kitchens', Value: overview.activeKitchens || 0 },
    { Metric: 'Pending Kitchen Approvals', Value: overview.pendingVendors || 0 },
    { Metric: 'Total Delivery Partners', Value: overview.totalDeliveryPartners || 0 },
    { Metric: 'Online Active Delivery Runners', Value: overview.onlineDeliveryPartners || 0 },
    { Metric: 'Registered Marketplace Customers', Value: overview.totalCustomers || 0 }
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 40 }, { wch: 45 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Executive Summary');

  // 2. Vendor Registrations Sheet
  const regData = dataset.registrations || [];
  if (regData.length > 0) {
    const regRows = regData.map((v, i) => ({
      'Sr. No.': i + 1,
      'Vendor ID': v.vendorCode || v.vendorId,
      'Restaurant Name': v.restaurantName,
      'Owner Name': v.ownerName,
      'Mobile Number': v.mobileNumber,
      'Email': v.email,
      'City': v.city,
      'State': v.state || '',
      'Registration Date': v.registrationDate ? new Date(v.registrationDate).toLocaleDateString('en-IN') : '',
      'Approval Date': v.approvalDate ? new Date(v.approvalDate).toLocaleDateString('en-IN') : 'Pending',
      'Status': v.status,
      'Total Orders': v.totalOrders || 0,
      'Total Sales (₹)': `₹${v.totalSalesRupees || '0.00'}`
    }));
    const regSheet = XLSX.utils.json_to_sheet(regRows);
    regSheet['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(workbook, regSheet, 'Vendor Registrations');
  }

  // 3. Vendor Sales Sheet
  const salesData = dataset.sales || [];
  if (salesData.length > 0) {
    const salesRows = salesData.map((s, i) => ({
      'Sr. No.': i + 1,
      'Order ID': s.orderId,
      'Vendor ID': s.vendorId ? `VND-${s.vendorId.slice(-6).toUpperCase()}` : 'N/A',
      'Restaurant Name': s.restaurantName,
      'Customer Name': s.customerName,
      'Order Date': s.orderDate ? new Date(s.orderDate).toLocaleString('en-IN') : '',
      'Delivery City / Area': s.area || s.city || s.station || 'N/A',
      'Food Subtotal (₹)': `₹${s.foodSubtotal}`,
      'Discount (₹)': `₹${s.discount}`,
      'Delivery Charge (₹)': `₹${s.deliveryCharge}`,
      'Platform Fee (₹)': `₹${s.platformFee}`,
      'Tax (₹)': `₹${s.tax}`,
      'Grand Total (₹)': `₹${s.grandTotal}`,
      'Order Status': s.orderStatus,
      'Payment Status': s.paymentStatus,
      'Vendor Payable (₹)': `₹${s.vendorPayable}`,
      'Platform Commission (₹)': `₹${s.platformCommission}`
    }));
    const salesSheet = XLSX.utils.json_to_sheet(salesRows);
    salesSheet['!cols'] = [{ wch: 8 }, { wch: 22 }, { wch: 14 }, { wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, salesSheet, 'Vendor Sales');
  }

  // 4. Vendor Performance Sheet
  const perfData = dataset.performance || [];
  if (perfData.length > 0) {
    const perfRows = perfData.map((p, i) => ({
      'Rank': i + 1,
      'Vendor ID': p.vendorId ? `VND-${p.vendorId.slice(-6).toUpperCase()}` : 'N/A',
      'Restaurant Name': p.restaurantName,
      'Owner Name': p.ownerName || '',
      'City': p.city || '',
      'Registration Date': p.registrationDate ? new Date(p.registrationDate).toLocaleDateString('en-IN') : '',
      'Status': p.status,
      'Total Orders': p.orders,
      'Total Revenue (₹)': `₹${p.salesRupees}`,
      'Revenue Share (%)': `${p.revenueContributionPercent}%`
    }));
    const perfSheet = XLSX.utils.json_to_sheet(perfRows);
    perfSheet['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(workbook, perfSheet, 'Vendor Performance');
  }

  // Helper for Period Sheets
  const appendPeriodSheet = (records, sheetName) => {
    if (!records || records.length === 0) return;
    const rows = records.map((r, i) => ({
      'Sr. No.': i + 1,
      'Period': r.period,
      'Total Orders': r.totalOrders,
      'Completed Deliveries': r.completedOrders,
      'Cancelled Orders': r.cancelledOrders,
      'Gross Sales (₹)': `₹${r.grossSalesRupees}`,
      'Platform Commission (₹)': `₹${r.platformCommissionRupees}`,
      'Vendor Payables (₹)': `₹${r.vendorPayablesRupees}`,
      'Delivery Payables (₹)': `₹${r.deliveryPayablesRupees}`
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet['!cols'] = [{ wch: 8 }, { wch: 18 }, { wch: 14 }, { wch: 20 }, { wch: 16 }, { wch: 18 }, { wch: 22 }, { wch: 20 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
  };

  // 5. Daily Reports Sheet
  appendPeriodSheet(dataset.daily, 'Daily Reports');

  // 6. Weekly Reports Sheet
  appendPeriodSheet(dataset.weekly, 'Weekly Reports');

  // 7. Monthly Reports Sheet
  appendPeriodSheet(dataset.monthly, 'Monthly Reports');

  // 8. Yearly Reports Sheet
  appendPeriodSheet(dataset.yearly, 'Yearly Reports');

  // Save Workbook
  const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const filename = `Jain_Rail_Bhojan_Analytics_Report_${rangeLabel.replace(/\s+/g, '_')}_${timestamp}.xlsx`;
  downloadBlob(blob, filename);
}
