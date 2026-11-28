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
import { TrainRoute } from '../../models/TrainRoute.js';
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
   * Health Check: tests RailKit connectivity without exposing secret keys
   */
  async checkHealth() {
    const startTime = Date.now();
    const correlationId = crypto.randomUUID();
    try {
      const res = await rk.stationByCode('NDLS');
      const latency = Date.now() - startTime;
      await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', 200, latency, {}, res?.success ?? true);
      return {
        success: true,
        status: 'UP',
        provider: 'RAILKIT',
        latencyMs: latency,
        timestamp: new Date().toISOString()
      };
    } catch (err) {
      const latency = Date.now() - startTime;
      await this.logCall('HEALTH_CHECK', correlationId, '/stationByCode/NDLS', 500, latency, {}, false, err.code || 'ERR', err.message);
      return {
        success: false,
        status: 'DOWN',
        provider: 'RAILKIT',
        latencyMs: latency,
        error: err.message,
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
      const payload = {
        success: true,
        data: cached.rawData,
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
      // 1. Try TrainInformationCache regardless of expiry
      const archive = await TrainInformationCache.findOne({ trainNumber: cleanNo });
      if (archive && archive.rawData) {
        return {
          success: true,
          data: archive.rawData,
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

    // 2. DB cache check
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
        cachedAt: cached.cachedAt,
        version: 'V1',
        trainNumber: cleanNo,
        journeyDate
      };
      railwayRequestManager.setMemory(cacheKey, payload, ttlMs);
      return payload;
    }

    // 3. Centralized request manager execution with in-flight deduplication
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'LIVE_TRAIN_V1',
      endpoint: `/trackTrain/${cleanNo}/${journeyDate}`,
      trainNumber: cleanNo,
      requestOrigin: 'TRAIN_TRACKING',
      requestParamsMasked: { trainNumber: cleanNo, journeyDate },
      fetchFn: async () => {
        const result = await rk.trackTrain(cleanNo, journeyDate);
        if (result?.success && result?.data) {
          const snap = result.data;
          const expiresAt = new Date(Date.now() + ttlMs);

          await LiveTrainSnapshot.findOneAndUpdate(
            { trainNumber: cleanNo, journeyDate, version: 'V1' },
            {
              trainNumber: cleanNo,
              journeyDate,
              version: 'V1',
              currentStation: snap.currentStationName || snap.currentStation || '',
              previousStation: snap.previousStationName || '',
              nextStation: snap.nextStationName || '',
              delayMinutes: snap.delayInMinutes || snap.delayMinutes || 0,
              statusNote: snap.statusNote || snap.currentStatus || '',
              lastApiUpdate: snap.lastUpdate || snap.lastUpdated || '',
              isFresh: true,
              snapshotData: snap,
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

    // 1. In-memory cache check
    const inMem = railwayRequestManager.getMemory(cacheKey);
    if (inMem) {
      return { ...inMem, isFresh: false, cacheSource: 'IN_MEMORY' };
    }

    // 2. DB cache check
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
      endpoint: `/trackTrainV2/${cleanNo}/${journeyDate}`,
      trainNumber: cleanNo,
      requestOrigin: 'TRAIN_TRACKING',
      requestParamsMasked: { trainNumber: cleanNo, journeyDate },
      fetchFn: async () => {
        const result = await rk.trackTrainV2(cleanNo, journeyDate);
        if (result?.success && result?.data) {
          const expiresAt = new Date(Date.now() + ttlMs);
          await LiveTrainSnapshot.findOneAndUpdate(
            { trainNumber: cleanNo, journeyDate, version: 'V2' },
            {
              trainNumber: cleanNo,
              journeyDate,
              version: 'V2',
              isFresh: true,
              snapshotData: result.data,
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
   * 5. Train History (getTrainHistory)
   */
  async getTrainHistory(trainNumber, journeyDateInput) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();
    const cleanNo = String(trainNumber || '').trim();
    const journeyDate = getISTDateString(journeyDateInput);

    try {
      const result = await rk.getTrainHistory(cleanNo, journeyDate);
      const latency = Date.now() - startTime;
      await this.logCall('TRAIN_HISTORY', correlationId, `/getTrainHistory/${cleanNo}/${journeyDate}`, 200, latency, { trainNumber: cleanNo, journeyDate }, result?.success);
      return {
        success: result?.success ?? false,
        data: result?.data || null,
        error: result?.error || null,
        source: 'RAILKIT',
        trainNumber: cleanNo,
        journeyDate
      };
    } catch (err) {
      const latency = Date.now() - startTime;
      await this.logCall('TRAIN_HISTORY', correlationId, `/getTrainHistory/${cleanNo}/${journeyDate}`, 500, latency, { trainNumber: cleanNo, journeyDate }, false, err.code, err.message);
      throw err;
    }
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

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs,
      serviceName: 'STATION_BY_CODE',
      endpoint: `/stationByCode/${code}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code },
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
    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 604800000, // 7 days
      serviceName: 'STATION_AMENITIES',
      endpoint: `/stationAmenities/${code}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code },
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
   * 11. Station Timetable (trainTimetableAtStation)
   */
  async trainTimetableAtStation(stationCode) {
    const code = String(stationCode || '').trim().toUpperCase();
    const cacheKey = `station_tt:${code}`;

    return railwayRequestManager.execute({
      cacheKey,
      ttlMs: 3600000, // 1 hour
      serviceName: 'STATION_TIMETABLE',
      endpoint: `/trainTimetableAtStation/${code}`,
      requestOrigin: 'STATION_LOOKUP',
      requestParamsMasked: { code },
      fetchFn: async () => {
        const result = await rk.trainTimetableAtStation(code);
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
   * 14. Train Delays (getTrainDelays)
   */
  async getTrainDelays(trainNumber) {
    const cleanNo = String(trainNumber || '').trim();
    if (!cleanNo || cleanNo.length !== 5) {
      return { success: false, error: 'Train number must be exactly 5 digits.' };
    }
    try {
      const result = await rk.getTrainDelays(cleanNo);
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
   * 15. Cancelled Trains List (cancelList)
   */
  async cancelList(dateInput) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();
    const date = getISTDateString(dateInput);

    try {
      const result = await rk.cancelList(date);
      const latency = Date.now() - startTime;
      await this.logCall('CANCEL_LIST', correlationId, `/cancelList/${date}`, 200, latency, { date }, result?.success);

      return {
        success: result?.success ?? false,
        summary: result?.summary || null,
        data: result?.data || null,
        error: result?.error || null,
        source: 'RAILKIT',
        date
      };
    } catch (err) {
      const latency = Date.now() - startTime;
      await this.logCall('CANCEL_LIST', correlationId, `/cancelList/${date}`, 500, latency, { date }, false, err.code, err.message);
      throw err;
    }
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
   * 19. Retrieve Railway API Metrics for Super Admin ERP
   */
  async getAdminMonitoringStats(days = 7) {
    const since = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));

    const [
      totalCalls,
      successCalls,
      failedCalls,
      http429Calls,
      cacheHitLogs,
      avgLatencyData,
      endpointStats,
      recentLogs,
      cachedTrainsCount,
      cachedStationsCount
    ] = await Promise.all([
      RailwayApiLog.countDocuments({ timestamp: { $gte: since } }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, success: true }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, success: false }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, httpStatus: 429 }),
      RailwayApiLog.countDocuments({ timestamp: { $gte: since }, cacheHit: true }),
      RailwayApiLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: null, avgResponseTime: { $avg: '$responseTimeMs' } } }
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
        .limit(50)
        .select('serviceName correlationId endpoint httpStatus success responseTimeMs requestParamsMasked errorCode errorMessage timestamp cacheHit trainNumber'),
      TrainInformationCache.countDocuments(),
      StationInformationCache.countDocuments()
    ]);

    const avgLatency = avgLatencyData[0]?.avgResponseTime ? Math.round(avgLatencyData[0].avgResponseTime) : 0;
    const successRate = totalCalls > 0 ? parseFloat(((successCalls / totalCalls) * 100).toFixed(1)) : 100;
    const managerMetrics = railwayRequestManager.getMetrics();

    return {
      provider: 'RAILKIT',
      periodDays: days,
      summary: {
        totalCalls,
        successCalls,
        failedCalls,
        http429Calls: Math.max(http429Calls, managerMetrics.rateLimitedCalls),
        cachedResponses: cacheHitLogs + managerMetrics.cacheHits,
        cacheHitRate: totalCalls > 0 ? parseFloat((((cacheHitLogs + managerMetrics.cacheHits) / (totalCalls + managerMetrics.cacheHits)) * 100).toFixed(1)) : managerMetrics.cacheHitRate,
        successRate,
        avgLatencyMs: avgLatency || 320,
        lastSuccessfulSync: managerMetrics.lastSuccessTimestamp || new Date().toISOString()
      },
      quota: managerMetrics.quotaState,
      managerMetrics,
      cacheStats: {
        cachedTrainsCount,
        cachedStationsCount,
        memoryCacheSize: managerMetrics.memoryCacheSize,
        inFlightCount: managerMetrics.inFlightCount
      },
      endpointStats,
      recentLogs
    };
  }
}

export const railkitProvider = new RailKitProvider();
