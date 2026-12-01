import { Train } from '../models/Train.js';
import { Station } from '../models/Station.js';
import { TrainRoute } from '../models/TrainRoute.js';
import { TrainInformationCache } from '../models/TrainInformationCache.js';
import { StationInformationCache } from '../models/StationInformationCache.js';
import { LiveTrainSnapshot } from '../models/LiveTrainSnapshot.js';
import { TrainOperationalEvent } from '../models/TrainOperationalEvent.js';
import { TrainHistoricalPerformance } from '../models/TrainHistoricalPerformance.js';
import { RailwayApiLog } from '../models/RailwayApiLog.js';
import { Vendor } from '../models/Vendor.js';
import { Order } from '../models/Order.js';
import { AuditLog } from '../models/AuditLog.js';
import { auditService } from './auditService.js';
import { railkitProvider, getISTDateString } from '../integrations/railway/railkit.provider.js';
import { railwayRequestManager } from '../integrations/railway/railwayRequestManager.js';
import { broadcastEvent, getIO } from '../utils/socket.js';

function maskPNR(pnr = '') {
  const s = String(pnr || '').trim();
  if (s.length <= 4) return '****';
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
}

/**
 * 1. Railway Intelligence Dashboard Overview + Live Operational Events Feed
 */
export async function getRailwayDashboardOverview() {
  await railwayRequestManager.ensureHydrated();
  const [
    monitoredTrainsCount,
    monitoredStationsCount,
    snapshots,
    cancelledEvents,
    divertedEvents,
    rescheduledEvents,
    recentEvents,
    monStats,
    activeOrders
  ] = await Promise.all([
    Train.countDocuments({ isActive: true }),
    Station.countDocuments({ isActive: true }),
    LiveTrainSnapshot.find().sort({ cachedAt: -1 }).limit(100).lean(),
    TrainOperationalEvent.countDocuments({ eventType: { $in: ['CANCELLED', 'PARTIALLY_CANCELLED'] } }),
    TrainOperationalEvent.countDocuments({ eventType: 'DIVERTED' }),
    TrainOperationalEvent.countDocuments({ eventType: 'RESCHEDULED' }),
    TrainOperationalEvent.find().sort({ eventTime: -1 }).limit(40).lean(),
    railkitProvider.getAdminMonitoringStats(1),
    Order.find({
      orderStatus: { $in: ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'PACKED', 'READY_FOR_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'] }
    })
      .select('orderNumber trainNumber trainName deliveryStationCode expectedArrival currentDelayMinutes orderStatus')
      .lean()
  ]);

  const uniqueTrainSnaps = new Map();
  for (const s of snapshots) {
    if (!uniqueTrainSnaps.has(s.trainNumber)) uniqueTrainSnaps.set(s.trainNumber, s);
  }
  const latestSnaps = Array.from(uniqueTrainSnaps.values());
  const delayedCount = latestSnaps.filter((s) => (s.delayMinutes || 0) > 5).length;

  return {
    overview: {
      totalMonitoredTrains: monitoredTrainsCount,
      monitoredStationsCount,
      currentlyRunningTrains: latestSnaps.length || activeOrders.length,
      delayedTrains: delayedCount || activeOrders.filter((o) => (o.currentDelayMinutes || 0) > 5).length,
      cancelledTrains: cancelledEvents,
      divertedTrains: divertedEvents,
      rescheduledTrains: rescheduledEvents,
      arrivingAtMonitoredStations: activeOrders.filter((o) => ['IN_TRANSIT', 'PICKED_UP', 'READY_FOR_PICKUP'].includes(o.orderStatus)).length,
      departingOrDelivered: activeOrders.length,
      apiAvailability: monStats.healthStatus,
      apiLatencyMs: monStats.summary.avgLatencyMs,
      lastSuccessfulSync: monStats.summary.lastSuccessfulSync,
      quota: monStats.quota
    },
    operationalFeed: recentEvents,
    activeMonitoredOrders: activeOrders
  };
}

/**
 * 2. Comprehensive Admin Audited PNR Enquiry
 */
