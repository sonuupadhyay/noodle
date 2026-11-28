import crypto from 'crypto';
import { logger } from '../../utils/logger.js';
import { RailwayApiLog } from '../../models/RailwayApiLog.js';
import { broadcastEvent } from '../../utils/socket.js';

/**
 * Centralized Railway Request Manager
 * Provides:
 * 1. In-flight request deduplication (promise sharing across concurrent callers)
 * 2. In-memory fast TTL caching layer (prevents hitting database/upstream unnecessarily)
 * 3. Circuit breaker & cooldown for HTTP 429 quota limits
 * 4. Upstream rate limiter & request queue spacing (min 1200ms between live calls)
 * 5. Comprehensive audit logging with cache hit/miss and apiCallCount metrics
 * 6. Real-time Socket.IO quota status broadcasts
 */
export class RailwayRequestManager {
  constructor() {
    this.memoryCache = new Map();
    this.inFlightRequests = new Map();
    this.lastUpstreamCallAt = 0;
    this.minCallIntervalMs = 1200; // Rate limit spacing between live upstream API calls
    this.queueChain = Promise.resolve();

    this.metrics = {
      totalRequests: 0,
      cacheHits: 0,
      upstreamCalls: 0,
      dedupedCalls: 0,
      rateLimitedCalls: 0,
      failedCalls: 0,
      lastSuccessTimestamp: null,
      last429Timestamp: null
    };

    this.quotaState = {
      isExhausted: false,
      lastExhaustedAt: null,
      cooldownMs: 3600000, // 1 hour cooldown when 429 occurs
      limit: 50,
      usage: 50,
      error: null
    };

    // Background cleanup of expired memory cache entries every 5 minutes
    this.cleanupTimer = setInterval(() => {
      this.purgeExpired();
    }, 5 * 60 * 1000);
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
  }

  /**
   * Check in-memory cache
   */
  getMemory(key) {
    if (!this.memoryCache.has(key)) return null;
    const entry = this.memoryCache.get(key);
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.data;
  }

  /**
   * Set in-memory cache with TTL
   */
  setMemory(key, data, ttlMs = 3600000) {
    this.memoryCache.set(key, {
      data,
      expiresAt: Date.now() + ttlMs,
      cachedAt: new Date().toISOString()
    });
  }

