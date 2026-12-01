import { railwayService } from '../integrations/railway/railway.provider.js';
import { railwayRequestManager } from '../integrations/railway/railwayRequestManager.js';
import { journeyDiscoveryService } from '../services/journeyDiscoveryService.js';
import {
  getRailwayDashboardOverview,
  adminAuditedPnrEnquiry,
  searchTrainsComprehensive,
  getStationComprehensiveProfile,
  getCancelledBulletinWithImpact,
  getStationVendorNetworkAdmin,
  updateStationVendorMappingAdmin
} from '../services/railwayIntelligenceService.js';
import { Train } from '../models/Train.js';
import { Station } from '../models/Station.js';
import { TrainInformationCache } from '../models/TrainInformationCache.js';
import { StationInformationCache } from '../models/StationInformationCache.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

/**
 * Centralized Railway Error Handler
 * Accurately distinguishes 400, 401, 403, 404, 429, 502, 504 status codes
 */
export function getErrorStatusAndCode(result, defaultStatus = 404, defaultCode = 'NOT_FOUND') {
  const errMsg = result?.error || result?.message || '';
  if (
    result?.isQuotaExhausted ||
    result?.code === 'QUOTA_EXHAUSTED' ||
    errMsg.includes('limit exceeded') ||
    errMsg.includes('billing cycle') ||
    errMsg.includes('Quota')
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      message: errMsg || 'RailKit API quota exceeded for current billing cycle (50/50 requests).'
    };
  }
  if (errMsg.includes('Invalid API key') || errMsg.includes('Unauthorized') || errMsg.includes('auth')) {
    return { status: 401, code: 'AUTH_FAILED', message: 'Railway API authentication failed.' };
  }
  if (errMsg.includes('rate limit')) {
    return { status: 429, code: 'RATE_LIMITED', message: errMsg || 'Too many requests, please slow down.' };
  }
  if (errMsg.includes('Invalid') && (errMsg.includes('format') || errMsg.includes('parameter') || errMsg.includes('number'))) {
    return { status: 400, code: 'INVALID_INPUT', message: errMsg };
  }
  if (errMsg.includes('timeout') || errMsg.includes('ETIMEDOUT') || errMsg.includes('ECONNREFUSED')) {
    return { status: 504, code: 'NETWORK_TIMEOUT', message: 'Railway upstream network timeout.' };
  }
  if (errMsg.includes('Internal') || errMsg.includes('server')) {
    return { status: 502, code: 'PROVIDER_ERROR', message: errMsg || 'Indian Railways server error.' };
  }
  return { status: defaultStatus, code: defaultCode, message: errMsg || 'Railway information not found.' };
}

export function sendRailwayError(res, result, defaultStatus = 404, defaultCode = 'NOT_FOUND') {
  const { status, code, message } = getErrorStatusAndCode(result, defaultStatus, defaultCode);
  return res.status(status).json({
    success: false,
    message,
    error: message,
    code,
    quota: result?.quota || (code === 'QUOTA_EXHAUSTED' ? { limit: 50, usage: 50, error: message } : null),
    isQuotaExhausted: code === 'QUOTA_EXHAUSTED',
    isCached: Boolean(result?.isCached),
    availableTrains: result?.availableTrains || [],
    data: null,
    timestamp: new Date().toISOString()
  });
}

/**
 * 0. Health check endpoint (verifies connectivity without exposing secrets)
 */