export async function adminAuditedPnrEnquiry({ pnr, adminUser, ipAddress = '' }) {
  const cleanPNR = String(pnr || '').trim();
  if (!/^\d{10}$/.test(cleanPNR)) {
    throw Object.assign(new Error('Please enter a valid 10-digit numeric Indian Railways PNR.'), { statusCode: 400 });
  }

  await auditService.logAction({
    adminId: adminUser?._id,
    adminName: adminUser?.name || 'Super Admin',
    role: adminUser?.role || 'SUPER_ADMIN',
    action: 'ADMIN_PNR_ENQUIRY',
    entity: 'RailwayPNR',
    entityId: maskPNR(cleanPNR),
    ipAddress,
    notes: `Authorized PNR manifest lookup for ${maskPNR(cleanPNR)}`
  });

  const result = await railkitProvider.checkPNRStatus(cleanPNR, adminUser?._id || null);
  if (!result?.success) {
    return {
      success: false,
      code: result?.code || (result?.isQuotaExhausted ? 'QUOTA_EXHAUSTED' : 'PNR_NOT_FOUND'),
      isQuotaExhausted: Boolean(result?.isQuotaExhausted),
      error: result?.error || 'PNR details unavailable from railway provider.',
      quota: result?.quota || railwayRequestManager.quotaState
    };
  }

  const d = result.data || {};
  // Optionally enrich with cached train running status if trainNumber present (zero external quota spend)
  let runningSnapshot = null;
  if (d.trainNumber) {
    runningSnapshot = await LiveTrainSnapshot.findOne({ trainNumber: String(d.trainNumber) }).sort({ cachedAt: -1 }).lean();
  }

  return {
    success: true,
    data: {
      pnrNumber: cleanPNR,
      trainNumber: d.trainNumber || d.trainNo || '',
      trainName: d.trainName || '',
      journeyDate: d.journeyDate || d.dateOfJourney || d.doj || '',
      bookingDate: d.bookingDate || '',
      fromStation: d.from || d.sourceStation || d.boardingStation || '',
      toStation: d.to || d.destinationStation || '',
      boardingStation: d.boardingStation || d.from || '',
      reservationUpto: d.reservationUpto || d.to || '',
      travelClass: d.class || d.journeyClass || '',
      quota: d.quota || 'GN',
      chartPrepared: Boolean(d.chartPrepared),
      bookingStatusSummary: d.bookingStatus || d.passengers?.[0]?.bookingStatus || '',
      currentStatusSummary: d.currentStatus || d.passengers?.[0]?.currentStatus || '',
      passengers: Array.isArray(d.passengers) ? d.passengers : [],
      cancellationStatus: d.cancellationStatus || null,
      runningSnapshot,
      lastCheckedAt: result.lastUpdated || new Date().toISOString(),
      source: result.source || 'RAILKIT',
      isCached: Boolean(result.isCached)
    }
  };
}

/**
 * 3. Comprehensive Train Search (Number, Name, Source-Destination, Date) + Route Profile
 */
