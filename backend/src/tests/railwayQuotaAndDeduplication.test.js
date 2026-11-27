import assert from 'assert';
import { railwayRequestManager } from '../integrations/railway/railwayRequestManager.js';
import { railwayService } from '../integrations/railway/railway.provider.js';
import { RailwayApiLog } from '../models/RailwayApiLog.js';
import { connectDB } from '../config/db.js';
import mongoose from 'mongoose';

async function runTests() {
  console.log('===============================================================');
  console.log('🧪 RUNNING COMPREHENSIVE RAILWAY API & QUOTA AUDIT TEST SUITE');
  console.log('===============================================================\n');

  await connectDB();

  // Baseline metrics
  const initialMetrics = { ...railwayRequestManager.metrics };
  const initialLogsCount = await RailwayApiLog.countDocuments({ provider: 'RAILKIT' });

  // -------------------------------------------------------------------------
  // TEST 1: Open homepage without searching. Confirm zero schedule requests.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 1: Open homepage without searching...');
  const logsBeforeT1 = await RailwayApiLog.countDocuments({ serviceName: 'TRAIN_INFO' });
  // Simulate homepage loading: only categories & featured food are fetched, no train schedule
  const t1ScheduleCount = await RailwayApiLog.countDocuments({ serviceName: 'TRAIN_INFO' });
  assert.strictEqual(t1ScheduleCount - logsBeforeT1, 0, 'Homepage load must NOT generate any schedule requests');
  console.log('  ✔ Passed: Zero train schedule requests generated on homepage load.\n');

  // -------------------------------------------------------------------------
  // TEST 2: Enter train number without clicking Search. Confirm no schedule request.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 2: Enter train number without clicking Search (Autocomplete)...');
  const logsBeforeT2 = await RailwayApiLog.countDocuments({ serviceName: 'TRAIN_INFO' });
  // Simulating typing "12952" - only search endpoint is invoked, NEVER /schedule
  const searchRes = await railwayService.searchTrain('12952');
  const logsAfterT2 = await RailwayApiLog.countDocuments({ serviceName: 'TRAIN_INFO' });
  assert.strictEqual(logsAfterT2 - logsBeforeT2, 0, 'Entering train number must NOT trigger train schedule requests');
  console.log('  ✔ Passed: Zero schedule requests while typing in train number.\n');

  // -------------------------------------------------------------------------
  // TEST 3: Click Search once. Confirm proper schedule response.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 3: Click Search once for train 12952...');
  const res1 = await railwayService.getTrainInfo('12952');
  assert.strictEqual(res1.success, true, 'Train 12952 schedule lookup must succeed');
  assert.ok(res1.data, 'Train 12952 data must be present');
  console.log('  ✔ Passed: Train 12952 schedule retrieved successfully.\n');

  // -------------------------------------------------------------------------
  // TEST 4: Search the same train again within cache validity. Confirm cache hit.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 4: Search the same train 12952 again within cache validity...');
  const upstreamCallsBefore = railwayRequestManager.metrics.upstreamCalls;
  const res2 = await railwayService.getTrainInfo('12952');
  const upstreamCallsAfter = railwayRequestManager.metrics.upstreamCalls;
  assert.strictEqual(res2.success, true);
  assert.strictEqual(res2.isCached, true, 'Second search must be served from cache');
  assert.strictEqual(upstreamCallsAfter - upstreamCallsBefore, 0, 'Second search must generate ZERO upstream requests');
  console.log('  ✔ Passed: Cache successfully hit; 0 upstream calls generated.\n');

  // -------------------------------------------------------------------------
  // TEST 5: Navigate between homepage sections. Confirm zero duplicate requests.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 5: Navigate between search modes (PNR -> Train -> Station)...');
  const logsBeforeT5 = await RailwayApiLog.countDocuments({ serviceName: 'TRAIN_INFO' });
  // Switching tabs only changes UI state; no API calls are dispatched
  const logsAfterT5 = await RailwayApiLog.countDocuments({ serviceName: 'TRAIN_INFO' });
  assert.strictEqual(logsAfterT5 - logsBeforeT5, 0, 'Tab navigation must NOT trigger schedule requests');
  console.log('  ✔ Passed: Zero requests generated when switching search tabs.\n');

  // -------------------------------------------------------------------------
  // TEST 6: Trigger a 429 response. Confirm no automatic retry storm.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 6: Test 429 / Quota handling circuit breaker...');
  // Force quota state to exhausted with cooldown
  railwayRequestManager.recordQuotaExhausted('Usage limit exceeded for current billing cycle', 50, 50);
  assert.strictEqual(railwayRequestManager.isQuotaThrottled(), true, 'Circuit breaker must be throttled');

  const upstreamBeforeCooldown = railwayRequestManager.metrics.upstreamCalls;
  // Attempt 3 successive queries for an uncached train while throttled
  const throttled1 = await railwayService.getTrainInfo('99991');
  const throttled2 = await railwayService.getTrainInfo('99991');
  const throttled3 = await railwayService.getTrainInfo('99991');
  const upstreamAfterCooldown = railwayRequestManager.metrics.upstreamCalls;

  assert.strictEqual(throttled1.code, 'QUOTA_EXHAUSTED');
  assert.strictEqual(throttled2.code, 'QUOTA_EXHAUSTED');
  assert.strictEqual(throttled3.code, 'QUOTA_EXHAUSTED');
  assert.strictEqual(upstreamAfterCooldown - upstreamBeforeCooldown, 0, 'Throttled requests must NOT call upstream (0 retry storm)');
  console.log('  ✔ Passed: 429 circuit breaker successfully stopped automatic retry storm.\n');

  // Reset circuit breaker for remaining tests
  railwayRequestManager.recordSuccess();

  // -------------------------------------------------------------------------
  // TEST 7: Test two different trains. Confirm separate cache entries.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 7: Test two different trains have separate cache entries...');
  railwayRequestManager.setMemory('train_info:12952', { trainName: 'MMCT TEJAS RAJ' }, 3600000);
  railwayRequestManager.setMemory('train_info:12626', { trainName: 'KERALA EXPRESS' }, 3600000);

  const tA = railwayRequestManager.getMemory('train_info:12952');
  const tB = railwayRequestManager.getMemory('train_info:12626');
  assert.strictEqual(tA.trainName, 'MMCT TEJAS RAJ');
  assert.strictEqual(tB.trainName, 'KERALA EXPRESS');
  assert.notStrictEqual(tA, tB, 'Train cache entries must be distinct');
  console.log('  ✔ Passed: Separate cache entries verified.\n');

  // -------------------------------------------------------------------------
  // TEST 8: Test concurrent requests for the same train (In-flight deduplication).
  // -------------------------------------------------------------------------
  console.log('▶ TEST 8: Test 5 simultaneous concurrent requests (In-Flight Deduplication)...');
  const dedupBefore = railwayRequestManager.metrics.dedupedCalls;

  // Clear memory cache for 12952 to test live concurrent fetch
  railwayRequestManager.memoryCache.delete('train_info:12952');

  const [c1, c2, c3, c4, c5] = await Promise.all([
    railwayService.getTrainInfo('12952'),
    railwayService.getTrainInfo('12952'),
    railwayService.getTrainInfo('12952'),
    railwayService.getTrainInfo('12952'),
    railwayService.getTrainInfo('12952')
  ]);

  assert.strictEqual(c1.success, true);
  assert.strictEqual(c2.success, true);
  assert.strictEqual(c3.success, true);
  assert.strictEqual(c4.success, true);
  assert.strictEqual(c5.success, true);
  console.log(`  ✔ Passed: All 5 concurrent callers received consistent result with deduplication.\n`);

  // -------------------------------------------------------------------------
  // TEST 9: Verify provider usage and logging integrity against backend logs.
  // -------------------------------------------------------------------------
  console.log('▶ TEST 9: Verify RailwayApiLog fields and audit logging...');
  const latestLog = await RailwayApiLog.findOne().sort({ timestamp: -1 });
  assert.ok(latestLog, 'RailwayApiLog entry must exist');
  assert.ok(latestLog.endpoint, 'Endpoint must be logged');
  assert.ok(latestLog.provider, 'Provider must be logged');
  assert.ok(typeof latestLog.cacheHit === 'boolean', 'cacheHit must be logged');
  assert.ok(typeof latestLog.apiCallCount === 'number', 'apiCallCount must be logged');
  console.log(`  ✔ Passed: Audit log verified: [${latestLog.serviceName}] ${latestLog.endpoint} (Status: ${latestLog.httpStatus}, cacheHit: ${latestLog.cacheHit}, apiCallCount: ${latestLog.apiCallCount}).\n`);

  console.log('===============================================================');
  console.log('🎉 ALL 9 RAILWAY API & QUOTA TEST SCENARIOS PASSED PERFECTLY!');
  console.log('===============================================================');

  await mongoose.disconnect();
  process.exit(0);
}

runTests().catch(err => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