export async function getRailwayHealth(req, res, next) {
  try {
    const health = await railwayService.checkHealth();
    return sendSuccess(res, health, 'Railway provider health check complete.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 1. Verify / Check PNR Status
 */
export async function verifyPNR(req, res, next) {
  try {
    const { pnr } = req.body;
    const cleanPNR = String(pnr || '').trim();

    if (!cleanPNR || cleanPNR.length !== 10 || !/^\d{10}$/.test(cleanPNR)) {
      return sendError(res, 'Please provide a valid 10-digit Indian Railways PNR number.', 400);
    }

    const userId = req.user?.id || req.user?._id || null;
    const result = await railwayService.checkPNRStatus(cleanPNR, userId);

    if (!result.success) {
      return sendRailwayError(res, result, 404, 'PNR_NOT_FOUND');
    }

    return sendSuccess(res, result.data, 'Live PNR details retrieved successfully from Indian Railways.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 2. Search Trains by Number or Name
 * Strategy: Local MongoDB First (Zero live API calls for existing trains) -> Fallback to live RailKit
 */
export async function searchTrains(req, res, next) {
  try {
    const { q = '' } = req.query;
    const trimmed = String(q || '').trim();

    if (!trimmed) {
      const dbTrains = await Train.find({}).limit(20).lean();
      return sendSuccess(res, { count: dbTrains.length, trains: dbTrains });
    }

    // 1. FIRST check local MongoDB: Train model AND TrainInformationCache
    const [masterMatches, cacheMatches] = await Promise.all([
      Train.find({
        $or: [
          { trainNumber: { $regex: '^' + trimmed, $options: 'i' } },
          { trainName: { $regex: trimmed, $options: 'i' } }
        ]
      }).limit(15).lean(),
      TrainInformationCache.find({
        $or: [
          { trainNumber: { $regex: '^' + trimmed, $options: 'i' } },
          { trainName: { $regex: trimmed, $options: 'i' } }
        ]
      }).limit(15).lean()
    ]);

    const trainMap = new Map();
    for (const t of masterMatches) {
      trainMap.set(t.trainNumber, {
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        sourceStation: t.sourceStationCode || '',
        destinationStation: t.destinationStationCode || ''
      });
    }
    for (const t of cacheMatches) {
      if (!trainMap.has(t.trainNumber)) {
        trainMap.set(t.trainNumber, {
          trainNumber: t.trainNumber,
          trainName: t.trainName,
          sourceStation: t.sourceStation || '',
          destinationStation: t.destinationStation || ''
        });
      }
    }

    const localTrains = Array.from(trainMap.values());
    if (localTrains.length > 0) {
      return sendSuccess(res, {
        query: trimmed,
        count: localTrains.length,
        trains: localTrains,
        isCached: true
      });
    }

    // 2. Only if NO local matches and length >= 3, query live RailKit (if not throttled)
    if (trimmed.length < 3) {
      return sendSuccess(res, { query: trimmed, count: 0, trains: [] });
    }

    if (railwayService.provider?.isQuotaThrottled && railwayService.provider.isQuotaThrottled()) {
      return sendSuccess(res, {
        query: trimmed,
        count: 0,
        trains: [],
        isQuotaExhausted: true,
        notice: 'Live train search throttled due to monthly API quota limit. Please select from verified trains.'
      });
    }

    const userId = req.user?.id || req.user?._id || null;
    const result = await railwayService.searchTrain(trimmed, userId);
    if (!result.success && (result.code === 'QUOTA_EXHAUSTED' || result.isQuotaExhausted)) {
      return sendSuccess(res, {
        query: trimmed,
        count: 0,
        trains: [],
        isQuotaExhausted: true,
        notice: 'Live train search throttled due to monthly API quota limit.'
      });
    }
    return sendSuccess(res, result.data || { count: 0, trains: [] });
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendSuccess(res, {
        query: req.query?.q || '',
        count: 0,
        trains: [],
        isQuotaExhausted: true,
        notice: 'Live train search throttled due to monthly API quota limit.'
      });
    }
    next(err);
  }
}

/**
 * 3. Search Trains Between Two Stations
 */
export async function searchTrainsBetween(req, res, next) {
  try {
    const { from, to, date } = req.query;
    if (!from || !to) {
      return sendError(res, 'Both from and to station codes are required.', 400);
    }

    const userId = req.user?.id || req.user?._id || null;
    const result = await railwayService.searchTrainBetweenStations(from, to, date, userId);
    return sendSuccess(res, result.data, `Live trains between ${from} and ${to} retrieved.`);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 4. Get Train Information & Route Schedule
 */
export async function getTrainSchedule(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const cleanNo = String(trainNumber || '').trim();

    if (!cleanNo) {
      return sendError(res, 'Train number is required.', 400);
    }

    const result = await railwayService.getTrainInfo(cleanNo);

    if (!result.success) {
      const availableTrains = await Train.find({ isActive: true })
        .select('trainNumber trainName sourceStation destinationStation')
        .limit(6)
        .lean()
        .catch(() => []);
      return sendRailwayError(res, { ...result, availableTrains }, 404, 'TRAIN_NOT_FOUND');
    }

    const resMsg = result.isCached 
      ? (result.notice || 'Train details retrieved (cached).') 
      : 'Live train schedule retrieved from Indian Railways.';
    return sendSuccess(res, {
      ...result.data,
      isCached: result.isCached,
      isQuotaExhausted: result.isQuotaExhausted,
      cachedAt: result.cachedAt,
      notice: result.notice
    }, resMsg);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      const availableTrains = await Train.find({ isActive: true })
        .select('trainNumber trainName sourceStation destinationStation')
        .limit(6)
        .lean()
        .catch(() => []);
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED', availableTrains });
    }
    next(err);
  }
}

/**
 * 5. Get Live Train Running Status (V1 and V2)
 */
export async function getLiveTrainStatus(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const { date, version = 'V1' } = req.query;
    const cleanNo = String(trainNumber || '').trim();

    if (!cleanNo) {
      return sendError(res, 'Train number is required.', 400);
    }

    let result;
    if (String(version).toUpperCase() === 'V2') {
      result = await railwayService.trackTrainV2(cleanNo, date);
    } else {
      result = await railwayService.trackTrain(cleanNo, date);
    }

    if (!result.success) {
      return sendRailwayError(res, result, 404, 'LIVE_STATUS_UNAVAILABLE');
    }

    return sendSuccess(res, {
      ...(result.data || {}),
      isCached: Boolean(result.isCached),
      isStale: Boolean(result.isStale),
      isQuotaExhausted: Boolean(result.isQuotaExhausted),
      source: result.source,
      cachedAt: result.cachedAt || null,
      notice: result.notice || null
    }, result.notice || `Live running status (${version.toUpperCase()}) retrieved.`);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 6. Get Live Train Tracking V2 Explicitly
 */
export async function getLiveTrainTrackingV2(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const { date } = req.query;
    const result = await railwayService.trackTrainV2(trainNumber, date);
    if (!result.success) {
      return sendError(res, result.error || 'Live tracking V2 unavailable.', 404, result);
    }
    return sendSuccess(res, result.data, 'Live running status (V2) retrieved.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 7. Get Train History (supports range & custom date bounds)
 */
export async function getTrainHistory(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const { date, range = '90d', customStart, customEnd } = req.query;
    const result = await railwayService.getTrainHistory(trainNumber, date, { range, customStart, customEnd });
    if (!result.success) {
      return sendError(res, result.error || 'Train history not available for this journey date.', 404);
    }
    return sendSuccess(res, {
      ...(result.data || {}),
      isCached: Boolean(result.isCached),
      isQuotaExhausted: Boolean(result.isQuotaExhausted),
      source: result.source,
      notice: result.notice || null
    }, result.notice || 'Historical train journey performance retrieved.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 8. Get Train Delays (supports range & custom date bounds)
 */
export async function getTrainDelays(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const { range = '90d', customStart, customEnd } = req.query;
    const result = await railwayService.getTrainDelays(trainNumber, { range, customStart, customEnd });
    if (!result.success) {
      return sendError(res, result.error || 'Train delay statistics not available.', 404);
    }
    return sendSuccess(res, {
      ...(result.data || {}),
      isCached: Boolean(result.isCached),
      isQuotaExhausted: Boolean(result.isQuotaExhausted),
      source: result.source,
      notice: result.notice || null
    }, result.notice || 'Train delay statistics retrieved.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 9. Get Live Train Map
 */
export async function getLiveTrainMap(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const { date } = req.query;
    const result = await railwayService.getLiveTrainMap(trainNumber, date);
    return sendSuccess(res, result);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 10. Search Stations
 * Strategy: Local MongoDB First (Zero live API calls for existing stations) -> Fallback to live RailKit
 */
export async function searchStations(req, res, next) {
  try {
    const { q = '' } = req.query;
    const trimmed = String(q || '').trim();

    if (!trimmed) {
      const dbStations = await Station.find({ isActive: true }).limit(20).lean();
      return sendSuccess(res, { count: dbStations.length, stations: dbStations });
    }

    // 1. FIRST check local MongoDB: Station model AND StationInformationCache
    const [dbStations, cachedStations] = await Promise.all([
      Station.find({
        $or: [
          { stationCode: { $regex: '^' + trimmed, $options: 'i' } },
          { stationName: { $regex: trimmed, $options: 'i' } },
          { city: { $regex: trimmed, $options: 'i' } }
        ]
      }).limit(20).lean(),
      StationInformationCache.find({
        $or: [
          { stationCode: { $regex: '^' + trimmed, $options: 'i' } },
          { stationName: { $regex: trimmed, $options: 'i' } }
        ]
      }).limit(20).lean()
    ]);

    const sMap = new Map();
    for (const s of dbStations) {
      sMap.set(s.stationCode, {
        code: s.stationCode,
        stationCode: s.stationCode,
        name: s.stationName,
        stationName: s.stationName,
        city: s.city,
        state: s.state
      });
    }
    for (const s of cachedStations) {
      if (!sMap.has(s.stationCode)) {
        sMap.set(s.stationCode, {
          code: s.stationCode,
          stationCode: s.stationCode,
          name: s.stationName,
          stationName: s.stationName,
          city: s.city,
          state: s.state
        });
      }
    }

    const localList = Array.from(sMap.values());
    if (localList.length > 0) {
      return sendSuccess(res, {
        query: trimmed,
        count: localList.length,
        stations: localList,
        isCached: true
      });
    }

    // 2. Only if no local match and query >= 2 chars, query RailKit (cached & deduplicated)
    if (trimmed.length < 2) {
      return sendSuccess(res, { query: trimmed, count: 0, stations: [] });
    }

    const userId = req.user?.id || req.user?._id || null;
    const result = await railwayService.searchStation(trimmed, userId);
    return sendSuccess(res, result.data || { count: 0, stations: [] });
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 11. Get Station by Code & Amenities
 */
export async function getStationDetails(req, res, next) {
  try {
    const { code } = req.params;
    const result = await railwayService.getStationByCode(code);
    if (!result.success) {
      return sendError(res, result.error || 'Station not found.', 404);
    }
    return sendSuccess(res, result.data, 'Station details retrieved.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 12. Get Station Amenities
 */
export async function getStationAmenities(req, res, next) {
  try {
    const { code } = req.params;
    const result = await railwayService.getStationAmenities(code);
    return sendSuccess(res, result.data || result);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 13. Get Live Trains Arriving/Departing at Station
 */
export async function getLiveAtStation(req, res, next) {
  try {
    const { code } = req.params;
    const { hours = 2 } = req.query;
    const result = await railwayService.getLiveAtStation(code, hours);
    if (!result.success) {
      return sendError(res, result.error || 'Live station board unavailable.', 404);
    }
    return sendSuccess(res, result.data, `Live station arrivals for ${code} in next ${hours} hours.`);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 14. Get Station Daily Timetable
 */
export async function getStationTimetable(req, res, next) {
  try {
    const { code } = req.params;
    const result = await railwayService.getStationTimetable(code);
    if (!result.success) {
      return sendError(res, result.error || 'Station timetable unavailable.', 404);
    }
    return sendSuccess(res, {
      ...(result.data || {}),
      isCached: Boolean(result.isCached),
      isStale: Boolean(result.isStale),
      isQuotaExhausted: Boolean(result.isQuotaExhausted),
      source: result.source,
      cachedAt: result.cachedAt || null,
      notice: result.notice || null
    }, result.notice || `Full station timetable for ${code}.`);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 15. Get Station Routes Between Two Stations
 */
export async function getStationRoutes(req, res, next) {
  try {
    const { from, to } = req.params;
    const result = await railwayService.getStationRoutes(from, to);
    return sendSuccess(res, result.data || result);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 16. Get Cancelled / Diverted / Rescheduled Trains
 */
export async function getCancelledTrains(req, res, next) {
  try {
    const { date } = req.query;
    const result = await railwayService.getCancelledTrains(date);
    return sendSuccess(res, result, 'Cancelled, diverted and rescheduled trains list.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 17. Seat Availability
 */
export async function getSeatAvailability(req, res, next) {
  try {
    const { trainNumber, from, to, date, travelClass = '3A', quota = 'GN' } = req.query;
    if (!trainNumber || !from || !to) {
      return sendError(res, 'trainNumber, from, and to are required parameters.', 400);
    }
    const result = await railwayService.getAvailability(trainNumber, from, to, date, travelClass, quota);
    return sendSuccess(res, result.data || result, 'Seat availability details.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 18. Fare Lookup
 */
export async function getFareLookup(req, res, next) {
  try {
    const { trainNumber, from, to, date, travelClass = '3A', quota = 'GN' } = req.query;
    if (!trainNumber || !from || !to) {
      return sendError(res, 'trainNumber, from, and to are required parameters.', 400);
    }
    const result = await railwayService.fareLookup(trainNumber, from, to, date, travelClass, quota);
    return sendSuccess(res, result.data || result, 'Fare details.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 19. Popular Stations List
 */
export async function getStations(req, res, next) {
  try {
    const stations = await Station.find({ isActive: true }).sort({ stationCode: 1 });
    return sendSuccess(res, stations);
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 20. Super Admin Railway API Monitoring
 */
export async function getRailwayMonitoring(req, res, next) {
  try {
    const { days = 7 } = req.query;
    const stats = await railwayService.getAdminMonitoringStats(parseInt(days, 10));
    return sendSuccess(res, stats, 'Railway API performance and monitoring statistics.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 21. Journey Delivery Discovery & Feasibility Engine
 * Takes confirmed railway journey parameters (or PNR) and automatically matches
 * eligible delivery stations against active kitchens, operating hours, and delivery feasibility.
 */
export async function planJourneyDelivery(req, res, next) {
  try {
    const {
      trainNumber,
      journeyDate,
      boardingStation,
      destinationStation,
      pnr
    } = req.body;

    let targetTrain = trainNumber;
    let targetDate = journeyDate;
    let targetBoarding = boardingStation;
    let targetDest = destinationStation;
    let pnrInfo = null;

    // If PNR is provided, resolve live PNR details first
    if (pnr && String(pnr).trim().length === 10) {
      const cleanPnr = String(pnr).trim();
      const userId = req.user?.id || req.user?._id || null;
      const pnrRes = await railwayService.checkPNRStatus(cleanPnr, userId);

      if (pnrRes.success && pnrRes.data) {
        pnrInfo = pnrRes.data;
        targetTrain = targetTrain || pnrInfo.trainNumber;
        targetDate = targetDate || pnrInfo.journeyDate;
        targetBoarding = targetBoarding || pnrInfo.boardingStation;
        targetDest = targetDest || pnrInfo.destinationStation;
      }
    }

    if (!targetTrain) {
      return sendError(res, 'Please provide a valid train number or 10-digit PNR.', 400);
    }

    const discoveryResult = await journeyDiscoveryService.discoverEligibleStations({
      trainNumber: targetTrain,
      journeyDate: targetDate,
      boardingStation: targetBoarding,
      destinationStation: targetDest,
      pnr
    });

    return sendSuccess(res, {
      ...discoveryResult,
      pnrDetails: pnrInfo
    }, 'Eligible railway delivery stations and delivery feasibility retrieved successfully.');
  } catch (err) {
    if (
      err.isQuotaExhausted ||
      err.code === 'QUOTA_EXHAUSTED' ||
      err.message?.includes('limit exceeded') ||
      err.message?.includes('billing cycle') ||
      err.message?.includes('Quota')
    ) {
      return sendRailwayError(res, { error: err.message, code: 'QUOTA_EXHAUSTED' });
    }
    next(err);
  }
}

/**
 * 22. Reset Internal Railway Breaker & Perform Controlled Health Probe (Admin Action)
 */
export async function resetRailwayQuota(req, res) {
  try {
    await railwayRequestManager.resetInternalBreaker({
      adminUser: req.user,
      probeStatus: 'ADMIN_CONTROLLED_REPROBE'
    });
    const probeHealth = await railwayService.checkHealth({ forceProbe: true });
    return sendSuccess(
      res,
      {
        quota: railwayRequestManager.quotaState,
        health: probeHealth
      },
      probeHealth.isQuotaExhausted
        ? 'Internal circuit breaker reset & re-probed: RailKit external billing quota is still exhausted (429).'
        : (probeHealth.success
            ? 'Internal breaker reset & upstream RailKit probe succeeded!'
            : `Internal breaker reset. Upstream probe status: ${probeHealth.healthStatus}`)
    );
  } catch (err) {
    return sendError(res, err.message, 500);
  }
}

// ==========================================
// DEDICATED AUTHORIZED ADMIN INTELLIGENCE CONTROLLERS
// ==========================================
export async function getRailwayDashboardAdmin(req, res, next) {
  try {
    const data = await getRailwayDashboardOverview();
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function adminPnrEnquiryController(req, res, next) {
  try {
    const result = await adminAuditedPnrEnquiry({
      pnr: req.body?.pnr || req.query?.pnr,
      adminUser: req.user,
      ipAddress: req.ip || ''
    });
    if (!result.success) {
      return sendRailwayError(res, result, 404, 'PNR_NOT_FOUND');
    }
    return sendSuccess(res, result.data, 'Authorized PNR enquiry completed & audited.');
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function adminSearchTrainsController(req, res, next) {
  try {
    const result = await searchTrainsComprehensive(req.query || {});
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function adminStationProfileController(req, res, next) {
  try {
    const result = await getStationComprehensiveProfile(req.params.query);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function adminCancelledBulletinController(req, res, next) {
  try {
    const result = await getCancelledBulletinWithImpact(req.query || {});
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function adminVendorMappingListController(req, res, next) {
  try {
    const result = await getStationVendorNetworkAdmin(req.query || {});
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function adminVendorMappingUpdateController(req, res, next) {
  try {
    const result = await updateStationVendorMappingAdmin({
      ...req.body,
      adminUser: req.user,
      ipAddress: req.ip || ''
    });
    return sendSuccess(res, result, `Station mapping ${result.action} completed.`);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, err.statusCode);
    next(err);
  }
}

export async function adminTestConnectionController(req, res) {
  try {
    const health = await railwayService.checkHealth({ forceProbe: true });
    return sendSuccess(res, health, `Railway gateway probe status: ${health.healthStatus}`);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
}