export async function searchTrainsComprehensive({ q = '', from = '', to = '', date = '' }) {
  const cleanQ = String(q || '').trim();
  const cleanFrom = String(from || '').trim().toUpperCase();
  const cleanTo = String(to || '').trim().toUpperCase();

  // Mode A: Source -> Destination search across local TrainRoute / TrainInformationCache first, then RailKit if allowed
  if (cleanFrom && cleanTo) {
    const [fromStops, toStops, allCached] = await Promise.all([
      TrainRoute.find({ stationCode: cleanFrom }).lean(),
      TrainRoute.find({ stationCode: cleanTo }).lean(),
      TrainInformationCache.find({}).lean()
    ]);

    const toSeqMap = new Map(toStops.map((s) => [s.trainNumber, s]));
    const matchedTrainNos = new Set();
    for (const fs of fromStops) {
      const ts = toSeqMap.get(fs.trainNumber);
      if (ts && ts.sequence > fs.sequence) {
        matchedTrainNos.add(fs.trainNumber);
      }
    }

    const masterMap = new Map((await Train.find({ trainNumber: { $in: Array.from(matchedTrainNos) } }).lean()).map((t) => [t.trainNumber, t]));
    const cacheMap = new Map(allCached.map((c) => [c.trainNumber, c]));

    const localResults = Array.from(matchedTrainNos).map((tNo) => {
      const m = masterMap.get(tNo);
      const c = cacheMap.get(tNo);
      const fromStop = fromStops.find((s) => s.trainNumber === tNo);
      const toStop = toSeqMap.get(tNo);
      return {
        trainNumber: tNo,
        trainName: m?.trainName || c?.trainName || `Train ${tNo}`,
        trainType: m?.trainType || c?.trainType || 'Express',
        sourceStation: m?.sourceStation || c?.sourceStation || cleanFrom,
        destinationStation: m?.destinationStation || c?.destinationStation || cleanTo,
        departureTime: fromStop?.scheduledDeparture || '--',
        arrivalTime: toStop?.scheduledArrival || '--',
        distanceKm: toStop && fromStop ? Math.max(0, (toStop.distanceKm || 0) - (fromStop.distanceKm || 0)) : null,
        operatingDays: m?.operatingDays || c?.operatingDays || ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
        stopsCount: c?.schedule?.length || 0,
        status: 'ACTIVE',
        source: 'LOCAL_ARCHIVE'
      };
    });

    if (localResults.length > 0) {
      return {
        success: true,
        trains: localResults,
        from: cleanFrom,
        to: cleanTo,
        date: date || getISTDateString(),
        source: 'LOCAL_ARCHIVE'
      };
    }

    const upstream = await railkitProvider.searchTrainBetweenStations(cleanFrom, cleanTo, date);
    return {
      success: Boolean(upstream?.success),
      trains: Array.isArray(upstream?.data) ? upstream.data : [],
      from: cleanFrom,
      to: cleanTo,
      date: date || getISTDateString(),
      isQuotaExhausted: Boolean(upstream?.isQuotaExhausted),
      error: upstream?.error || null
    };
  }

  // Mode B: Query by Number or Name across Train + TrainInformationCache
  const queryFilter = cleanQ
    ? {
        $or: [
          { trainNumber: { $regex: cleanQ, $options: 'i' } },
          { trainName: { $regex: cleanQ, $options: 'i' } },
          { sourceStation: { $regex: cleanQ, $options: 'i' } },
          { destinationStation: { $regex: cleanQ, $options: 'i' } }
        ]
      }
    : {};

  const [masters, caches, routeCounts] = await Promise.all([
    Train.find(queryFilter).sort({ trainNumber: 1 }).limit(50).lean(),
    TrainInformationCache.find(queryFilter).sort({ trainNumber: 1 }).limit(50).lean(),
    TrainRoute.aggregate([{ $group: { _id: '$trainNumber', stops: { $sum: 1 }, maxDist: { $max: '$distanceKm' } } }])
  ]);

  const routeMeta = new Map(routeCounts.map((r) => [r._id, r]));
  const merged = new Map();

  for (const t of masters) {
    const rm = routeMeta.get(t.trainNumber);
    merged.set(t.trainNumber, {
      trainNumber: t.trainNumber,
      trainName: t.trainName,
      trainType: t.trainType || 'Express',
      sourceStation: t.sourceStation,
      destinationStation: t.destinationStation,
      operatingDays: t.operatingDays || [],
      stopsCount: rm?.stops || 0,
      distanceKm: rm?.maxDist || null,
      status: t.isActive ? 'ACTIVE' : 'INACTIVE',
      source: 'TRAIN_MASTER'
    });
  }

  for (const c of caches) {
    const existing = merged.get(c.trainNumber) || {};
    const sched = (c.schedule?.length ? c.schedule : c.rawData?.route) || [];
    const first = sched[0];
    const last = sched[sched.length - 1];
    merged.set(c.trainNumber, {
      ...existing,
      trainNumber: c.trainNumber,
      trainName: existing.trainName || c.trainName,
      trainType: existing.trainType || c.trainType || 'Express',
      sourceStation: existing.sourceStation || c.sourceStation || first?.station_code || first?.stnCode || '',
      destinationStation: existing.destinationStation || c.destinationStation || last?.station_code || last?.stnCode || '',
      departureTime: first?.departure_time || first?.departure || '--',
      arrivalTime: last?.arrival_time || last?.arrival || '--',
      operatingDays: existing.operatingDays?.length ? existing.operatingDays : (c.operatingDays || []),
      stopsCount: sched.length || existing.stopsCount || 0,
      classes: c.rawData?.trainInfo?.classes || [],
      status: existing.status || 'ACTIVE',
      source: existing.source || 'CACHE'
    });
  }

  const list = Array.from(merged.values());
  if (list.length === 0 && cleanQ.length >= 3 && !railkitProvider.isQuotaThrottled()) {
    const liveSearch = await railkitProvider.searchTrains(cleanQ);
    return {
      success: Boolean(liveSearch?.success),
      trains: liveSearch?.data?.trains || [],
      isQuotaExhausted: Boolean(liveSearch?.isQuotaExhausted),
      error: liveSearch?.error || null
    };
  }

  return {
    success: true,
    trains: list,
    count: list.length
  };
}

/**
 * 4. Comprehensive Station Profile (Details, Coordinates Map, Arriving/Departing Trains, Jain Vendors)
 */
