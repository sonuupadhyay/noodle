import { exportTableToCSV, exportTableToExcel } from '../../utils/excelExport';
import { exportReportToPDF } from '../../utils/pdfExport';

function buildDateTag() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

export function exportRailwayDataset({
  format = 'csv',
  reportKey = 'railway_report',
  title = 'Railway Intelligence Report',
  subtitle = 'Jain Rail Bhojan Super Admin ERP',
  dateRangeLabel = 'Live / Current',
  sheetName = 'RailwayReport',
  filters = {},
  kpis = [],
  columns = [],
  rows = []
}) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeCols = Array.isArray(columns) ? columns : [];
  const dateTag = buildDateTag();
  const baseName = `${reportKey}_${dateTag}`;

  if (format === 'csv') {
    exportTableToCSV(safeRows, `${baseName}.csv`, safeCols);
    return;
  }

  if (format === 'excel') {
    exportTableToExcel(safeRows, `${baseName}.xlsx`, sheetName.slice(0, 31), safeCols);
    return;
  }

  exportReportToPDF({
    reportTitle: title,
    reportSubtitle: subtitle,
    dateRangeLabel,
    filters,
    kpis,
    columns: safeCols,
    rows: safeRows,
    filename: `${baseName}.pdf`
  });
}

export function exportLiveTrainPerformance(liveData, format = 'pdf') {
  const stops = Array.isArray(liveData?.route) && liveData.route.length > 0
    ? liveData.route
    : (Array.isArray(liveData?.stops) ? liveData.stops : []);

  const rows = stops.map((s, idx) => ({
    seq: idx + 1,
    stationName: s.station_name || s.stationName || s.station || '-',
    stationCode: s.station_code || s.stationCode || s.code || '-',
    day: s.day ?? '-',
    distanceKm: s.distance_from_source ?? s.distanceKm ?? s.distance ?? '-',
    scheduledArrival: s.sta || s.scheduledArrival || s.arrival || '-',
    actualArrival: s.eta || s.actualArrival || '-',
    scheduledDeparture: s.std || s.scheduledDeparture || s.departure || '-',
    actualDeparture: s.etd || s.actualDeparture || '-',
    delayMins: s.delay ?? s.delayInMinutes ?? s.arrivalDelay ?? 0,
    platform: s.platform || s.platformNumber || '-',
    status: s.has_departed ? 'Departed' : s.has_arrived ? 'Arrived' : 'Upcoming / Scheduled'
  }));

  const columns = [
    { key: 'seq', label: '#' },
    { key: 'stationCode', label: 'Code' },
    { key: 'stationName', label: 'Station Name' },
    { key: 'scheduledArrival', label: 'Sch Arr' },
    { key: 'actualArrival', label: 'Act/Exp Arr' },
    { key: 'scheduledDeparture', label: 'Sch Dep' },
    { key: 'actualDeparture', label: 'Act/Exp Dep' },
    { key: 'delayMins', label: 'Delay (m)' },
    { key: 'platform', label: 'PF' },
    { key: 'distanceKm', label: 'Dist (km)' },
    { key: 'status', label: 'Status' }
  ];

  exportRailwayDataset({
    format,
    reportKey: `Train_Running_${liveData?.trainNumber || 'Unknown'}`,
    title: `Train Running Report • ${liveData?.trainNumber || ''} ${liveData?.trainName || ''}`.trim(),
    subtitle: `Source: ${liveData?.source || 'RailKit / Cache'}${liveData?.isStale ? ' (Cached Snapshot)' : ''}`,
    dateRangeLabel: liveData?.journeyDate || 'Today',
    sheetName: 'LiveTrainPerformance',
    kpis: [
      { label: 'Train', value: `${liveData?.trainNumber || '-'}` },
      { label: 'Current Station', value: String(liveData?.currentStation || liveData?.current_station_name || 'N/A') },
      { label: 'Delay (Mins)', value: `${liveData?.delayInMinutes ?? 0} m` },
      { label: 'Stops Listed', value: String(rows.length) }
    ],
    columns,
    rows
  });
}

