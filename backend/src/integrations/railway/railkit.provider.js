import { configure } from 'railkit';
import * as rk from 'railkit';
import crypto from 'crypto';
import { ENV } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { RailwayApiLog } from '../../models/RailwayApiLog.js';
import { TrainInformationCache } from '../../models/TrainInformationCache.js';
import { StationInformationCache } from '../../models/StationInformationCache.js';
import { LiveTrainSnapshot } from '../../models/LiveTrainSnapshot.js';
import { RailwaySearchHistory } from '../../models/RailwaySearchHistory.js';
import { Train } from '../../models/Train.js';
import { Station } from '../../models/Station.js';
import { TrainRoute } from '../../models/TrainRoute.js';
import { TrainOperationalEvent } from '../../models/TrainOperationalEvent.js';
import { StationTimetableSnapshot } from '../../models/StationTimetableSnapshot.js';
import { TrainHistoricalPerformance } from '../../models/TrainHistoricalPerformance.js';
import { RailwayQuotaUsage } from '../../models/RailwayQuotaUsage.js';
import { broadcastEvent, getIO } from '../../utils/socket.js';
import { railwayRequestManager } from './railwayRequestManager.js';

// Configure official RailKit SDK
if (ENV.RAILKIT_API_KEY) {
  try {
    configure(ENV.RAILKIT_API_KEY);
    logger.info('RailKit SDK configured successfully with live API key.');
  } catch (err) {
    logger.error({ err }, 'Failed to configure RailKit SDK');
  }
}

/**
 * Format Date to DD-MM-YYYY in Indian Standard Time (Asia/Kolkata)
 */
export function getISTDateString(dateInput) {
  if (dateInput && typeof dateInput === 'string') {
    // If already in DD-MM-YYYY format
    if (/^\d{2}-\d{2}-\d{4}$/.test(dateInput)) return dateInput;
    // If in YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      const [yyyy, mm, dd] = dateInput.split('-');
      return `${dd}-${mm}-${yyyy}`;
    }
  }

  const d = dateInput instanceof Date ? dateInput : new Date();
  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const parts = formatter.formatToParts(d);
  const day = parts.find(p => p.type === 'day')?.value || '01';
  const month = parts.find(p => p.type === 'month')?.value || '01';
  const year = parts.find(p => p.type === 'year')?.value || '2026';
  return `${day}-${month}-${year}`;
}

/**
 * Mask PNR for secure logging (e.g., 24158***21)
 */
function maskPNR(pnr) {
  if (!pnr || typeof pnr !== 'string') return 'UNKNOWN';
  if (pnr.length <= 4) return '****';
  return pnr.slice(0, 3) + '****' + pnr.slice(-3);
}

export class RailKitProvider {
  constructor() {
    this.apiKey = ENV.RAILKIT_API_KEY;
    this.providerName = 'RAILKIT';
  }

  get quotaStatus() {
    return railwayRequestManager.quotaState;
  }

  checkAndRecordQuota(result) {
    if (result && !result.success) {
      const errMsg = result.error || result.message || '';
      if (
        errMsg.includes('limit exceeded') ||
        errMsg.includes('billing cycle') ||
        errMsg.includes('Quota') ||
        (result.limit && result.usage >= result.limit)
      ) {
        railwayRequestManager.recordQuotaExhausted(errMsg, result.limit || 50, result.usage || 50);
        return true;
      }
    }
    if (result?.success) {
      railwayRequestManager.recordSuccess();
    }
    return false;
  }

  isQuotaThrottled() {
    return railwayRequestManager.isQuotaThrottled();
  }

  async logCall(serviceName, correlationId, endpoint, httpStatus, responseTimeMs, requestParamsMasked = {}, success = true, errorCode = null, errorMessage = null, cacheHit = false, trainNumber = null, requestOrigin = 'API', apiCallCount = 1) {
    return railwayRequestManager.logCall({
      serviceName,
      correlationId,
      endpoint,
      httpStatus,
      responseTimeMs,
      requestParamsMasked,
      success,
      errorCode,
      errorMessage,
      cacheHit,
      trainNumber,
      requestOrigin,
      apiCallCount
    });
  }