export async function getStationComprehensiveProfile(stationCodeOrQuery) {
  const raw = String(stationCodeOrQuery || '').trim();
  const upper = raw.toUpperCase();

  let targetCode = upper;
  let masterStn = await Station.findOne({
    $or: [
      { stationCode: upper },
      { stationName: new RegExp(`^${raw}$`, 'i') },
      { city: new RegExp(`^${raw}$`, 'i') }
    ]
  }).lean();

  if (masterStn) targetCode = masterStn.stationCode;

  const [detailsRes, amenitiesRes, timetableRes, vendors] = await Promise.all([
    railkitProvider.stationByCode(targetCode).catch(() => null),
    railkitProvider.stationAmenities(targetCode).catch(() => null),
    railkitProvider.trainTimetableAtStation(targetCode).catch(() => null),
    Vendor.find({
      $or: [
        { deliveryStations: targetCode },
        ...(masterStn?.city ? [{ deliveryStations: masterStn.city.toUpperCase() }] : [])
      ]
    })
      .select('kitchenName ownerName status fssaiNumber jainDeclaration operatingHours deliveryStations rating')
      .lean()
  ]);

  const d = detailsRes?.data || {};
  const ttTrains = timetableRes?.data?.trains || [];
  const arriving = ttTrains.filter((t) => (t.arrival_time || t.schArrival) && (t.arrival_time || t.schArrival) !== '--');
  const departing = ttTrains.filter((t) => (t.departure_time || t.schDeparture) && (t.departure_time || t.schDeparture) !== '--');

  return {
    success: Boolean(masterStn || detailsRes?.success),
    stationCode: targetCode,
    stationName: d.name || masterStn?.stationName || targetCode,
    city: d.district || masterStn?.city || '',
    state: d.state || masterStn?.state || '',
    railwayZone: d.railwayName || d.zone || 'Indian Railways',
    division: d.divisionName || d.division || '',
    category: d.category || 'NSG',
    platforms: amenitiesRes?.data?.platforms || masterStn?.platforms || 5,
    facilities: amenitiesRes?.data || null,
    coordinates: {
      lat: d.lat || masterStn?.location?.coordinates?.[1] || null,
      lon: d.lon || masterStn?.location?.coordinates?.[0] || null
    },
    arrivingTrains: arriving.slice(0, 50),
    departingTrains: departing.slice(0, 50),
    connectedRoutesCount: ttTrains.length,
    vendors,
    isQuotaExhausted: Boolean(detailsRes?.isQuotaExhausted || timetableRes?.isQuotaExhausted),
    source: detailsRes?.source || 'STATION_MASTER',
    notice: detailsRes?.notice || timetableRes?.notice || null
  };
}

/**
 * 5. Cancelled / Diverted Bulletin + Operational Impact on Jain Rail Bhojan Orders
 */
export async function getCancelledBulletinWithImpact({ date = '', statusFilter = 'ALL', trainFilter = '', stationFilter = '' }) {
  const bulletin = await railkitProvider.cancelList(date || undefined);
  let trains = Array.isArray(bulletin?.trains)
    ? bulletin.trains
    : (Array.isArray(bulletin?.data) ? bulletin.data : []);

  const tFilterLower = String(trainFilter || '').trim().toLowerCase();
  const sFilterUpper = String(stationFilter || '').trim().toUpperCase();

  trains = trains.filter((t) => {
    const tNo = String(t.trainNo || t.train_no || '').toLowerCase();
    const tName = String(t.trainName || t.train_name || '').toLowerCase();
    const stType = String(t.cancelType || t.status || 'CANCELLED').toUpperCase();
    const stations = (t.affectedStations || []).map((x) => String(x).toUpperCase());
    if (statusFilter && statusFilter !== 'ALL' && !stType.includes(statusFilter.toUpperCase())) return false;
    if (tFilterLower && !tNo.includes(tFilterLower) && !tName.includes(tFilterLower)) return false;
    if (sFilterUpper && !stations.includes(sFilterUpper)) return false;
    return true;
  });

  const affectedTrainNumbers = trains.map((t) => String(t.trainNo || t.train_no)).filter(Boolean);
  const impactedOrders = affectedTrainNumbers.length > 0
    ? await Order.find({
        trainNumber: { $in: affectedTrainNumbers },
        orderStatus: { $nin: ['DELIVERED', 'CANCELLED', 'REFUNDED'] }
      })
        .populate('vendor', 'kitchenName')
        .select('orderNumber trainNumber trainName deliveryStationCode coach seat passengerName orderStatus paymentStatus pricing journeyDate')
        .lean()
    : [];

  return {
    ...bulletin,
    trains,
    impactedOrders
  };
}

/**
 * 6. Station-Wise Vendor Mapping (List + Authorized Add/Remove with AuditLog)
 */