export function exportStationTimetableReport(stationCode, timetableData, rows, format = 'csv') {
  const columns = [
    { key: 'trainNumber', label: 'Train No' },
    { key: 'trainName', label: 'Train Name' },
    { key: 'sourceStation', label: 'Origin' },
    { key: 'destinationStation', label: 'Destination' },
    { key: 'scheduledArrival', label: 'Sch Arr' },
    { key: 'scheduledDeparture', label: 'Sch Dep' },
    { key: 'haltMinutes', label: 'Halt (m)' },
    { key: 'platform', label: 'Platform' },
    { key: 'delayMinutes', label: 'Delay (m)' },
    { key: 'statusType', label: 'Feed Type' }
  ];

  const mapped = (rows || []).map((t) => ({
    trainNumber: t.trainNumber || t.train_number || '-',
    trainName: t.trainName || t.train_name || '-',
    sourceStation: t.sourceStation || t.from || '-',
    destinationStation: t.destinationStation || t.to || '-',
    scheduledArrival: t.scheduledArrival || t.arrival || '-',
    scheduledDeparture: t.scheduledDeparture || t.departure || '-',
    haltMinutes: t.haltMinutes ?? '-',
    platform: t.platform || t.platformNumber || '-',
    delayMinutes: t.delayMinutes ?? 0,
    statusType: t.isLive ? 'Live' : 'Scheduled'
  }));

  exportRailwayDataset({
    format,
    reportKey: `Station_Timetable_${stationCode || 'STN'}`,
    title: `Station Timetable • ${stationCode || ''}`,
    subtitle: timetableData?.notice || 'Station arrival & departure schedule',
    sheetName: 'StationTimetable',
    kpis: [
      { label: 'Station', value: stationCode || '-' },
      { label: 'Trains Shown', value: String(mapped.length) },
      { label: 'Mode', value: timetableData?.isStale ? 'Archive / Cached' : 'Live / Synchronized' }
    ],
    columns,
    rows: mapped
  });
}

export function exportCancelledBulletinReport(bulletinData, rows, impactedOrders, format = 'pdf') {
  const columns = [
    { key: 'trainNumber', label: 'Train No' },
    { key: 'trainName', label: 'Train Name' },
    { key: 'type', label: 'Status' },
    { key: 'source', label: 'From' },
    { key: 'destination', label: 'To' },
    { key: 'date', label: 'Journey Date' },
    { key: 'reason', label: 'Reason / Notice' },
    { key: 'affectedStations', label: 'Affected Stations' }
  ];

  const mapped = (rows || []).map((t) => ({
    trainNumber: t.trainNo || t.train_no || t.trainNumber || '-',
    trainName: t.trainName || t.train_name || '-',
    type: t.cancelType || t.status || t.type || 'CANCELLED',
    source: t.fromStation || t.source || '-',
    destination: t.toStation || t.destination || '-',
    date: t.effectiveDate || t.journeyDate || t.date || '-',
    reason: t.reason || '-',
    affectedStations: Array.isArray(t.affectedStations) ? t.affectedStations.join(', ') : (t.affectedStations || '-')
  }));

  const s = bulletinData?.summary || {};
  const cancelledCount = s.fullyCancelled ?? s.cancelled ?? 0;

  exportRailwayDataset({
    format,
    reportKey: 'Railway_Cancelled_Diverted_Bulletin',
    title: 'Cancelled, Diverted & Rescheduled Trains Report',
    subtitle: bulletinData?.notice || 'Railway disruption bulletin with Jain Rail Bhojan order impact count',
    sheetName: 'Disruptions',
    kpis: [
      { label: 'Cancelled', value: String(cancelledCount) },
      { label: 'Diverted', value: String(s.diverted ?? 0) },
      { label: 'Rescheduled', value: String(s.rescheduled ?? 0) },
      { label: 'Impacted Orders', value: String((impactedOrders || []).length) }
    ],
    columns,
    rows: mapped
  });
}

export function exportTrainHistoryReport(trainNo, range, historyData, delaySummary, format = 'excel') {
  const runs = Array.isArray(historyData?.records) && historyData.records.length > 0
    ? historyData.records
    : (Array.isArray(historyData?.snapshots) ? historyData.snapshots : (Array.isArray(historyData?.runs) ? historyData.runs : []));

  const columns = [
    { key: 'journeyDate', label: 'Journey Date' },
    { key: 'trainNumber', label: 'Train No' },
    { key: 'delayMinutes', label: 'Delay (m)' },
    { key: 'maxDelayMinutes', label: 'Max Delay (m)' },
    { key: 'status', label: 'Status' },
    { key: 'station', label: 'Station' },
    { key: 'source', label: 'Source' }
  ];

  const rows = runs.map((r) => ({
    journeyDate: r.journeyDate || (r.recordedAt || r.cachedAt ? new Date(r.recordedAt || r.cachedAt).toLocaleDateString('en-IN') : '-'),
    trainNumber: r.trainNumber || trainNo || '-',
    delayMinutes: r.delayMinutes ?? 0,
    maxDelayMinutes: r.maxDelayMinutes ?? r.delayMinutes ?? 0,
    status: r.status || r.operationalStatus || '-',
    station: r.currentStationName || r.currentStationCode || '-',
    source: r.source || 'ARCHIVE'
  }));

  exportRailwayDataset({
    format,
    reportKey: `Train_History_${trainNo}_${range}`,
    title: `Historical Performance & Delay Report • Train ${trainNo}`,
    subtitle: `Range: ${range} | Only persisted runs shown (no synthetic data)`,
    dateRangeLabel: range,
    sheetName: 'TrainHistory',
    kpis: [
      { label: 'Persisted Runs', value: String(delaySummary?.totalRuns ?? rows.length) },
      { label: 'Avg Delay', value: delaySummary?.averageDelayMinutes != null ? `${delaySummary.averageDelayMinutes}m` : 'N/A' },
      { label: 'On-Time Rate', value: delaySummary?.onTimePercentage || 'N/A' },
      { label: 'Max Delay', value: delaySummary?.maxDelayMinutes != null ? `${delaySummary.maxDelayMinutes}m` : 'N/A' }
    ],
    columns,
    rows
  });
}