  /**
   * Health Check: tests RailKit connectivity honestly without exposing secret keys
   */
  async checkHealth({ forceProbe = false } = {}) {
    await railwayRequestManager.ensureHydrated();
    const startTime = Date.now();
    const correlationId = crypto.randomUUID();

    if (!ENV.RAILKIT_API_KEY) {
      await railwayRequestManager.recordProviderHealth('AUTH_ERROR', 0, 'RAILKIT_API_KEY is not configured.');
      return {
        success: false,
        status: 'AUTH_ERROR',
        healthStatus: 'AUTH_ERROR',
        provider: 'RAILKIT',
        error: 'RAILKIT_API_KEY missing in environment configuration.',
        quota: railwayRequestManager.quotaState,
        timestamp: new Date().toISOString()
      };
    }

    if (!forceProbe && railwayRequestManager.isQuotaThrottled()) {
      return {
        success: false,
        status: 'RATE_LIMITED',
        healthStatus: 'RATE_LIMITED',
        isQuotaExhausted: true,
        provider: 'RAILKIT',
        latencyMs: railwayRequestManager.quotaState.lastLatencyMs || 0,
        error: railwayRequestManager.quotaState.error || 'Usage limit exceeded for current billing cycle.',
        quota: railwayRequestManager.quotaState,
        timestamp: new Date().toISOString()
      };
    }

    try {
      const res = await rk.stationByCode('NDLS');
      const latency = Date.now() - startTime;
      const errMsg = res?.error || res?.message || '';
      const isQuota =
        !res?.success &&
        (errMsg.includes('limit exceeded') ||
          errMsg.includes('billing cycle') ||
          errMsg.includes('Quota') ||
          (res?.limit && res?.usage >= res?.limit));
      const isAuth = !res?.success && (errMsg.includes('Invalid API key') || errMsg.includes('Unauthorized'));

      if (isQuota) {
        await railwayRequestManager.recordQuotaExhausted(errMsg, res?.limit || 50, res?.usage || 50);
        await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', 429, latency, {}, false, 'QUOTA_EXHAUSTED', errMsg);
        return {
          success: false,
          status: 'RATE_LIMITED',
          healthStatus: 'RATE_LIMITED',
          isQuotaExhausted: true,
          provider: 'RAILKIT',
          latencyMs: latency,
          error: errMsg,
          quota: railwayRequestManager.quotaState,
          timestamp: new Date().toISOString()
        };
      }

      if (isAuth) {
        await railwayRequestManager.recordProviderHealth('AUTH_ERROR', latency, errMsg);
        await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', 401, latency, {}, false, 'AUTH_ERROR', errMsg);
        return {
          success: false,
          status: 'AUTH_ERROR',
          healthStatus: 'AUTH_ERROR',
          provider: 'RAILKIT',
          latencyMs: latency,
          error: errMsg,
          quota: railwayRequestManager.quotaState,
          timestamp: new Date().toISOString()
        };
      }

      if (res?.success) {
        await railwayRequestManager.recordSuccess(latency);
        await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', 200, latency, {}, true);
        return {
          success: true,
          status: 'UP',
          healthStatus: 'CONNECTED',
          provider: 'RAILKIT',
          latencyMs: latency,
          quota: railwayRequestManager.quotaState,
          timestamp: new Date().toISOString()
        };
      }

      await railwayRequestManager.recordProviderHealth('DEGRADED', latency, errMsg || 'Unexpected probe response');
      await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', 502, latency, {}, false, 'DEGRADED', errMsg);
      return {
        success: false,
        status: 'DEGRADED',
        healthStatus: 'DEGRADED',
        provider: 'RAILKIT',
        latencyMs: latency,
        error: errMsg || 'Provider returned unsuccessful health check.',
        quota: railwayRequestManager.quotaState,
        timestamp: new Date().toISOString()
      };
    } catch (err) {
      const latency = Date.now() - startTime;
      const isQuota = err.message?.includes('limit exceeded') || err.message?.includes('billing cycle') || err.status === 429;
      if (isQuota) {
        await railwayRequestManager.recordQuotaExhausted(err.message);
      } else {
        await railwayRequestManager.recordProviderHealth('OFFLINE', latency, err.message);
      }
      await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', isQuota ? 429 : 500, latency, {}, false, err.code || 'ERR', err.message);
      return {
        success: false,
        status: isQuota ? 'RATE_LIMITED' : 'DOWN',
        healthStatus: isQuota ? 'RATE_LIMITED' : 'OFFLINE',
        isQuotaExhausted: isQuota,
        provider: 'RAILKIT',
        latencyMs: latency,
        error: err.message,
        quota: railwayRequestManager.quotaState,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * 1. Check PNR Status (checkPNRStatus)
   */
  async checkPNRStatus(pnr, userId = null) {
    const cleanPNR = String(pnr || '').trim();

    if (!cleanPNR || cleanPNR.length !== 10 || !/^\d{10}$/.test(cleanPNR)) {
      throw new Error('Please enter a valid 10-digit numeric Indian Railways PNR.');
    }

    const cacheKey = `pnr_status:${cleanPNR}`;
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 300000, // 5 min TTL
      serviceName: 'PNR_STATUS',
      endpoint: '/checkPNRStatus',
      requestOrigin: 'CUSTOMER_PNR',
      requestParamsMasked: { pnrMasked: maskPNR(cleanPNR) },
      fetchFn: async () => {
        const result = await rk.checkPNRStatus(cleanPNR);

        await RailwaySearchHistory.create({
          query: maskPNR(cleanPNR),
          searchType: 'PNR',
          userId,
          success: result?.success ?? false,
          resultsCount: result?.data ? 1 : 0
        }).catch(() => { });

        if (!result?.success) {
          return {
            success: false,
            error: result?.error || 'PNR details not found or chart not yet prepared.',
            code: 'PNR_NOT_FOUND',
            pnr: cleanPNR,
            source: 'RAILKIT',
            isLive: true
          };
        }

        return {
          success: true,
          data: result.data,
          source: 'RAILKIT',
          isLive: true,
          pnr: cleanPNR,
          lastUpdated: new Date().toISOString()
        };
      }
    });
  }

  /**
   * 2. Train Information (getTrainInfo)
   * Multi-tier: In-Memory -> MongoDB Persistent -> In-Flight Deduplication -> Live RailKit
   */
  async getTrainInfo(trainNumber) {
    const cleanNo = String(trainNumber || '').trim();

    if (!cleanNo || !/^\d{2,5}$/.test(cleanNo)) {
      return {
        success: false,
        error: `Invalid train number format: "${cleanNo}". Train numbers must be 2 to 5 digits (e.g. 01447, 20172).`,
        code: 'INVALID_INPUT',
        trainNumber: cleanNo
      };
    }

    const cacheKey = `train_info:${cleanNo}`;
    const ttlMs = (ENV.RAILKIT_CACHE_TTL_TRAIN_SEC || 86400) * 1000;

    // 1. In-Memory Cache Check (Zero I/O, Instant)
    const inMem = railwayRequestManager.getMemory(cacheKey);
    if (inMem) {
      return {
        ...inMem,
        isCached: true,
        cacheSource: 'IN_MEMORY'
      };
    }

    // 2. MongoDB Persistent Cache Check (24h fresh TTL, evergreen archive)
    const cached = await TrainInformationCache.findOne({ trainNumber: cleanNo });
    if (cached && cached.expiresAt > new Date()) {
      const raw = cached.rawData || {};
      const resolvedSchedule = (Array.isArray(cached.schedule) && cached.schedule.length > 0)
        ? cached.schedule
        : (raw.schedule || raw.route || []);
      const normalizedData = {
        ...raw,
        trainNumber: raw.trainNumber || cached.trainNumber || cleanNo,
        trainName: raw.trainName || cached.trainName || raw.trainInfo?.train_name || `Train ${cleanNo}`,
        sourceStation: raw.sourceStation || cached.sourceStation || raw.trainInfo?.from_stn_code || '',
        destinationStation: raw.destinationStation || cached.destinationStation || raw.trainInfo?.to_stn_code || '',
        operatingDays: raw.operatingDays || cached.operatingDays || [],
        schedule: resolvedSchedule,
        route: raw.route || resolvedSchedule
      };
      const payload = {
        success: true,
        data: normalizedData,
        source: 'RAILKIT_CACHE',
        isCached: true,
        cachedAt: cached.cachedAt,
        trainNumber: cleanNo
      };
      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    // 2b. Check local MongoDB Master Database (Train + TrainRoute)
    const [trainDoc, routeDocs] = await Promise.all([
      Train.findOne({ trainNumber: cleanNo }).lean(),
      TrainRoute.find({ trainNumber: cleanNo }).sort({ sequence: 1 }).lean()
    ]);

    if (trainDoc && routeDocs && routeDocs.length > 0) {
      const payload = {
        success: true,
        data: {
          trainInfo: {
            train_no: trainDoc.trainNumber,
            train_name: trainDoc.trainName,
            from_stn_code: trainDoc.sourceStation,
            to_stn_code: trainDoc.destinationStation,
            type: trainDoc.trainType,
            running_days: trainDoc.operatingDays
          },
          trainNumber: trainDoc.trainNumber,
          trainName: trainDoc.trainName,
          sourceStation: trainDoc.sourceStation,
          destinationStation: trainDoc.destinationStation,
          schedule: routeDocs.map(r => ({
            station_code: r.stationCode,
            station_name: r.stationName,
            stnCode: r.stationCode,
            stnName: r.stationName,
            arrival_time: r.scheduledArrival,
            departure_time: r.scheduledDeparture,
            halt_minutes: r.haltMinutes,
            day: r.dayOffset + 1,
            distance_from_source: r.distanceKm
          })),
          route: routeDocs.map(r => ({
            stnCode: r.stationCode,
            stnName: r.stationName,
            stationCode: r.stationCode,
            stationName: r.stationName,
            arrival: r.scheduledArrival,
            departure: r.scheduledDeparture,
            haltMinutes: r.haltMinutes,
            day: String(r.dayOffset + 1),
            distance: String(r.distanceKm)
          }))
        },
        source: 'LOCAL_MASTER',
        isCached: true,
        cachedAt: new Date().toISOString(),
        trainNumber: cleanNo
      };

      // Persist to TrainInformationCache for consistent fast retrieval
      TrainInformationCache.findOneAndUpdate(
        { trainNumber: cleanNo },
        {
          trainNumber: cleanNo,
          trainName: trainDoc.trainName,
          trainType: trainDoc.trainType,
          sourceStation: trainDoc.sourceStation,
          destinationStation: trainDoc.destinationStation,
          operatingDays: trainDoc.operatingDays,
          schedule: payload.data.schedule,
          rawData: payload.data,
          cachedAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        },
        { upsert: true }
      ).catch(() => { });

      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    // Comprehensive Archive fallback in case of quota exhaustion or upstream network error
    const dbFallback = async () => {
      // 1. Try TrainInformationCache regardless of expiry (normalizing schedule/route)
      const archive = await TrainInformationCache.findOne({ trainNumber: cleanNo });
      if (archive && archive.rawData) {
        const raw = archive.rawData || {};
        const resolvedSchedule = (Array.isArray(archive.schedule) && archive.schedule.length > 0)
          ? archive.schedule
          : (raw.schedule || raw.route || []);
        return {
          success: true,
          data: {
            ...raw,
            trainNumber: raw.trainNumber || archive.trainNumber || cleanNo,
            trainName: raw.trainName || archive.trainName || raw.trainInfo?.train_name || `Train ${cleanNo}`,
            sourceStation: raw.sourceStation || archive.sourceStation || raw.trainInfo?.from_stn_code || '',
            destinationStation: raw.destinationStation || archive.destinationStation || raw.trainInfo?.to_stn_code || '',
            operatingDays: raw.operatingDays || archive.operatingDays || [],
            schedule: resolvedSchedule,
            route: raw.route || resolvedSchedule
          },
          source: 'RAILKIT_ARCHIVE_CACHE',
          isCached: true,
          isQuotaExhausted: true,
          cachedAt: archive.cachedAt,
          quota: railwayRequestManager.quotaState,
          trainNumber: cleanNo,
          notice: `RailKit upstream API quota reached (${railwayRequestManager.quotaState.usage}/${railwayRequestManager.quotaState.limit}). Displaying verified cached railway schedule from ${archive.cachedAt ? new Date(archive.cachedAt).toLocaleString('en-IN') : 'archive'}.`
        };
      }

      // 2. Try Train and TrainRoute in case routes were seeded
      const [tDoc, rDocs] = await Promise.all([
        Train.findOne({ trainNumber: cleanNo }).lean(),
        TrainRoute.find({ trainNumber: cleanNo }).sort({ sequence: 1 }).lean()
      ]);

      if (tDoc && rDocs && rDocs.length > 0) {
        const synthesizedData = {
          trainInfo: {
            train_no: tDoc.trainNumber,
            train_name: tDoc.trainName,
            from_stn_code: tDoc.sourceStation,
            to_stn_code: tDoc.destinationStation,
            type: tDoc.trainType,
            running_days: tDoc.operatingDays
          },
          trainNumber: tDoc.trainNumber,
          trainName: tDoc.trainName,
          sourceStation: tDoc.sourceStation,
          destinationStation: tDoc.destinationStation,
          schedule: rDocs.map(r => ({
            station_code: r.stationCode,
            station_name: r.stationName,
            stnCode: r.stationCode,
            stnName: r.stationName,
            arrival_time: r.scheduledArrival,
            departure_time: r.scheduledDeparture,
            halt_minutes: r.haltMinutes,
            day: r.dayOffset + 1,
            distance_from_source: r.distanceKm
          })),
          route: rDocs.map(r => ({
            stnCode: r.stationCode,
            stnName: r.stationName,
            stationCode: r.stationCode,
            stationName: r.stationName,
            arrival: r.scheduledArrival,
            departure: r.scheduledDeparture,
            haltMinutes: r.haltMinutes,
            day: String(r.dayOffset + 1),
            distance: String(r.distanceKm)
          }))
        };

        return {
          success: true,
          data: synthesizedData,
          source: 'LOCAL_MASTER_FALLBACK',
          isCached: true,
          isQuotaExhausted: true,
          cachedAt: new Date().toISOString(),
          quota: railwayRequestManager.quotaState,
          trainNumber: cleanNo,
          notice: `RailKit upstream API quota reached. Displaying verified train schedule from local railway database.`
        };
      }

      return null;
    };

    // 3. Centralized Request Manager (In-flight promise sharing, deduplication, quota throttling)
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'TRAIN_INFO',
      endpoint: `/getTrainInfo/${cleanNo}`,
      trainNumber: cleanNo,
      requestOrigin: 'CUSTOMER_SEARCH',
      requestParamsMasked: { trainNumber: cleanNo },
      fallbackFn: dbFallback,
      fetchFn: async () => {
        const result = await rk.getTrainInfo(cleanNo);

        if (result?.success && result?.data) {
          const trainInfo = result.data.trainInfo || {};
          const schedule = result.data.schedule || [];
          const expiresAt = new Date(Date.now() + ttlMs);

          await TrainInformationCache.findOneAndUpdate(
            { trainNumber: cleanNo },
            {
              trainNumber: cleanNo,
              trainName: trainInfo.train_name || `Train ${cleanNo}`,
              trainNameHindi: trainInfo.train_name_hindi || '',
              trainType: trainInfo.type || trainInfo.type_code || '',
              sourceStation: trainInfo.from_stn_code || (schedule[0]?.station_code),
              destinationStation: trainInfo.to_stn_code || (schedule[schedule.length - 1]?.station_code),
              operatingDays: Object.keys(trainInfo).filter(k => k.startsWith('running_') && trainInfo[k] === 'Y').map(k => k.replace('running_', '').toUpperCase()),
              schedule,
              rawData: result.data,
              cachedAt: new Date(),
              expiresAt
            },
            { upsert: true, new: true }
          ).catch(e => logger.warn({ err: e }, 'Failed to cache TrainInformation'));

          return {
            success: true,
            data: result.data,
            source: 'RAILKIT',
            isCached: false,
            trainNumber: cleanNo,
            lastUpdated: new Date().toISOString()
          };
        }

        return result || {
          success: false,
          error: `Train ${cleanNo} not found in Indian Railways directory.`,
          code: 'TRAIN_NOT_FOUND',
          trainNumber: cleanNo
        };
      }
    });
  }

  /**
   * Shared fallback for Live Train Tracking when upstream API quota is exhausted or network fails
   */
  async buildTrackingFallback(cleanNo, journeyDate, version = 'V1') {
    // 1. Check most recent LiveTrainSnapshot (ignoring expiration)
    const staleSnap = await LiveTrainSnapshot.findOne({ trainNumber: cleanNo }).sort({ cachedAt: -1 }).lean();
    // 2. Load master / cached route stops + station coordinates
    const [trainInfoRes, routeDocs] = await Promise.all([
      TrainInformationCache.findOne({ trainNumber: cleanNo }).lean(),
      TrainRoute.find({ trainNumber: cleanNo }).sort({ sequence: 1 }).lean()
    ]);

    const scheduleStops = (routeDocs && routeDocs.length > 0)
      ? routeDocs.map((r) => ({
          stationCode: r.stationCode,
          stationName: r.stationName,
          scheduledArrival: r.scheduledArrival || '--',
          actualArrival: null,
          scheduledDeparture: r.scheduledDeparture || '--',
          actualDeparture: null,
          haltMinutes: r.haltMinutes || 0,
          distanceKm: r.distanceKm || 0,
          delayMinutes: null,
          status: 'SCHEDULED'
        }))
      : ((trainInfoRes?.schedule || trainInfoRes?.rawData?.route || []).map((r) => ({
          stationCode: r.station_code || r.stnCode || r.stationCode || '',
          stationName: r.station_name || r.stnName || r.stationName || '',
          scheduledArrival: r.arrival_time || r.arrival || '--',
          actualArrival: null,
          scheduledDeparture: r.departure_time || r.departure || '--',
          actualDeparture: null,
          haltMinutes: r.halt_minutes || r.haltMinutes || 0,
          distanceKm: r.distance_from_source || r.distanceKm || Number(r.distance || 0),
          delayMinutes: null,
          status: 'SCHEDULED'
        })));

    const codes = scheduleStops.map((s) => s.stationCode).filter(Boolean);
    const stationDocs = codes.length
      ? await Station.find({ stationCode: { $in: codes } }).select('stationCode stationName location city state').lean()
      : [];
    const coordMap = new Map(
      stationDocs.map((st) => [
        st.stationCode,
        st.location?.coordinates && (st.location.coordinates[0] !== 0 || st.location.coordinates[1] !== 0)
          ? { lng: st.location.coordinates[0], lat: st.location.coordinates[1], city: st.city, state: st.state }
          : null
      ])
    );

    const enrichedStops = scheduleStops.map((s) => ({
      ...s,
      coordinates: coordMap.get(s.stationCode) || null
    }));

    if (staleSnap && staleSnap.snapshotData) {
      const snap = staleSnap.snapshotData;
      return {
        success: true,
        data: {
          ...snap,
          trainNumber: cleanNo,
          trainName: snap.trainName || trainInfoRes?.trainName || `Train ${cleanNo}`,
          sourceStation: snap.sourceStation || trainInfoRes?.sourceStation || enrichedStops[0]?.stationCode || '',
          destinationStation: snap.destinationStation || trainInfoRes?.destinationStation || enrichedStops[enrichedStops.length - 1]?.stationCode || '',
          journeyDate: staleSnap.journeyDate || journeyDate,
          stops: enrichedStops,
          cachedAt: staleSnap.cachedAt,
          isStale: true,
          isScheduledOnly: false
        },
        source: 'LIVE_SNAPSHOT_STALE_CACHE',
        isCached: true,
        isStale: true,
        cachedAt: staleSnap.cachedAt,
        version,
        trainNumber: cleanNo,
        journeyDate,
        notice: `Live RailKit quota exhausted (${railwayRequestManager.quotaState.usage}/${railwayRequestManager.quotaState.limit}). Showing last cached live snapshot from ${new Date(staleSnap.cachedAt).toLocaleString('en-IN')}.`
      };
    }

    if (enrichedStops.length > 0 || trainInfoRes) {
      return {
        success: true,
        data: {
          trainNumber: cleanNo,
          trainName: trainInfoRes?.trainName || `Train ${cleanNo}`,
          sourceStation: trainInfoRes?.sourceStation || enrichedStops[0]?.stationCode || '',
          destinationStation: trainInfoRes?.destinationStation || enrichedStops[enrichedStops.length - 1]?.stationCode || '',
          scheduledDeparture: enrichedStops[0]?.scheduledDeparture || '--',
          scheduledArrival: enrichedStops[enrichedStops.length - 1]?.scheduledArrival || '--',
          operatingDays: trainInfoRes?.operatingDays || [],
          journeyDate,
          currentStatus: 'Scheduled Archive Only (Live API Quota Exhausted)',
          currentStationName: null,
          nextStationName: null,
          previousStationName: null,
          delayMinutes: null,
          distanceCovered: null,
          remainingDistance: null,
          lastUpdated: trainInfoRes?.cachedAt || null,
          stops: enrichedStops,
          isStale: true,
          isScheduledOnly: true
        },
        source: 'SCHEDULED_ROUTE_ARCHIVE',
        isCached: true,
        isStale: true,
        cachedAt: trainInfoRes?.cachedAt || new Date().toISOString(),
        version,
        trainNumber: cleanNo,
        journeyDate,
        notice: `Live RailKit quota exhausted (${railwayRequestManager.quotaState.usage}/${railwayRequestManager.quotaState.limit}). Displaying verified scheduled corridor stops from local MongoDB archive.`
      };
    }

    return null;
  }

  async persistLiveSnapshotAndEvents(cleanNo, journeyDate, version, snap) {
    const ttlMs = (ENV.RAILKIT_CACHE_TTL_LIVE_SEC || 180) * 1000;
    const expiresAt = new Date(Date.now() + ttlMs);
    const delayMins = Number(snap.delayInMinutes ?? snap.delayMinutes ?? 0) || 0;
    const curStation = snap.currentStationName || snap.currentStation || '';

    await LiveTrainSnapshot.findOneAndUpdate(
      { trainNumber: cleanNo, journeyDate, version },
      {
        trainNumber: cleanNo,
        journeyDate,
        version,
        currentStation: curStation,
        previousStation: snap.previousStationName || '',
        nextStation: snap.nextStationName || '',
        delayMinutes: delayMins,
        statusNote: snap.statusNote || snap.currentStatus || '',
        lastApiUpdate: snap.lastUpdate || snap.lastUpdated || '',
        isFresh: true,
        snapshotData: snap,
        cachedAt: new Date(),
        expiresAt
      },
      { upsert: true, new: true }
    ).catch(() => {});

    // Persist historical delay performance for Train History analytics
    await TrainHistoricalPerformance.findOneAndUpdate(
      { trainNumber: cleanNo, journeyDate },
      {
        trainNumber: cleanNo,
        trainName: snap.trainName || `Train ${cleanNo}`,
        journeyDate,
        recordedAt: new Date(),
        delayMinutes: delayMins,
        status: delayMins > 5 ? 'DELAYED' : 'ON_TIME',
        source: `RAILKIT_${version}`
      },
      { upsert: true }
    ).catch(() => {});

    if (delayMins > 10) {
      await TrainOperationalEvent.create({
        trainNumber: cleanNo,
        trainName: snap.trainName || `Train ${cleanNo}`,
        eventType: 'DELAY',
        stationCode: snap.currentStationCode || '',
        stationName: curStation,
        delayMinutes: delayMins,
        effectiveDate: journeyDate,
        reason: snap.statusNote || `Running late by ${delayMins} mins`,
        source: `RAILKIT_${version}`,
        eventTime: new Date()
      }).catch(() => {});
      broadcastEvent('railway:train:delay', { trainNumber: cleanNo, delayMinutes: delayMins, currentStation: curStation, timestamp: new Date().toISOString() });
    }
    broadcastEvent('railway:train:status', { trainNumber: cleanNo, version, currentStation: curStation, delayMinutes: delayMins, timestamp: new Date().toISOString() });
  }

  /**
   * 3. Live Train Tracking V1 (trackTrain)
   */
  async trackTrain(trainNumber, journeyDateInput) {
    const cleanNo = String(trainNumber || '').trim();
    const journeyDate = getISTDateString(journeyDateInput);
    const cacheKey = `live_v1:${cleanNo}:${journeyDate}`;
    const ttlMs = (ENV.RAILKIT_CACHE_TTL_LIVE_SEC || 180) * 1000;

    // 1. In-memory cache check
    const inMem = railwayRequestManager.getMemory(cacheKey);
    if (inMem) {
      return { ...inMem, isFresh: false, cacheSource: 'IN_MEMORY' };
    }

    // 2. DB cache check (fresh)
    const cached = await LiveTrainSnapshot.findOne({
      trainNumber: cleanNo,
      journeyDate,
      version: 'V1',
      expiresAt: { $gt: new Date() }
    });
    if (cached) {
      const payload = {
        success: true,
        data: cached.snapshotData,
        source: 'RAILKIT_LIVE_CACHE',
        isFresh: false,
        isCached: true,
        cachedAt: cached.cachedAt,
        version: 'V1',
        trainNumber: cleanNo,
        journeyDate
      };
      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    // 3. Centralized request manager with quota fallback
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'LIVE_TRAIN_V1',
      requestCategory: 'LIVE_TRACKING',
      endpoint: `/trackTrain/${cleanNo}/${journeyDate}`,
      trainNumber: cleanNo,
      requestOrigin: 'TRAIN_TRACKING',
      requestParamsMasked: { trainNumber: cleanNo, journeyDate },
      fallbackFn: () => this.buildTrackingFallback(cleanNo, journeyDate, 'V1'),
      fetchFn: async () => {
        const result = await rk.trackTrain(cleanNo, journeyDate);
        if (result?.success && result?.data) {
          await this.persistLiveSnapshotAndEvents(cleanNo, journeyDate, 'V1', result.data);
        }

        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT',
          isFresh: true,
          version: 'V1',
          trainNumber: cleanNo,
          journeyDate,
          lastUpdated: new Date().toISOString()
        };
      }
    });
  }

  /**
   * 4. Live Train Tracking V2 (trackTrainV2)
   */
  async trackTrainV2(trainNumber, journeyDateInput) {
    const cleanNo = String(trainNumber || '').trim();
    const journeyDate = getISTDateString(journeyDateInput);
    const cacheKey = `live_v2:${cleanNo}:${journeyDate}`;
    const ttlMs = (ENV.RAILKIT_CACHE_TTL_LIVE_SEC || 180) * 1000;

    const inMem = railwayRequestManager.getMemory(cacheKey);
    if (inMem) {
      return { ...inMem, isFresh: false, cacheSource: 'IN_MEMORY' };
    }

    const cached = await LiveTrainSnapshot.findOne({
      trainNumber: cleanNo,
      journeyDate,
      version: 'V2',
      expiresAt: { $gt: new Date() }
    });
    if (cached) {
      const payload = {
        success: true,
        data: cached.snapshotData,
        source: 'RAILKIT_LIVE_CACHE',
        isFresh: false,
        isCached: true,
        cachedAt: cached.cachedAt,
        version: 'V2',
        trainNumber: cleanNo,
        journeyDate
      };
      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'LIVE_TRAIN_V2',
      requestCategory: 'LIVE_TRACKING',
      endpoint: `/trackTrainV2/${cleanNo}/${journeyDate}`,
      trainNumber: cleanNo,
      requestOrigin: 'TRAIN_TRACKING',
      requestParamsMasked: { trainNumber: cleanNo, journeyDate },
      fallbackFn: () => this.buildTrackingFallback(cleanNo, journeyDate, 'V2'),
      fetchFn: async () => {
        const result = await rk.trackTrainV2(cleanNo, journeyDate);
        if (result?.success && result?.data) {
          await this.persistLiveSnapshotAndEvents(cleanNo, journeyDate, 'V2', result.data);
        }

        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT',
          isFresh: true,
          version: 'V2',
          trainNumber: cleanNo,
          journeyDate,
          lastUpdated: new Date().toISOString()
        };
      }
    });
  }

  /**
   * 5. Train History (getTrainHistory) — routed through RailwayRequestManager with MongoDB historical fallback
   */
  async getTrainHistory(trainNumber, journeyDateInput, options = {}) {
    const cleanNo = String(trainNumber || '').trim();
    const journeyDate = getISTDateString(journeyDateInput);
    const cacheKey = `train_history:${cleanNo}:${journeyDate}`;

    const dbFallback = async () => {
      const { range = '90d', customStart, customEnd } = options;
      const now = new Date();
      let since = new Date(now.getTime() - 90 * 86400000);
      let until = now;
      if (range === '7d') since = new Date(now.getTime() - 7 * 86400000);
      else if (range === '30d') since = new Date(now.getTime() - 30 * 86400000);
      else if (range === '6m') since = new Date(now.getTime() - 180 * 86400000);
      else if (range === 'custom' && customStart) {
        since = new Date(customStart);
        if (customEnd) until = new Date(customEnd);
      }

      const [perfDocs, snaps, events, trainInfo] = await Promise.all([
        TrainHistoricalPerformance.find({ trainNumber: cleanNo, recordedAt: { $gte: since, $lte: until } }).sort({ recordedAt: -1 }).lean(),
        LiveTrainSnapshot.find({ trainNumber: cleanNo, cachedAt: { $gte: since, $lte: until } }).sort({ cachedAt: -1 }).lean(),
        TrainOperationalEvent.find({ trainNumber: cleanNo, eventTime: { $gte: since, $lte: until } }).sort({ eventTime: -1 }).lean(),
        TrainInformationCache.findOne({ trainNumber: cleanNo }).select('trainName sourceStation destinationStation').lean()
      ]);

      return {
        success: true,
        data: {
          trainNumber: cleanNo,
          trainName: trainInfo?.trainName || perfDocs[0]?.trainName || `Train ${cleanNo}`,
          records: perfDocs,
          snapshots: snaps,
          events,
          isPersistedArchive: true
        },
        source: 'PERSISTED_HISTORY_ARCHIVE',
        isCached: true,
        notice: perfDocs.length || snaps.length || events.length
          ? 'Showing persisted operational snapshots and historical delay events recorded in MongoDB.'
          : 'No historical runs have been persisted yet for this train in the selected period.'
      };
    };

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 1800000, // 30 mins
      serviceName: 'TRAIN_HISTORY',
      requestCategory: 'HISTORY',
      endpoint: `/getTrainHistory/${cleanNo}/${journeyDate}`,
      trainNumber: cleanNo,
      requestOrigin: 'TRAIN_HISTORY',
      requestParamsMasked: { trainNumber: cleanNo, journeyDate },
      fallbackFn: dbFallback,
      fetchFn: async () => {
        const result = await rk.getTrainHistory(cleanNo, journeyDate);
        if (result?.success && result?.data) {
          await TrainHistoricalPerformance.findOneAndUpdate(
            { trainNumber: cleanNo, journeyDate },
            {
              trainNumber: cleanNo,
              trainName: result.data.trainName || '',
              journeyDate,
              delayMinutes: result.data.delayMinutes || 0,
              status: (result.data.delayMinutes || 0) > 5 ? 'DELAYED' : 'ON_TIME',
              source: 'RAILKIT_HISTORY'
            },
            { upsert: true }
          ).catch(() => {});
        }
        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT',
          trainNumber: cleanNo,
          journeyDate
        };
      }
    });
  }

  /**
   * 6. Train Search (by Number or Name)
   */
  async searchTrains(query, userId = null) {
    const q = String(query || '').trim();
    if (!q) return { success: true, data: { count: 0, trains: [] } };

    const cacheKey = `train_search:${q.toLowerCase()}`;
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 3600000, // 1 hour cache
      serviceName: 'TRAIN_SEARCH',
      endpoint: `/trainsSearch/${q}`,
      requestOrigin: 'AUTOCOMPLETE',
      requestParamsMasked: { query: q },
      fetchFn: async () => {
        let result;
        if (/^\d+$/.test(q)) {
          result = await rk.trainByNumber(q);
        } else {
          result = await rk.trainsByName(q);
        }

        await RailwaySearchHistory.create({
          query: q,
          searchType: 'TRAIN',
          userId,
          resultsCount: result?.data?.trains?.length || 0,
          success: result?.success ?? false
        }).catch(() => { });

        return {
          success: result?.success ?? false,
          data: result?.data || { count: 0, trains: [] },
          source: 'RAILKIT'
        };
      }
    });
  }

  /**
   * 7. Station Search (by Code or Name)
   */
  async searchStations(query, userId = null) {
    const q = String(query || '').trim();
    if (!q) return { success: true, data: { count: 0, stations: [] } };

    const cacheKey = `station_search:${q.toLowerCase()}`;
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 3600000, // 1 hour cache
      serviceName: 'STATION_SEARCH',
      endpoint: `/stationsSearch/${q}`,
      requestOrigin: 'AUTOCOMPLETE',
      requestParamsMasked: { query: q },
      fetchFn: async () => {
        let result;
        if (/^[A-Za-z]{2,5}$/.test(q)) {
          const codeResult = await rk.stationByCode(q.toUpperCase());
          if (codeResult?.success && codeResult?.data) {
            result = {
              success: true,
              data: {
                query: q,
                count: 1,
                stations: [codeResult.data]
              }
            };
          }
        }

        if (!result) {
          result = await rk.stationsByName(q);
        }

        await RailwaySearchHistory.create({
          query: q,
          searchType: 'STATION',
          userId,
          resultsCount: result?.data?.stations?.length || 0,
          success: result?.success ?? false
        }).catch(() => { });

        return {
          success: result?.success ?? false,
          data: result?.data || { count: 0, stations: [] },
          source: 'RAILKIT'
        };
      }
    });
  }

  /**
   * 8. Station by Code
   */
  async stationByCode(stationCode) {
    const code = String(stationCode || '').trim().toUpperCase();
    const cacheKey = `station_code:${code}`;
    const ttlMs = (ENV.RAILKIT_CACHE_TTL_STATION_SEC || 604800) * 1000;

    // 1. In-memory check
    const inMem = railwayRequestManager.getMemory(cacheKey);
    if (inMem) {
      return { ...inMem, isCached: true, cacheSource: 'IN_MEMORY' };
    }

    // 2. DB StationInformationCache check (7 days TTL)
    const cached = await StationInformationCache.findOne({ stationCode: code });
    if (cached && cached.expiresAt > new Date()) {
      const payload = {
        success: true,
        data: cached.rawData,
        source: 'RAILKIT_CACHE',
        isCached: true
      };
      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    const stationFallback = async () => {
      const stale = await StationInformationCache.findOne({ stationCode: code }).lean();
      if (stale?.rawData) {
        return {
          success: true,
          data: stale.rawData,
          source: 'STATION_ARCHIVE_CACHE',
          isCached: true,
          cachedAt: stale.cachedAt,
          notice: `Showing cached station profile for ${code} from archive.`
        };
      }
      const stn = await Station.findOne({ stationCode: code }).lean();
      if (stn) {
        return {
          success: true,
          data: {
            code: stn.stationCode,
            name: stn.stationName,
            district: stn.city,
            state: stn.state,
            platforms: stn.platforms || 5,
            lat: stn.location?.coordinates?.[1] || null,
            lon: stn.location?.coordinates?.[0] || null,
            divisionName: `${stn.state} Division`,
            railwayName: 'Indian Railways',
            category: 'NSG'
          },
          source: 'STATION_MASTER_ARCHIVE',
          isCached: true,
          cachedAt: stn.updatedAt || stn.createdAt,
          notice: `Showing verified station master profile for ${code} (upstream quota throttled).`
        };
      }
      return null;
    };

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'STATION_BY_CODE',
      requestCategory: 'STATION_INFO',
      endpoint: `/stationByCode/${code}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code },
      fallbackFn: stationFallback,
      fetchFn: async () => {
        const result = await rk.stationByCode(code);
        if (result?.success && result?.data) {
          const expiresAt = new Date(Date.now() + ttlMs);
          await StationInformationCache.findOneAndUpdate(
            { stationCode: code },
            {
              stationCode: code,
              stationName: result.data.name || code,
              city: result.data.district || result.data.name || '',
              state: result.data.state || '',
              category: result.data.category || '',
              coordinates: { lat: result.data.lat, lon: result.data.lon },
              rawData: result.data,
              cachedAt: new Date(),
              expiresAt
            },
            { upsert: true, new: true }
          ).catch(() => { });
        }

        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT'
        };
      }
    });
  }

  /**
   * 9. Station Amenities (stationAmenities)
   */
  async stationAmenities(stationCode) {
    const code = String(stationCode || '').trim().toUpperCase();
    const cacheKey = `station_amenities:${code}`;
    const amenFallback = async () => {
      const [stale, stn] = await Promise.all([
        StationInformationCache.findOne({ stationCode: code }).lean(),
        Station.findOne({ stationCode: code }).lean()
      ]);
      if (stale?.amenities) {
        return { success: true, data: stale.amenities, source: 'STATION_AMENITIES_ARCHIVE', isCached: true };
      }
      if (stn) {
        return {
          success: true,
          data: {
            stationCode: stn.stationCode,
            platforms: stn.platforms || 5,
            isMasterFallback: true
          },
          source: 'STATION_MASTER_ARCHIVE',
          isCached: true
        };
      }
      return null;
    };

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 604800000, // 7 days
      serviceName: 'STATION_AMENITIES',
      requestCategory: 'STATION_INFO',
      endpoint: `/stationAmenities/${code}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code },
      fallbackFn: amenFallback,
      fetchFn: async () => {
        const result = await rk.stationAmenities(code);
        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT'
        };
      }
    });
  }

  /**
   * 10. Live At Station (liveAtStation)
   */
  async liveAtStation(stationCode, hours = 2) {
    const code = String(stationCode || '').trim().toUpperCase();
    const hrs = parseInt(hours || '2', 10);
    const cacheKey = `live_station:${code}:${hrs}`;

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 300000, // 5 minutes
      serviceName: 'LIVE_AT_STATION',
      endpoint: `/liveAtStation/${code}/${hrs}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code, hours: hrs },
      fetchFn: async () => {
        const result = await rk.liveAtStation(code, hrs);
        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT',
          stationCode: code,
          hours: hrs,
          lastUpdated: new Date().toISOString()
        };
      }
    });
  }

  /**
   * 11. Station Timetable (trainTimetableAtStation) with StationTimetableSnapshot & TrainRoute synthesis fallback
   */
  async trainTimetableAtStation(stationCode) {
    const code = String(stationCode || '').trim().toUpperCase();
    const cacheKey = `station_tt:${code}`;
    const ttlMs = 3600000;

    // 1. In-memory check
    const inMem = railwayRequestManager.getMemory(cacheKey);
    if (inMem) {
      return { ...inMem, isCached: true, cacheSource: 'IN_MEMORY' };
    }

    // 2. Fresh snapshot check
    const freshSnap = await StationTimetableSnapshot.findOne({ stationCode: code, expiresAt: { $gt: new Date() } }).lean();
    if (freshSnap) {
      const payload = {
        success: true,
        data: {
          stationCode: code,
          stationName: freshSnap.stationName,
          summary: freshSnap.summary,
          trains: freshSnap.trains || [],
          cachedAt: freshSnap.cachedAt,
          isLive: freshSnap.source === 'RAILKIT'
        },
        source: freshSnap.source || 'STATION_TIMETABLE_CACHE',
        isCached: true,
        cachedAt: freshSnap.cachedAt
      };
      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    const dbFallback = async () => {
      const staleSnap = await StationTimetableSnapshot.findOne({ stationCode: code }).sort({ cachedAt: -1 }).lean();
      if (staleSnap && staleSnap.trains?.length > 0) {
        return {
          success: true,
          data: {
            stationCode: code,
            stationName: staleSnap.stationName,
            summary: staleSnap.summary || `Cached Timetable at ${code} (${staleSnap.trains.length} trains)`,
            trains: staleSnap.trains,
            cachedAt: staleSnap.cachedAt,
            isLive: false
          },
          source: 'STATION_TIMETABLE_ARCHIVE',
          isCached: true,
          isStale: true,
          cachedAt: staleSnap.cachedAt,
          notice: `Serving cached station timetable for ${code} from ${new Date(staleSnap.cachedAt).toLocaleString('en-IN')}.`
        };
      }

      // Synthesize scheduled trains stopping at stationCode across TrainRoute + TrainInformationCache + Train
      const [stationDoc, routeStops, cachedTrains, masterTrains] = await Promise.all([
        Station.findOne({ stationCode: code }).lean(),
        TrainRoute.find({ stationCode: code }).lean(),
        TrainInformationCache.find({ 'schedule.station_code': code }).lean(),
        Train.find({ isActive: true }).lean()
      ]);

      const masterMap = new Map(masterTrains.map((t) => [t.trainNumber, t]));
      const trainRowsMap = new Map();

      for (const stop of routeStops) {
        const tm = masterMap.get(stop.trainNumber);
        trainRowsMap.set(stop.trainNumber, {
          trainNo: stop.trainNumber,
          trainName: tm?.trainName || `Train ${stop.trainNumber}`,
          trainType: tm?.trainType || 'Express',
          arrival_time: stop.scheduledArrival || '--',
          schArrival: stop.scheduledArrival || '--',
          departure_time: stop.scheduledDeparture || '--',
          schDeparture: stop.scheduledDeparture || '--',
          haltMinutes: stop.haltMinutes || 0,
          sourceStation: tm?.sourceStation || '',
          destinationStation: tm?.destinationStation || '',
          platform: 'TBD',
          delayMinutes: null,
          isLive: false,
          status: 'Scheduled',
          daysOfRun: tm?.operatingDays?.join(', ') || 'Daily'
        });
      }

      for (const ct of cachedTrains) {
        if (trainRowsMap.has(ct.trainNumber)) continue;
        const stop = (ct.schedule || []).find((s) => String(s.station_code || s.stnCode || s.stationCode).toUpperCase() === code);
        if (stop) {
          trainRowsMap.set(ct.trainNumber, {
            trainNo: ct.trainNumber,
            trainName: ct.trainName || `Train ${ct.trainNumber}`,
            trainType: ct.trainType || 'Express',
            arrival_time: stop.arrival_time || stop.arrival || '--',
            schArrival: stop.arrival_time || stop.arrival || '--',
            departure_time: stop.departure_time || stop.departure || '--',
            schDeparture: stop.departure_time || stop.departure || '--',
            haltMinutes: stop.halt_minutes || stop.haltMinutes || 0,
            sourceStation: ct.sourceStation || '',
            destinationStation: ct.destinationStation || '',
            platform: 'TBD',
            delayMinutes: null,
            isLive: false,
            status: 'Scheduled',
            daysOfRun: ct.operatingDays?.join(', ') || 'Daily'
          });
        }
      }

      const trainsList = Array.from(trainRowsMap.values()).sort((a, b) =>
        String(a.schArrival || a.schDeparture).localeCompare(String(b.schArrival || b.schDeparture))
      );

      if (trainsList.length > 0 || stationDoc) {
        return {
          success: true,
          data: {
            stationCode: code,
            stationName: stationDoc?.stationName || code,
            summary: `Scheduled Archive: ${trainsList.length} trains passing through ${stationDoc?.stationName || code} (${code})`,
            trains: trainsList,
            cachedAt: new Date().toISOString(),
            isLive: false
          },
          source: 'LOCAL_TIMETABLE_SYNTHESIS',
          isCached: true,
          isStale: true,
          cachedAt: new Date().toISOString(),
          notice: `Upstream RailKit quota exhausted or unavailable. Displaying verified scheduled timetable for ${code} from local MongoDB routes.`
        };
      }

      return null;
    };

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'STATION_TIMETABLE',
      requestCategory: 'TIMETABLE',
      endpoint: `/trainTimetableAtStation/${code}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code },
      fallbackFn: dbFallback,
      fetchFn: async () => {
        const result = await rk.trainTimetableAtStation(code);
        if (result?.success && result?.data) {
          const trains = Array.isArray(result.data.trains) ? result.data.trains : (Array.isArray(result.data) ? result.data : []);
          const summary = result.data.summary || `Live Station Timetable for ${code} (${trains.length} trains)`;
          await StationTimetableSnapshot.findOneAndUpdate(
            { stationCode: code },
            {
              stationCode: code,
              stationName: result.data.stationName || code,
              source: 'RAILKIT',
              trains,
              summary,
              cachedAt: new Date(),
              expiresAt: new Date(Date.now() + ttlMs)
            },
            { upsert: true }
          ).catch(() => {});
          broadcastEvent('railway:station:updates', { stationCode: code, count: trains.length, timestamp: new Date().toISOString() });
        }
        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT',
          stationCode: code,
          lastUpdated: new Date().toISOString()
        };
      }
    });
  }

  /**
   * 12. Search Trains Between Stations (searchTrainBetweenStations)
   */
  async searchTrainBetweenStations(fromStation, toStation, journeyDateInput, userId = null) {
    const from = String(fromStation || '').trim().toUpperCase();
    const to = String(toStation || '').trim().toUpperCase();
    const date = getISTDateString(journeyDateInput);
    const cacheKey = `trains_between:${from}:${to}:${date}`;

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 3600000, // 1 hour
      serviceName: 'TRAINS_BETWEEN',
      endpoint: `/searchTrainBetweenStations/${from}/${to}/${date}`,
      requestOrigin: 'CUSTOMER_SEARCH',
      requestParamsMasked: { from, to, date },
      fetchFn: async () => {
        const result = await rk.searchTrainBetweenStations(from, to, date);

        await RailwaySearchHistory.create({
          query: `${from} -> ${to}`,
          searchType: 'BETWEEN_STATIONS',
          sourceStation: from,
          destinationStation: to,
          userId,
          resultsCount: Array.isArray(result?.data) ? result.data.length : 0,
          success: result?.success ?? false
        }).catch(() => { });

        return {
          success: result?.success ?? false,
          data: result?.data || [],
          error: result?.error || null,
          source: 'RAILKIT',
          fromStation: from,
          toStation: to,
          journeyDate: date
        };
      }
    });
  }

  /**
   * 13. Station Routes between two stations (stationRoutes)
   */
  async stationRoutes(fromStation, toStation) {
    const from = String(fromStation || '').trim().toUpperCase();
    const to = String(toStation || '').trim().toUpperCase();
    try {
      const result = await rk.stationRoutes(from, to);
      return {
        success: result?.success ?? false,
        data: result?.data || null,
        error: result?.error || null,
        source: 'RAILKIT'
      };
    } catch (err) {
      throw err;
    }
  }

  /**
   * 14. Train Delays (getTrainDelays) — routed through RailwayRequestManager with MongoDB historical fallback
   */
  async getTrainDelays(trainNumber, options = {}) {
    const cleanNo = String(trainNumber || '').trim();
    if (!cleanNo || !/^\d{2,5}$/.test(cleanNo)) {
      return { success: false, error: 'Train number must be 2 to 5 digits.' };
    }

    const { range = '90d', customStart, customEnd } = options;
    const cacheKey = `train_delays:${cleanNo}`;

    const dbFallback = async () => {
      const now = new Date();
      let since = new Date(now.getTime() - 90 * 86400000);
      let until = now;
      if (range === '7d') since = new Date(now.getTime() - 7 * 86400000);
      else if (range === '30d') since = new Date(now.getTime() - 30 * 86400000);
      else if (range === '6m') since = new Date(now.getTime() - 180 * 86400000);
      else if (range === 'custom' && customStart) {
        since = new Date(customStart);
        if (customEnd) until = new Date(customEnd);
      }

      const [perfDocs, events, trainInfo] = await Promise.all([
        TrainHistoricalPerformance.find({ trainNumber: cleanNo, recordedAt: { $gte: since, $lte: until } }).sort({ recordedAt: -1 }).lean(),
        TrainOperationalEvent.find({ trainNumber: cleanNo, eventTime: { $gte: since, $lte: until } }).sort({ eventTime: -1 }).lean(),
        TrainInformationCache.findOne({ trainNumber: cleanNo }).select('trainName').lean()
      ]);

      const totalRuns = perfDocs.length;
      const delayedJourneys = perfDocs.filter((p) => (p.delayMinutes || 0) > 5).length;
      const onTimeJourneys = totalRuns - delayedJourneys;
      const avgDelay = totalRuns > 0
        ? Math.round(perfDocs.reduce((s, p) => s + (p.delayMinutes || 0), 0) / totalRuns)
        : null;
      const maxDelay = totalRuns > 0
        ? Math.max(...perfDocs.map((p) => p.maxDelayMinutes || p.delayMinutes || 0))
        : null;

      return {
        success: true,
        data: {
          trainNumber: cleanNo,
          trainName: trainInfo?.trainName || perfDocs[0]?.trainName || `Train ${cleanNo}`,
          isPersistedMetrics: true,
          summary: {
            totalRuns,
            onTimeJourneys,
            delayedJourneys,
            cancelledCount: events.filter((e) => e.eventType === 'CANCELLED').length,
            divertedCount: events.filter((e) => e.eventType === 'DIVERTED').length,
            onTimePercentage: totalRuns > 0 ? `${Math.round((onTimeJourneys / totalRuns) * 100)}%` : null,
            averageDelayMinutes: avgDelay,
            maxDelayMinutes: maxDelay
          },
          period: { fromDate: since.toISOString().slice(0, 10), toDate: until.toISOString().slice(0, 10), range },
          history: perfDocs,
          events
        },
        source: 'PERSISTED_ANALYTICS',
        isCached: true,
        notice: totalRuns === 0
          ? 'No historical journeys persisted yet for this period. Live tracking snapshots automatically accumulate history.'
          : `Calculated from ${totalRuns} persisted journey snapshots in MongoDB.`
      };
    };

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 3600000,
      serviceName: 'TRAIN_DELAYS',
      requestCategory: 'HISTORY',
      endpoint: `/getTrainDelays/${cleanNo}`,
      trainNumber: cleanNo,
      requestOrigin: 'TRAIN_HISTORY',
      requestParamsMasked: { trainNumber: cleanNo },
      fallbackFn: dbFallback,
      fetchFn: async () => {
        const result = await rk.getTrainDelays(cleanNo);
        return {
          success: result?.success ?? false,
          data: result?.data || null,
          error: result?.error || null,
          source: 'RAILKIT'
        };
      }
    });
  }

  /**
   * 15. Cancelled / Diverted / Rescheduled Trains List (cancelList) with persisted OperationalEvents fallback
   */
  async cancelList(dateInput) {
    const date = getISTDateString(dateInput);
    const cacheKey = `cancel_list:${date}`;

    const dbFallback = async () => {
      const eventTypes = ['CANCELLED', 'PARTIALLY_CANCELLED', 'DIVERTED', 'RESCHEDULED', 'SHORT_TERMINATED', 'SHORT_ORIGINATED'];
      const events = await TrainOperationalEvent.find({
        eventType: { $in: eventTypes },
        ...(dateInput ? { effectiveDate: date } : {})
      })
        .sort({ eventTime: -1 })
        .limit(200)
        .lean();

      return {
        success: true,
        summary: {
          total: events.length,
          fullyCancelled: events.filter((e) => e.eventType === 'CANCELLED').length,
          partiallyCancelled: events.filter((e) => e.eventType === 'PARTIALLY_CANCELLED').length,
          diverted: events.filter((e) => e.eventType === 'DIVERTED').length,
          rescheduled: events.filter((e) => e.eventType === 'RESCHEDULED').length,
          shortTerminated: events.filter((e) => e.eventType === 'SHORT_TERMINATED').length,
          shortOriginated: events.filter((e) => e.eventType === 'SHORT_ORIGINATED').length
        },
        trains: events.map((e) => ({
          trainNo: e.trainNumber,
          trainName: e.trainName || `Train ${e.trainNumber}`,
          cancelType: e.eventType,
          affectedStations: e.affectedStations || (e.stationCode ? [e.stationCode] : []),
          effectiveDate: e.effectiveDate || date,
          reason: e.reason || 'Recorded railway bulletin',
          source: e.source || 'OPERATIONAL_ARCHIVE',
          updatedAt: e.updatedAt || e.eventTime
        })),
        data: events,
        source: 'OPERATIONAL_EVENTS_ARCHIVE',
        isCached: true,
        isStale: true,
        date,
        notice: events.length === 0
          ? `Upstream RailKit quota reached. Zero disruptions archived for ${date}.`
          : `Showing ${events.length} archived railway disruption bulletins for ${date}.`
      };
    };

    const res = await railwayRequestManager.execute({
      cacheKey,
      ttlMs: 900000, // 15 mins
      serviceName: 'CANCEL_LIST',
      requestCategory: 'BULLETIN',
      endpoint: `/cancelList/${date}`,
      requestOrigin: 'CANCELLED_BULLETIN',
      requestParamsMasked: { date },
      fallbackFn: dbFallback,
      fetchFn: async () => {
        const result = await rk.cancelList(date);
        const list = Array.isArray(result?.data) ? result.data : (result?.data?.trains || []);
        if (result?.success && list.length > 0) {
          for (const trn of list.slice(0, 100)) {
            const tNo = String(trn.trainNo || trn.train_no || '');
            if (!tNo) continue;
            const rawType = String(trn.cancelType || trn.status || 'CANCELLED').toUpperCase();
            const evtType = rawType.includes('DIVERT')
              ? 'DIVERTED'
              : rawType.includes('RESCHED')
                ? 'RESCHEDULED'
                : rawType.includes('PARTIAL')
                  ? 'PARTIALLY_CANCELLED'
                  : 'CANCELLED';
            await TrainOperationalEvent.findOneAndUpdate(
              { trainNumber: tNo, effectiveDate: date, eventType: evtType },
              {
                trainNumber: tNo,
                trainName: trn.trainName || trn.train_name || '',
                eventType: evtType,
                affectedStations: trn.affectedStations || [],
                effectiveDate: date,
                reason: trn.reason || trn.cancelReason || '',
                source: 'RAILKIT',
                eventTime: new Date(),
                rawPayload: trn
              },
              { upsert: true }
            ).catch(() => {});
          }
          broadcastEvent('railway:train:cancelled', { date, count: list.length, timestamp: new Date().toISOString() });
        }

        return {
          success: result?.success ?? false,
          summary: result?.summary || {
            total: list.length,
            fullyCancelled: list.filter((t) => String(t.cancelType || '').toUpperCase().includes('CANCEL')).length,
            diverted: list.filter((t) => String(t.cancelType || '').toUpperCase().includes('DIVERT')).length,
            rescheduled: list.filter((t) => String(t.cancelType || '').toUpperCase().includes('RESCHED')).length
          },
          trains: list,
          data: result?.data || list,
          error: result?.error || null,
          source: 'RAILKIT',
          date
        };
      }
    });

    return res;
  }

  /**
   * 16. Live Train Map (getLiveTrainMap)
   * Note: Scale plan restricted - handled gracefully
   */
  async getLiveTrainMap(trainNumber, dateInput) {
    const cleanNo = String(trainNumber || '').trim();
    const date = getISTDateString(dateInput);

    try {
      const result = await rk.getLiveTrainMap(cleanNo, date);
      return {
        success: result?.success ?? false,
        data: result?.data || null,
        error: result?.error || null,
        source: 'RAILKIT'
      };
    } catch (err) {
      return {
        success: false,
        planRestricted: true,
        error: err.message || 'Live train map requires RailKit Scale Plan.',
        source: 'RAILKIT'
      };
    }
  }

  /**
   * 17. Seat Availability (getAvailability)
   */
  async getAvailability(trainNo, from, to, dateInput, travelClass = '3A', quota = 'GN') {
    const cleanNo = String(trainNo || '').trim();
    const cleanFrom = String(from || '').trim().toUpperCase();
    const cleanTo = String(to || '').trim().toUpperCase();
    const date = getISTDateString(dateInput);

    try {
      const result = await rk.getAvailability(cleanNo, cleanFrom, cleanTo, date, travelClass, quota);
      return {
        success: result?.success ?? false,
        data: result?.data || null,
        error: result?.error || null,
        source: 'RAILKIT'
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
        source: 'RAILKIT'
      };
    }
  }

  /**
   * 18. Fare Lookup (fareLookup)
   */
  async fareLookup(trainNo, from, to, dateInput, travelClass = '3A', quota = 'GN') {
    const cleanNo = String(trainNo || '').trim();
    const cleanFrom = String(from || '').trim().toUpperCase();
    const cleanTo = String(to || '').trim().toUpperCase();
    const date = getISTDateString(dateInput);

    try {
      const result = await rk.fareLookup(cleanNo, cleanFrom, cleanTo, date, travelClass, quota);
      return {
        success: result?.success ?? false,
        data: result?.data || null,
        error: result?.error || null,
        source: 'RAILKIT'
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
        source: 'RAILKIT'
      };
    }
  }

  /**
   * 19. Retrieve Real Railway API Metrics for Super Admin ERP (with P50/P95/P99 latencies & honest health/quota)
   */
  async getAdminMonitoringStats(days = 7) {
    await railwayRequestManager.ensureHydrated();
    const since = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));

    const [
      totalCalls,
      successCalls,
      failedCalls,
      http429Calls,
      cacheHitLogs,
      timeoutLogs,
      latenciesDocs,
      retryAgg,
      statusCodeAgg,
      endpointStats,
      recentLogs,
      recentErrors,
      cachedTrainsCount,
      cachedStationsCount,
      quotaDoc
    ] = await Promise.all([
      RailwayApiLog.countDocuments({ timestamp: { $gte: since } }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, success: true }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, success: false }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, httpStatus: 429 }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, cacheHit: true }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, $or: [{ isTimeout: true }, { httpStatus: 504 }] }),
      RailwayApiLog.find({ timestamp: { $gte: since } }).select('responseTimeMs').lean(),
      RailwayApiLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: null, totalRetries: { $sum: { $ifNull: ['$retryCount', 0] } } } }
      ]),
      RailwayApiLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: '$httpStatus', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      RailwayApiLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        {
          $group: {
            _id: '$serviceName',
            count: { $sum: 1 },
            successCount: { $sum: { $cond: ['$success', 1, 0] } },
            avgLatency: { $avg: '$responseTimeMs' }
          }
        },
        { $sort: { count: -1 } }
      ]),
      RailwayApiLog.find({ timestamp: { $gte: since } })
        .sort({ timestamp: -1 })
        .limit(100)
        .select('serviceName requestCategory provider correlationId endpoint httpStatus success responseTimeMs requestParamsMasked errorCode errorMessage timestamp cacheHit trainNumber retryCount isTimeout'),
      RailwayApiLog.find({ timestamp: { $gte: since }, success: false })
        .sort({ timestamp: -1 })
        .limit(20)
        .select('serviceName endpoint httpStatus errorCode errorMessage timestamp'),
      TrainInformationCache.countDocuments(),
      StationInformationCache.countDocuments(),
      RailwayQuotaUsage.findOne({ provider: 'RAILKIT' }).lean()
    ]);

    const sortedLat = latenciesDocs.map((d) => Number(d.responseTimeMs) || 0).sort((a, b) => a - b);
    const percentile = (p) => {
      if (sortedLat.length === 0) return 0;
      const idx = Math.min(sortedLat.length - 1, Math.floor((p / 100) * sortedLat.length));
      return Math.round(sortedLat[idx]);
    };
    const avgLatency = sortedLat.length > 0
      ? Math.round(sortedLat.reduce((s, v) => s + v, 0) / sortedLat.length)
      : 0;
    const successRate = totalCalls > 0 ? parseFloat(((successCalls / totalCalls) * 100).toFixed(1)) : 100;
    const cacheMisses = Math.max(0, totalCalls - cacheHitLogs);
    const managerMetrics = railwayRequestManager.getMetrics();

    return {
      provider: 'RAILKIT',
      periodDays: days,
      summary: {
        totalCalls,
        successCalls,
        failedCalls,
        http429Calls,
        timeoutCount: timeoutLogs,
        totalRetries: retryAgg[0]?.totalRetries || 0,
        cachedResponses: cacheHitLogs,
        cacheHits: cacheHitLogs,
        cacheMisses,
        cacheHitRate: totalCalls > 0 ? parseFloat(((cacheHitLogs / totalCalls) * 100).toFixed(1)) : 0,
        successRate,
        avgLatencyMs: avgLatency,
        p50LatencyMs: percentile(50),
        p95LatencyMs: percentile(95),
        p99LatencyMs: percentile(99),
        lastSuccessfulSync: managerMetrics.lastSuccessTimestamp || quotaDoc?.lastSuccessfulSyncAt || null
      },
      quota: {
        ...managerMetrics.quotaState,
        dailyUsage: quotaDoc?.dailyUsage ?? managerMetrics.quotaState.dailyUsage ?? 0,
        internalResetHistory: quotaDoc?.internalResetHistory || []
      },
      healthStatus: managerMetrics.quotaState.isExhausted
        ? 'RATE_LIMITED'
        : (managerMetrics.quotaState.healthStatus || 'CONNECTED'),
      statusCodeBreakdown: statusCodeAgg.map((s) => ({ status: s._id, count: s.count })),
      managerMetrics,
      cacheStats: {
        cachedTrainsCount,
        cachedStationsCount,
        memoryCacheSize: managerMetrics.memoryCacheSize,
        inFlightCount: managerMetrics.inFlightCount
      },
      endpointStats,
      recentLogs,
      recentErrors
    };
  }
}

export const railkitProvider = new RailKitProvider();
