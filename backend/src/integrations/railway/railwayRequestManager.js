import crypto from 'crypto';
import { logger } from '../../utils/logger.js';
import { RailwayApiLog } from '../../models/RailwayApiLog.js';
import { RailwayQuotaUsage } from '../../models/RailwayQuotaUsage.js';
import { broadcastEvent, getIO } from '../../utils/socket.js';

/**
 * Centralized Railway Request Manager
 * - Multi-tier memory cache + in-flight request deduplication
 * - Persistent MongoDB quota tracking & circuit breaker across server restarts
 * - Rate-limited request spacing + backoff for transient upstream errors (never retrying 429)
 * - Full API observability logging (without storing secrets or raw passenger PII)
 * - Real-time Socket.IO event broadcasts
 */
export class RailwayRequestManager {
  constructor() {
    this.memoryCache = new Map();
    this.inFlightRequests = new Map();
    this.lastUpstreamCallAt = 0;
    this.minCallIntervalMs = 1200;
    this.queueChain = Promise.resolve();
    this.hydrated = false;

    this.metrics = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      upstreamCalls: 0,
      dedupedCalls: 0,
      rateLimitedCalls: 0,
      failedCalls: 0,
      timeoutCount: 0,
      totalRetries: 0,
      lastSuccessTimestamp: null,
      last429Timestamp: null
    };

    this.quotaState = {
      isExhausted: false,
      lastExhaustedAt: null,
      cooldownMs: 3600000, // 1 hour cooldown before single controlled half-open probe
      limit: 50,
      usage: 0,
      dailyUsage: 0,
      healthStatus: 'CONNECTED',
      lastHealthCheckAt: null,
      lastLatencyMs: 0,
      error: null
    };