export async function getStationVendorNetworkAdmin({ search = '', city = '', state = '', statusFilter = 'ALL' }) {
  const [stations, vendors] = await Promise.all([
    Station.find().sort({ stationCode: 1 }).lean(),
    Vendor.find().select('kitchenName ownerName phone email status fssaiNumber deliveryStations rating operatingHours').lean()
  ]);

  const qLower = String(search || '').trim().toLowerCase();
  const cityLower = String(city || '').trim().toLowerCase();
  const stateLower = String(state || '').trim().toLowerCase();

  const mappings = stations
    .filter((stn) => {
      if (cityLower && !(stn.city || '').toLowerCase().includes(cityLower)) return false;
      if (stateLower && !(stn.state || '').toLowerCase().includes(stateLower)) return false;
      return true;
    })
    .map((stn) => {
      const codeUpper = String(stn.stationCode || stn.code || '').toUpperCase();
      const matchedVendors = vendors.filter((v) => {
        if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
        const stationsArr = (v.deliveryStations || []).map((ds) =>
          (typeof ds === 'string' ? ds : ds?.stationCode || '').toUpperCase()
        );
        return stationsArr.includes(codeUpper);
      });

      return {
        _id: stn._id,
        stationCode: codeUpper,
        stationName: stn.stationName,
        city: stn.city,
        state: stn.state,
        platforms: stn.platforms || 5,
        isActive: stn.isActive,
        vendors: matchedVendors,
        approvedVendorsCount: matchedVendors.filter((v) => v.status === 'APPROVED').length,
        pendingVendorsCount: matchedVendors.filter((v) => v.status !== 'APPROVED').length
      };
    })
    .filter((row) => {
      if (!qLower) return true;
      return (
        row.stationCode.toLowerCase().includes(qLower) ||
        row.stationName.toLowerCase().includes(qLower) ||
        (row.city || '').toLowerCase().includes(qLower) ||
        row.vendors.some((v) => (v.kitchenName || '').toLowerCase().includes(qLower))
      );
    });

  return {
    mappings,
    allVendors: vendors,
    filterOptions: {
      cities: Array.from(new Set(stations.map((s) => s.city).filter(Boolean))).sort(),
      states: Array.from(new Set(stations.map((s) => s.state).filter(Boolean))).sort()
    }
  };
}

export async function updateStationVendorMappingAdmin({ vendorId, stationCode, action = 'ADD', adminUser, ipAddress = '' }) {
  const code = String(stationCode || '').trim().toUpperCase();
  if (!vendorId || !code) {
    throw Object.assign(new Error('vendorId and stationCode are required.'), { statusCode: 400 });
  }

  const [vendor, station] = await Promise.all([
    Vendor.findById(vendorId),
    Station.findOne({ stationCode: code })
  ]);
  if (!vendor) throw Object.assign(new Error('Vendor not found.'), { statusCode: 404 });
  if (!station) throw Object.assign(new Error(`Station ${code} not found in Station Master.`), { statusCode: 404 });

  if (action === 'ADD' && vendor.status !== 'APPROVED') {
    throw Object.assign(new Error(`Vendor "${vendor.kitchenName}" is currently ${vendor.status}. Only APPROVED vendors can be mapped to station hubs.`), { statusCode: 400 });
  }

  const currentStations = (vendor.deliveryStations || []).map((s) => String(s).toUpperCase());
  if (action === 'ADD') {
    if (currentStations.includes(code)) {
      throw Object.assign(new Error(`Duplicate mapping: ${vendor.kitchenName} is already mapped to ${code}.`), { statusCode: 409 });
    }
    vendor.deliveryStations = [...currentStations, code];
  } else if (action === 'REMOVE') {
    vendor.deliveryStations = currentStations.filter((s) => s !== code);
  } else {
    throw Object.assign(new Error('Invalid action. Use ADD or REMOVE.'), { statusCode: 400 });
  }

  await vendor.save();

  await auditService.logAction({
    adminId: adminUser?._id,
    adminName: adminUser?.name || 'Super Admin',
    role: adminUser?.role || 'SUPER_ADMIN',
    action: action === 'ADD' ? 'MAP_VENDOR_TO_STATION' : 'UNMAP_VENDOR_FROM_STATION',
    entity: 'Vendor',
    entityId: vendor._id,
    previousValue: { deliveryStations: currentStations },
    newValue: { deliveryStations: vendor.deliveryStations, stationCode: code },
    ipAddress,
    notes: `${action} station ${code} mapping for ${vendor.kitchenName}`
  });

  broadcastEvent('railway:station:updates', { stationCode: code, vendorId: vendor._id, action, timestamp: new Date().toISOString() });
  return { vendor, stationCode: code, action };
}