export function exportMonitoringReport(monitoringData, rows, format = 'csv', failuresOnly = false) {
  const columns = [
    { key: 'requestId', label: 'Request ID' },
    { key: 'timestamp', label: 'Timestamp' },
    { key: 'provider', label: 'Provider' },
    { key: 'category', label: 'Category' },
    { key: 'endpoint', label: 'Endpoint' },
    { key: 'statusCode', label: 'HTTP Status' },
    { key: 'latencyMs', label: 'Latency (ms)' },
    { key: 'retryCount', label: 'Retries' },
    { key: 'cacheState', label: 'Cache' },
    { key: 'errorMessage', label: 'Error / Note' }
  ];

  const mapped = (rows || []).map((l) => ({
    requestId: l.correlationId || l.requestId || l._id || '-',
    timestamp: l.timestamp || l.createdAt ? new Date(l.timestamp || l.createdAt).toLocaleString('en-IN') : '-',
    provider: l.provider || 'RAILKIT',
    category: l.requestCategory || l.serviceName || 'GENERAL',
    endpoint: l.endpoint || l.serviceName || '-',
    statusCode: l.httpStatus ?? l.statusCode ?? '-',
    latencyMs: l.responseTimeMs ?? l.latencyMs ?? 0,
    retryCount: l.retryCount ?? 0,
    cacheState: (l.cacheHit || l.isCached) ? 'HIT' : 'MISS',
    errorMessage: l.errorMessage || (l.success === false ? (l.errorCode || 'Failed') : 'OK')
  }));

  exportRailwayDataset({
    format,
    reportKey: failuresOnly ? 'Railway_API_Failures' : 'Railway_API_Usage',
    title: failuresOnly ? 'Railway API Failure & Incident Audit' : 'Railway API Usage & Latency Report',
    subtitle: `Provider Status: ${monitoringData?.healthStatus || 'UNKNOWN'}`,
    dateRangeLabel: `Last ${monitoringData?.periodDays || 7} Days`,
    sheetName: failuresOnly ? 'APIFailures' : 'APIUsage',
    kpis: [
      { label: 'Total Calls', value: String(monitoringData?.summary?.totalCalls ?? 0) },
      { label: 'Success Rate', value: `${monitoringData?.summary?.successRate ?? 0}%` },
      { label: 'P95 Latency', value: `${monitoringData?.summary?.p95LatencyMs ?? 0}ms` },
      { label: 'HTTP 429', value: String(monitoringData?.summary?.http429Calls ?? 0) }
    ],
    columns,
    rows: mapped
  });
}

export function exportVendorMappingReport(mappings, format = 'excel') {
  const columns = [
    { key: 'stationCode', label: 'Station Code' },
    { key: 'stationName', label: 'Station Name' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'vendorCount', label: 'Mapped Kitchens' },
    { key: 'approvedCount', label: 'Approved Kitchens' },
    { key: 'vendorNames', label: 'Kitchen Names' },
    { key: 'coverageStatus', label: 'Coverage' }
  ];

  const mapped = (mappings || []).map((m) => {
    const vendors = Array.isArray(m.vendors) ? m.vendors : [];
    const approved = m.approvedVendorsCount ?? vendors.filter((v) => v.status === 'APPROVED').length;
    return {
      stationCode: m.stationCode || '-',
      stationName: m.stationName || '-',
      city: m.city || '-',
      state: m.state || '-',
      vendorCount: vendors.length,
      approvedCount: approved,
      vendorNames: vendors.map((v) => `${v.kitchenName || v.businessName} (${v.status || 'N/A'})`).join(' | ') || 'None',
      coverageStatus: approved > 0 ? 'ACTIVE COVERAGE' : 'NO ACTIVE KITCHEN'
    };
  });

  exportRailwayDataset({
    format,
    reportKey: 'Station_Vendor_Coverage_Matrix',
    title: 'Station-Wise Pure Jain Vendor Coverage Report',
    subtitle: 'Active kitchen coverage across monitored Indian Railway stations',
    sheetName: 'VendorCoverage',
    columns,
    rows: mapped
  });
}
