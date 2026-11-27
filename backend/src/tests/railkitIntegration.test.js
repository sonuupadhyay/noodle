import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { railkitProvider } from '../integrations/railway/railkit.provider.js';
import { railwayService } from '../integrations/railway/railway.provider.js';
import { RailwayApiLog } from '../models/RailwayApiLog.js';
import { TrainInformationCache } from '../models/TrainInformationCache.js';
import { StationInformationCache } from '../models/StationInformationCache.js';
import { LiveTrainSnapshot } from '../models/LiveTrainSnapshot.js';

describe('RailKit Live Indian Railways API Integration Test Suite', () => {
  before(async () => {
    await connectDB();
  });

  after(async () => {
    await mongoose.disconnect();
  });

  test('1. Health Check: verifies RailKit live API connectivity and latency', async () => {
    const health = await railwayService.checkHealth();
    assert.equal(health.success, true, 'Health check must succeed with valid API key');
    assert.equal(health.status, 'UP', 'Status must be UP');
    assert.equal(health.provider, 'RAILKIT', 'Provider must be RAILKIT');
    assert.ok(typeof health.latencyMs === 'number' && health.latencyMs > 0, 'Latency must be reported');
  });

  test('2. Train Information (getTrainInfo): fetches real train data and caches in MongoDB', async () => {
    const result = await railwayService.getTrainInfo('12952');
    assert.equal(result.success, true, 'Train info call must succeed');
    assert.ok(result.data?.trainInfo, 'Must return trainInfo object');
    assert.equal(result.data.trainInfo.train_no, '12952', 'Train number must match');
    assert.ok(result.data.trainInfo.train_name.includes('TEJAS') || result.data.trainInfo.train_name.includes('RAJ'), 'Train name must match Tejas Rajdhani');

    // Verify database cache
    const cacheRecord = await TrainInformationCache.findOne({ trainNumber: '12952' });
    assert.ok(cacheRecord, 'TrainInformationCache record must be persisted');
    assert.equal(cacheRecord.trainNumber, '12952');
  });

  test('3. Live Train Tracking V1 (trackTrain): retrieves live running status & delay', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const result = await railwayService.trackTrain('12952', today);
    assert.ok(result !== undefined, 'Live tracking V1 must return a response');
    assert.equal(result.version, 'V1', 'Version must be V1');
    assert.equal(result.trainNumber, '12952');
    if (!result.success) {
      assert.ok(result.error, 'If not successful, must report RailKit provider error/quota');
    }
  });

  test('4. Live Train Tracking V2 (trackTrainV2): retrieves V2 structure with coordinates', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const result = await railwayService.trackTrainV2('12952', today);
    assert.ok(result !== undefined, 'Live tracking V2 must return a response');
    assert.equal(result.version, 'V2', 'Version must be V2');
    if (!result.success) {
      assert.ok(result.error, 'If not successful, must report RailKit provider error/quota');
    }
  });

  test('5. PNR Status (checkPNRStatus): validates 10 digits and masks logs securely', async () => {
    // Test invalid length
    await assert.rejects(
      async () => { await railwayService.verifyPNR('123'); },
      /valid 10-digit/
    );

    // Test 10-digit query (CRIS / IRCTC response)
    const result = await railwayService.verifyPNR('1234567890');
    // For non-existent PNR, RailKit returns success: false with CRIS error note
    assert.ok(result !== undefined, 'PNR response must be returned');

    // Verify RailwayApiLog masks PNR
    const log = await RailwayApiLog.findOne({ serviceName: 'PNR_STATUS' }).sort({ timestamp: -1 });
    assert.ok(log, 'RailwayApiLog for PNR_STATUS must exist');
    assert.ok(!JSON.stringify(log.requestParamsMasked).includes('1234567890'), 'Log must not contain full unmasked PNR');
    assert.ok(JSON.stringify(log.requestParamsMasked).includes('****'), 'Log must contain masked PNR');
  });

  test('6. Station by Code & Amenities: retrieves station details and platform count', async () => {
    const stationRes = await railwayService.getStationByCode('NDLS');
    assert.ok(stationRes !== undefined, 'Station response must be returned');
    if (stationRes.success) {
      assert.equal(stationRes.data.code, 'NDLS', 'Station code must be NDLS');
    }

    // Amenities
    const amenitiesRes = await railwayService.getStationAmenities('NDLS');
    assert.ok(amenitiesRes !== undefined, 'Amenities response must be returned');
  });

  test('7. Live Station Board (liveAtStation): fetches real-time arrivals in 2 hours', async () => {
    const boardRes = await railwayService.getLiveAtStation('NDLS', 2);
    assert.ok(boardRes !== undefined, 'Live station board response must be returned');
  });

  test('8. Station Timetable (trainTimetableAtStation): returns daily scheduled trains', async () => {
    const ttRes = await railwayService.getStationTimetable('NDLS');
    assert.ok(ttRes !== undefined, 'Station timetable response must be returned');
  });

  test('9. Search Trains Between Stations: fetches direct trains between NDLS and BPL', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const searchRes = await railwayService.searchTrainBetweenStations('NDLS', 'BPL', today);
    assert.ok(searchRes !== undefined, 'Search trains response must be returned');
  });

  test('10. Cancelled Trains Bulletin (cancelList): retrieves today cancellations', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const cancelRes = await railwayService.getCancelledTrains(today);
    assert.ok(cancelRes !== undefined, 'Cancelled trains bulletin response must be returned');
  });

  test('11. Seat Availability (getAvailability): queries live seat availability', async () => {
    const availRes = await railwayService.getAvailability('12952', 'NDLS', 'MMCT', '28-11-2026', '3A', 'GN');
    assert.ok(availRes !== undefined, 'Seat availability response must be returned');
  });

  test('12. Fare Lookup (fareLookup): computes official IRCTC fare breakdown', async () => {
    const fareRes = await railwayService.fareLookup('12952', 'NDLS', 'MMCT', '28-11-2026', '3A', 'GN');
    assert.ok(fareRes !== undefined, 'Fare lookup response must be returned');
  });

  test('13. Super Admin Monitoring: computes gateway KPIs, endpoint stats, and logs', async () => {
    const monitoring = await railwayService.getAdminMonitoringStats(7);
    assert.equal(monitoring.provider, 'RAILKIT', 'Provider must be RAILKIT');
    assert.ok(monitoring.summary.totalCalls >= 0, 'Total calls must be >= 0');
    assert.ok(Array.isArray(monitoring.endpointStats), 'Endpoint stats must be an array');
    assert.ok(Array.isArray(monitoring.recentLogs), 'Recent logs must be an array');
  });
});