    this.cleanupTimer = setInterval(() => {
      this.purgeExpired();
    }, 5 * 60 * 1000);
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
  }

  getBillingPeriodKey() {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  getTodayDateKey() {
    return new Date().toISOString().slice(0, 10);
  }

  async ensureHydrated() {
    if (this.hydrated) return;
    try {
      const doc = await RailwayQuotaUsage.findOne({ provider: 'RAILKIT' }).lean();
      if (doc) {
        const currentPeriod = this.getBillingPeriodKey();
        const samePeriod = !doc.billingPeriodKey || doc.billingPeriodKey === currentPeriod;
        this.quotaState.limit = doc.monthlyLimit || 50;
        this.quotaState.usage = samePeriod ? (doc.monthlyUsage || 0) : 0;
        this.quotaState.dailyUsage = doc.dailyResetDate === this.getTodayDateKey() ? (doc.dailyUsage || 0) : 0;
        this.quotaState.isExhausted = samePeriod ? Boolean(doc.isExhausted) : false;
        this.quotaState.lastExhaustedAt = doc.lastExhaustedAt ? new Date(doc.lastExhaustedAt).getTime() : null;
        this.quotaState.cooldownMs = doc.cooldownMs || 3600000;
        this.quotaState.healthStatus = doc.healthStatus || (this.quotaState.isExhausted ? 'RATE_LIMITED' : 'CONNECTED');
        this.quotaState.lastHealthCheckAt = doc.lastHealthCheckAt ? new Date(doc.lastHealthCheckAt).toISOString() : null;
        this.quotaState.lastLatencyMs = doc.lastLatencyMs || 0;
        this.quotaState.error = doc.lastError || null;
        if (doc.lastSuccessfulSyncAt) {
          this.metrics.lastSuccessTimestamp = new Date(doc.lastSuccessfulSyncAt).toISOString();
        }
      }
      this.hydrated = true;
    } catch {
      // Non-fatal if DB not yet connected during import
    }
  }

  async persistQuotaDoc(extraUpdates = {}) {
    try {
      const todayKey = this.getTodayDateKey();
      const periodKey = this.getBillingPeriodKey();
      await RailwayQuotaUsage.findOneAndUpdate(
        { provider: 'RAILKIT' },
        {
          $set: {
            provider: 'RAILKIT',
            monthlyLimit: this.quotaState.limit,
            monthlyUsage: this.quotaState.usage,
            dailyUsage: this.quotaState.dailyUsage,
            dailyResetDate: todayKey,
            isExhausted: this.quotaState.isExhausted,
            lastExhaustedAt: this.quotaState.lastExhaustedAt ? new Date(this.quotaState.lastExhaustedAt) : null,
            cooldownMs: this.quotaState.cooldownMs,
            healthStatus: this.quotaState.healthStatus,
            lastHealthCheckAt: this.quotaState.lastHealthCheckAt ? new Date(this.quotaState.lastHealthCheckAt) : null,
            lastLatencyMs: this.quotaState.lastLatencyMs,
            lastError: this.quotaState.error || '',
            lastSuccessfulSyncAt: this.metrics.lastSuccessTimestamp ? new Date(this.metrics.lastSuccessTimestamp) : null,
            billingPeriodKey: periodKey,
            ...extraUpdates
          }
        },
        { upsert: true, new: true }
      );
    } catch {
      // Ignore persistence warning during shutdown
    }
  }

  emitQuotaAndHealth() {
    const payload = {
      isExhausted: this.quotaState.isExhausted,
      limit: this.quotaState.limit,
      usage: this.quotaState.usage,
      dailyUsage: this.quotaState.dailyUsage,
      healthStatus: this.quotaState.healthStatus,
      lastLatencyMs: this.quotaState.lastLatencyMs,
      lastHealthCheckAt: this.quotaState.lastHealthCheckAt,
      error: this.quotaState.error,
      timestamp: new Date().toISOString()
    };
    const io = getIO();
    if (io) {
      io.to('super_admin_room').emit('railway:api:quota', payload);
      io.to('super_admin_room').emit('railway:api:health', payload);
    }
    broadcastEvent('railway:quota_status', payload);
    broadcastEvent('railway:api:quota', payload);
    broadcastEvent('railway:api:health', payload);
  }

  getMemory(key) {
    if (!this.memoryCache.has(key)) return null;
    const entry = this.memoryCache.get(key);
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.data;
  }

  setMemory(key, data, ttlMs = 3600000) {
    this.memoryCache.set(key, {
      data,
      expiresAt: Date.now() + ttlMs,
      cachedAt: new Date().toISOString()
    });
  }

  purgeExpired() {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now > entry.expiresAt) {
        this.memoryCache.delete(key);
      }
    }
  }

  isQuotaThrottled() {
    if (!this.quotaState.isExhausted) return false;
    if (!this.quotaState.lastExhaustedAt) return true;
    const elapsed = Date.now() - this.quotaState.lastExhaustedAt;
    return elapsed < this.quotaState.cooldownMs;
  }

  async recordQuotaExhausted(errorMsg, limit = 50, usage = 50) {
    await this.ensureHydrated();
    this.quotaState.isExhausted = true;
    this.quotaState.lastExhaustedAt = Date.now();
    this.quotaState.limit = limit;
    this.quotaState.usage = Math.max(this.quotaState.usage, usage);
    this.quotaState.healthStatus = 'RATE_LIMITED';
    this.quotaState.lastHealthCheckAt = new Date().toISOString();
    this.quotaState.error = errorMsg;
    this.metrics.rateLimitedCalls++;
    this.metrics.last429Timestamp = new Date().toISOString();

    logger.warn(`[RailwayRequestManager] Circuit Breaker TRIPPED: ${errorMsg} (${this.quotaState.usage}/${limit})`);
    await this.persistQuotaDoc();
    this.emitQuotaAndHealth();
  }

  async recordProviderHealth(healthStatus, latencyMs = 0, errorMsg = null) {
    await this.ensureHydrated();
    this.quotaState.healthStatus = healthStatus;
    this.quotaState.lastLatencyMs = latencyMs;
    this.quotaState.lastHealthCheckAt = new Date().toISOString();
    this.quotaState.error = errorMsg;
    if (healthStatus === 'CONNECTED') {
      this.quotaState.isExhausted = false;
      this.metrics.lastSuccessTimestamp = new Date().toISOString();
    } else if (healthStatus === 'RATE_LIMITED') {
      this.quotaState.isExhausted = true;
      this.quotaState.lastExhaustedAt = this.quotaState.lastExhaustedAt || Date.now();
    }
    await this.persistQuotaDoc();
    this.emitQuotaAndHealth();
  }

  async recordSuccess(latencyMs = 0) {
    await this.ensureHydrated();
    this.quotaState.isExhausted = false;
    this.quotaState.error = null;
    this.quotaState.healthStatus = 'CONNECTED';
    this.quotaState.lastLatencyMs = latencyMs;
    this.quotaState.lastHealthCheckAt = new Date().toISOString();
    this.quotaState.usage = Math.min(this.quotaState.limit || 50, (this.quotaState.usage || 0) + 1);
    this.quotaState.dailyUsage = (this.quotaState.dailyUsage || 0) + 1;
    this.metrics.lastSuccessTimestamp = new Date().toISOString();
    await this.persistQuotaDoc();
    this.emitQuotaAndHealth();
  }

  /**
   * Controlled Internal Breaker Reset & Probe (Does NOT fabricate external billing quota renewal)
   */
  async resetInternalBreaker({ adminUser = null, probeStatus = 'HALF_OPEN_PROBE' } = {}) {
    await this.ensureHydrated();
    this.quotaState.isExhausted = false;
    this.quotaState.lastExhaustedAt = null;
    this.quotaState.error = null;
    this.quotaState.healthStatus = 'DEGRADED';

    await this.persistQuotaDoc({
      $push: undefined
    });
    try {
      await RailwayQuotaUsage.updateOne(
        { provider: 'RAILKIT' },
        {
          $push: {
            internalResetHistory: {
              $each: [{
                resetAt: new Date(),
                adminId: adminUser?._id || null,
                adminName: adminUser?.name || 'Super Admin',
                probeStatus
              }],
              $slice: -25
            }
          }
        }
      );
    } catch {}

    logger.info(`[RailwayRequestManager] Internal circuit breaker reset by ${adminUser?.name || 'Admin'} (probe required).`);
    this.emitQuotaAndHealth();
  }

  // Backward-compatible wrapper
  async resetQuota(limit = 50, usage = 0) {
    await this.resetInternalBreaker({ probeStatus: `INTERNAL_RESET (${usage}/${limit})` });
  }

  async scheduleUpstreamCall(fn) {
    return new Promise((resolve, reject) => {
      this.queueChain = this.queueChain.then(async () => {
        const now = Date.now();
        const timeSinceLast = now - this.lastUpstreamCallAt;
        if (timeSinceLast < this.minCallIntervalMs) {
          const waitMs = this.minCallIntervalMs - timeSinceLast;
          await new Promise(r => setTimeout(r, waitMs));
        }
        this.lastUpstreamCallAt = Date.now();
        try {
          const res = await fn();
          resolve(res);
        } catch (err) {
          reject(err);
        }
      });
    });
  }

  async execute({
    cacheKey,
    ttlMs = 3600000,
    serviceName,
    requestCategory = null,
    endpoint,
    trainNumber = null,
    requestOrigin = 'API',
    requestParamsMasked = {},
    allowCache = true,
    fetchFn,
    fallbackFn = null
  }) {
    await this.ensureHydrated();
    this.metrics.totalRequests++;
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();
    const resolvedCategory = requestCategory || serviceName || 'GENERAL';

    // 1. In-Memory Cache Check
    if (allowCache && cacheKey) {
      const inMem = this.getMemory(cacheKey);
      if (inMem !== null) {
        this.metrics.cacheHits++;
        const latency = Date.now() - startTime;
        await this.logCall({
          serviceName,
          requestCategory: resolvedCategory,
          correlationId,
          endpoint,
          httpStatus: 200,
          responseTimeMs: latency,
          requestParamsMasked,
          success: true,
          cacheHit: true,
          trainNumber,
          requestOrigin,
          apiCallCount: 0
        });
        return {
          ...inMem,
          isCached: true,
          cacheSource: 'IN_MEMORY'
        };
      }
    }

    this.metrics.cacheMisses++;

    // 2. Concurrent In-Flight Request Sharing
    if (cacheKey && this.inFlightRequests.has(cacheKey)) {
      this.metrics.dedupedCalls++;
      return this.inFlightRequests.get(cacheKey);
    }

    // 3. Quota Throttled Circuit Breaker Check
    if (this.isQuotaThrottled()) {
      if (typeof fallbackFn === 'function') {
        const fallbackRes = await fallbackFn();
        if (fallbackRes && fallbackRes.success) {
          this.metrics.cacheHits++;
          const latency = Date.now() - startTime;
          await this.logCall({
            serviceName,
            requestCategory: resolvedCategory,
            correlationId,
            endpoint,
            httpStatus: 200,
            responseTimeMs: latency,
            requestParamsMasked,
            success: true,
            cacheHit: true,
            trainNumber,
            requestOrigin,
            apiCallCount: 0
          });
          return {
            ...fallbackRes,
            isCached: true,
            isQuotaExhausted: true,
            isStale: Boolean(fallbackRes.isStale ?? true),
            quota: this.quotaState,
            source: fallbackRes.source || 'CACHED_ARCHIVE',
            notice: fallbackRes.notice || 'RailKit upstream API quota reached. Serving verified data from local archive.'
          };
        }
      }

      const latency = Date.now() - startTime;
      await this.logCall({
        serviceName,
        requestCategory: resolvedCategory,
        correlationId,
        endpoint,
        httpStatus: 429,
        responseTimeMs: latency,
        requestParamsMasked,
        success: false,
        errorCode: 'QUOTA_EXHAUSTED',
        errorMessage: this.quotaState.error || 'Usage limit exceeded for current billing cycle',
        cacheHit: false,
        trainNumber,
        requestOrigin,
        apiCallCount: 0
      });

      return {
        success: false,
        error: this.quotaState.error || 'Usage limit exceeded for current billing cycle. External calls are paused until quota renewal.',
        code: 'QUOTA_EXHAUSTED',
        isQuotaExhausted: true,
        quota: this.quotaState,
        trainNumber
      };
    }

    // 4. Register In-Flight Request
    const requestPromise = (async () => {
      let retriesUsed = 0;
      try {
        this.metrics.upstreamCalls++;

        const result = await this.scheduleUpstreamCall(async () => {
          let lastErr = null;
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              return await fetchFn();
            } catch (err) {
              lastErr = err;
              const isQuota = err.message?.includes('limit exceeded') || err.message?.includes('billing cycle') || err.message?.includes('Quota') || err.status === 429;
              if (isQuota) throw err; // Never retry HTTP 429
              if (attempt === 0) {
                retriesUsed = 1;
                this.metrics.totalRetries++;
                const jitter = Math.floor(Math.random() * 350);
                await new Promise(r => setTimeout(r, 600 + jitter));
              }
            }
          }
          throw lastErr;
        });

        const latency = Date.now() - startTime;

        if (result && !result.success) {
          const errMsg = result.error || result.message || '';
          const isQuota =
            errMsg.includes('limit exceeded') ||
            errMsg.includes('billing cycle') ||
            errMsg.includes('Quota') ||
            (result.limit && result.usage >= result.limit);

          if (isQuota) {
            await this.recordQuotaExhausted(errMsg, result.limit || 50, result.usage || 50);
            await this.logCall({
              serviceName,
              requestCategory: resolvedCategory,
              correlationId,
              endpoint,
              httpStatus: 429,
              responseTimeMs: latency,
              requestParamsMasked,
              success: false,
              errorCode: 'QUOTA_EXHAUSTED',
              errorMessage: errMsg,
              cacheHit: false,
              trainNumber,
              requestOrigin,
              apiCallCount: 1,
              retryCount: retriesUsed
            });

            if (typeof fallbackFn === 'function') {
              const fallbackRes = await fallbackFn();
              if (fallbackRes && fallbackRes.success) {
                return {
                  ...fallbackRes,
                  isCached: true,
                  isQuotaExhausted: true,
                  isStale: Boolean(fallbackRes.isStale ?? true),
                  quota: this.quotaState,
                  source: fallbackRes.source || 'CACHED_ARCHIVE',
                  notice: fallbackRes.notice || 'RailKit upstream API quota reached. Serving verified cached information.'
                };
              }
            }

            return {
              success: false,
              error: errMsg,
              code: 'QUOTA_EXHAUSTED',
              isQuotaExhausted: true,
              quota: this.quotaState,
              trainNumber
            };
          }

          if (errMsg.includes('Unauthorized') || errMsg.includes('Invalid API key')) {
            await this.recordProviderHealth('AUTH_ERROR', latency, errMsg);
          }
        }

        if (result?.success) {
          await this.recordSuccess(latency);
          if (allowCache && cacheKey) {
            this.setMemory(cacheKey, result, ttlMs);
          }
        }

        await this.logCall({
          serviceName,
          requestCategory: resolvedCategory,
          correlationId,
          endpoint,
          httpStatus: result?.success ? 200 : 404,
          responseTimeMs: latency,
          requestParamsMasked,
          success: result?.success ?? false,
          errorCode: result?.code || null,
          errorMessage: result?.error || null,
          cacheHit: false,
          trainNumber,
          requestOrigin,
          apiCallCount: 1,
          retryCount: retriesUsed
        });

        return result;
      } catch (err) {
        const latency = Date.now() - startTime;
        const msg = err.message || '';
        const isQuotaErr = msg.includes('limit exceeded') || msg.includes('billing cycle') || msg.includes('Quota') || err.status === 429;
        const isTimeoutErr = msg.includes('timeout') || msg.includes('ETIMEDOUT') || err.code === 'ECONNABORTED';
        const isAuthErr = msg.includes('Unauthorized') || msg.includes('Invalid API key') || err.status === 401;

        if (isTimeoutErr) this.metrics.timeoutCount++;
        if (isQuotaErr) {
          await this.recordQuotaExhausted(msg);
        } else if (isAuthErr) {
          await this.recordProviderHealth('AUTH_ERROR', latency, msg);
        } else {
          this.metrics.failedCalls++;
          await this.recordProviderHealth('DEGRADED', latency, msg);
        }

        await this.logCall({
          serviceName,
          requestCategory: resolvedCategory,
          correlationId,
          endpoint,
          httpStatus: isQuotaErr ? 429 : (isTimeoutErr ? 504 : (isAuthErr ? 401 : 500)),
          responseTimeMs: latency,
          requestParamsMasked,
          success: false,
          errorCode: isQuotaErr ? 'QUOTA_EXHAUSTED' : (isTimeoutErr ? 'TIMEOUT' : (err.code || 'ERR')),
          errorMessage: msg,
          cacheHit: false,
          trainNumber,
          requestOrigin,
          apiCallCount: 1,
          retryCount: retriesUsed,
          isTimeout: isTimeoutErr
        });

        if (typeof fallbackFn === 'function') {
          const fallbackRes = await fallbackFn();
          if (fallbackRes && fallbackRes.success) {
            return {
              ...fallbackRes,
              isCached: true,
              isQuotaExhausted: isQuotaErr,
              isStale: true,
              quota: this.quotaState,
              source: fallbackRes.source || 'CACHED_ARCHIVE',
              notice: fallbackRes.notice || 'Serving verified railway information from local archive due to upstream error.'
            };
          }
        }

        return {
          success: false,
          error: msg || 'Railway provider error.',
          code: isQuotaErr ? 'QUOTA_EXHAUSTED' : (isTimeoutErr ? 'NETWORK_TIMEOUT' : (err.code || 'PROVIDER_ERROR')),
          isQuotaExhausted: isQuotaErr,
          quota: this.quotaState,
          trainNumber
        };
      } finally {
        if (cacheKey) {
          this.inFlightRequests.delete(cacheKey);
        }
      }
    })();

    if (cacheKey) {
      this.inFlightRequests.set(cacheKey, requestPromise);
    }

    return requestPromise;
  }

  async logCall({
    serviceName,
    requestCategory = 'GENERAL',
    correlationId,
    endpoint,
    httpStatus,
    responseTimeMs,
    requestParamsMasked = {},
    success = true,
    errorCode = null,
    errorMessage = null,
    cacheHit = false,
    trainNumber = null,
    requestOrigin = 'API',
    apiCallCount = 1,
    retryCount = 0,
    isTimeout = false
  }) {
    try {
      await RailwayApiLog.create({
        serviceName,
        requestCategory,
        correlationId,
        provider: 'RAILKIT',
        isMock: false,
        endpoint,
        httpStatus,
        responseTimeMs,
        success,
        requestParamsMasked,
        errorCode,
        errorMessage,
        cacheHit,
        trainNumber: trainNumber ? String(trainNumber) : null,
        requestOrigin,
        apiCallCount,
        retryCount,
        isTimeout,
        timestamp: new Date()
      });
    } catch (err) {
      logger.warn({ err }, 'Failed to save RailwayApiLog');
    }
  }

  getMetrics() {
    return {
      ...this.metrics,
      cacheHitRate: this.metrics.totalRequests > 0
        ? parseFloat(((this.metrics.cacheHits / this.metrics.totalRequests) * 100).toFixed(1))
        : 0,
      quotaState: {
        ...this.quotaState,
        remaining: Math.max(0, (this.quotaState.limit || 50) - (this.quotaState.usage || 0)),
        cooldownRemainingMs: this.quotaState.isExhausted && this.quotaState.lastExhaustedAt
          ? Math.max(0, this.quotaState.cooldownMs - (Date.now() - this.quotaState.lastExhaustedAt))
          : 0
      },
      inFlightCount: this.inFlightRequests.size,
      memoryCacheSize: this.memoryCache.size
    };
  }
}

export const railwayRequestManager = new RailwayRequestManager();