  /**
   * Clear expired memory cache items
   */
  purgeExpired() {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now > entry.expiresAt) {
        this.memoryCache.delete(key);
      }
    }
  }

  /**
   * Check if RailKit quota is currently throttled
   */
  isQuotaThrottled() {
    if (!this.quotaState.isExhausted) return false;
    if (!this.quotaState.lastExhaustedAt) return false;
    const elapsed = Date.now() - this.quotaState.lastExhaustedAt;
    if (elapsed < this.quotaState.cooldownMs) {
      return true;
    }
    // Cooldown elapsed, allow one half-open probe request to test if upstream quota restored
    return false;
  }

  /**
   * Record quota exhaustion
   */
  recordQuotaExhausted(errorMsg, limit = 50, usage = 50) {
    this.quotaState.isExhausted = true;
    this.quotaState.lastExhaustedAt = Date.now();
    this.quotaState.limit = limit;
    this.quotaState.usage = usage;
    this.quotaState.error = errorMsg;
    this.metrics.rateLimitedCalls++;
    this.metrics.last429Timestamp = new Date().toISOString();

    logger.warn(`[RailwayRequestManager] Circuit Breaker TRIPPED: ${errorMsg} (${usage}/${limit})`);

    // Broadcast real-time quota exhaustion across all connected frontends
    broadcastEvent('railway:quota_status', {
      isExhausted: true,
      limit,
      usage,
      error: errorMsg,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Record successful upstream call
   */
  recordSuccess() {
    this.quotaState.isExhausted = false;
    this.quotaState.error = null;
    this.metrics.lastSuccessTimestamp = new Date().toISOString();
  }

  /**
   * Manually reset quota state (Admin action or provider billing cycle renewal)
   */
  resetQuota(limit = 50, usage = 0) {
    this.quotaState.isExhausted = false;
    this.quotaState.lastExhaustedAt = null;
    this.quotaState.limit = limit;
    this.quotaState.usage = usage;
    this.quotaState.error = null;

    logger.info(`[RailwayRequestManager] Quota manually reset to ${usage}/${limit}`);
    broadcastEvent('railway:quota_status', {
      isExhausted: false,
      limit,
      usage,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Rate-limited upstream request scheduler (token spacing)
   */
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

  /**
   * Execute a railway request with:
   * - In-memory cache check
   * - In-flight promise sharing (concurrent deduplication)
   * - 429 quota circuit breaker & intelligent cached archive fallback
   * - Upstream rate limiting queue
   * - Controlled retries for transient errors
   * - Unified audit logging
   */
  async execute({
    cacheKey,
    ttlMs = 3600000,
    serviceName,
    endpoint,
    trainNumber = null,
    requestOrigin = 'API',
    requestParamsMasked = {},
    allowCache = true,
    fetchFn,
    fallbackFn = null
  }) {
    this.metrics.totalRequests++;
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();

    // 1. In-Memory Cache Check (Instant, 0 latency, 0 upstream cost)
    if (allowCache && cacheKey) {
      const inMem = this.getMemory(cacheKey);
      if (inMem !== null) {
        this.metrics.cacheHits++;
        const latency = Date.now() - startTime;
        await this.logCall({
          serviceName,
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

    // 2. In-Flight Request Sharing (Concurrent Deduplication)
    if (cacheKey && this.inFlightRequests.has(cacheKey)) {
      this.metrics.dedupedCalls++;
      logger.info(`[RailwayRequestManager] Coalescing concurrent request for key: ${cacheKey}`);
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
            source: fallbackRes.source || 'CACHED_ARCHIVE',
            notice: fallbackRes.notice || 'RailKit upstream API quota limit reached. Serving verified railway schedule from local archive.'
          };
        }
      }

      const latency = Date.now() - startTime;
      await this.logCall({
        serviceName,
        correlationId,
        endpoint,
        httpStatus: 429,
        responseTimeMs: latency,
        requestParamsMasked,
        success: false,
        errorCode: 'QUOTA_EXHAUSTED',
        errorMessage: this.quotaState.error || 'Usage limit exceeded for current billing cycle (50/50 requests)',
        cacheHit: false,
        trainNumber,
        requestOrigin,
        apiCallCount: 0
      });

      return {
        success: false,
        error: this.quotaState.error || 'Usage limit exceeded for current billing cycle (50/50 requests). Live data temporarily unavailable until quota renewal.',
        code: 'QUOTA_EXHAUSTED',
        isQuotaExhausted: true,
        quota: this.quotaState,
        trainNumber
      };
    }

    // 4. Create and Register In-Flight Promise
    const requestPromise = (async () => {
      try {
        this.metrics.upstreamCalls++;

        // Execute via rate-limited queue
        const result = await this.scheduleUpstreamCall(async () => {
          let lastErr = null;
          // Up to 2 attempts for transient 502/504 errors only
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              return await fetchFn();
            } catch (err) {
              lastErr = err;
              const isQuota = err.message?.includes('limit exceeded') || err.message?.includes('billing cycle') || err.message?.includes('Quota') || err.status === 429;
              if (isQuota) throw err; // Never retry on 429
              if (attempt === 0) await new Promise(r => setTimeout(r, 600));
            }
          }
          throw lastErr;
        });

        const latency = Date.now() - startTime;

        // Check if result indicates quota exhausted
        if (result && !result.success) {
          const errMsg = result.error || result.message || '';
          if (
            errMsg.includes('limit exceeded') ||
            errMsg.includes('billing cycle') ||
            errMsg.includes('Quota') ||
            (result.limit && result.usage >= result.limit)
          ) {
            this.recordQuotaExhausted(errMsg, result.limit || 50, result.usage || 50);
            await this.logCall({
              serviceName,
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
              apiCallCount: 1
            });

            if (typeof fallbackFn === 'function') {
              const fallbackRes = await fallbackFn();
              if (fallbackRes && fallbackRes.success) {
                return {
                  ...fallbackRes,
                  isCached: true,
                  isQuotaExhausted: true,
                  source: fallbackRes.source || 'CACHED_ARCHIVE',
                  notice: fallbackRes.notice || 'RailKit upstream API quota limit reached. Serving verified railway schedule from local archive.'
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
        }

        // Cache on success
        if (result?.success) {
          this.recordSuccess();
          if (allowCache && cacheKey) {
            this.setMemory(cacheKey, result, ttlMs);
          }
        }

        await this.logCall({
          serviceName,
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
          apiCallCount: 1
        });

        return result;
      } catch (err) {
        const latency = Date.now() - startTime;
        const isQuotaErr = err.message?.includes('limit exceeded') || err.message?.includes('billing cycle') || err.message?.includes('Quota') || err.status === 429;
        if (isQuotaErr) {
          this.recordQuotaExhausted(err.message);
        } else {
          this.metrics.failedCalls++;
        }

        await this.logCall({
          serviceName,
          correlationId,
          endpoint,
          httpStatus: isQuotaErr ? 429 : 500,
          responseTimeMs: latency,
          requestParamsMasked,
          success: false,
          errorCode: isQuotaErr ? 'QUOTA_EXHAUSTED' : (err.code || 'ERR'),
          errorMessage: err.message,
          cacheHit: false,
          trainNumber,
          requestOrigin,
          apiCallCount: 1
        });

        if (typeof fallbackFn === 'function') {
          const fallbackRes = await fallbackFn();
          if (fallbackRes && fallbackRes.success) {
            return {
              ...fallbackRes,
              isCached: true,
              isQuotaExhausted: isQuotaErr,
              source: fallbackRes.source || 'CACHED_ARCHIVE',
              notice: fallbackRes.notice || 'Serving verified railway information from local archive.'
            };
          }
        }

        return {
          success: false,
          error: err.message || 'Railway provider error.',
          code: isQuotaErr ? 'QUOTA_EXHAUSTED' : (err.code || 'PROVIDER_ERROR'),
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

  /**
   * Log an API request to MongoDB
   */
  async logCall({
    serviceName,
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
    apiCallCount = 1
  }) {
    try {
      await RailwayApiLog.create({
        serviceName,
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
        timestamp: new Date()
      });
    } catch (err) {
      logger.warn({ err }, 'Failed to save RailwayApiLog');
    }
  }

  /**
   * Comprehensive metrics summary for admin observability
   */
  getMetrics() {
    return {
      ...this.metrics,
      cacheHitRate: this.metrics.totalRequests > 0
        ? parseFloat(((this.metrics.cacheHits / this.metrics.totalRequests) * 100).toFixed(1))
        : 0,
      quotaState: {
        ...this.quotaState,
        remaining: Math.max(0, (this.quotaState.limit || 50) - (this.quotaState.usage || 50)),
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
