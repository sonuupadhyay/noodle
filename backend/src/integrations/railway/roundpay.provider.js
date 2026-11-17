import axios from 'axios';
import { ENV } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { RailwayApiLog } from '../../models/RailwayApiLog.js';
import crypto from 'crypto';

/**
 * Realistic Mock Data for Indian Railways (NDLS, BPL, ET, NGP, BSL, KYN, MMCT, ADI)
 */
const MOCK_TRAINS = [
  {
    trainNumber: '12952',
    trainName: 'New Delhi - Mumbai Central Tejas Rajdhani Express',
    trainType: 'Rajdhani Express',
    source: 'NDLS',
    destination: 'MMCT',
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    schedule: [
      { stationCode: 'NDLS', stationName: 'New Delhi', sequence: 1, scheduledArrival: 'START', scheduledDeparture: '16:55', haltMinutes: 0, distanceKm: 0, dayOffset: 0 },
      { stationCode: 'KOTA', stationName: 'Kota Junction', sequence: 2, scheduledArrival: '21:30', scheduledDeparture: '21:40', haltMinutes: 10, distanceKm: 465, dayOffset: 0 },
      { stationCode: 'RTM', stationName: 'Ratlam Junction', sequence: 3, scheduledArrival: '00:27', scheduledDeparture: '00:30', haltMinutes: 3, distanceKm: 731, dayOffset: 1 },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', sequence: 4, scheduledArrival: '03:40', scheduledDeparture: '03:50', haltMinutes: 10, distanceKm: 992, dayOffset: 1 },
      { stationCode: 'ST', stationName: 'Surat', sequence: 5, scheduledArrival: '05:13', scheduledDeparture: '05:18', haltMinutes: 5, distanceKm: 1122, dayOffset: 1 },
      { stationCode: 'BVI', stationName: 'Borivali', sequence: 6, scheduledArrival: '07:40', scheduledDeparture: '07:42', haltMinutes: 2, distanceKm: 1355, dayOffset: 1 },
      { stationCode: 'MMCT', stationName: 'Mumbai Central', sequence: 7, scheduledArrival: '08:35', scheduledDeparture: 'DEST', haltMinutes: 0, distanceKm: 1385, dayOffset: 1 }
    ]
  },
  {
    trainNumber: '12626',
    trainName: 'Kerala SF Express',
    trainType: 'Superfast Express',
    source: 'NDLS',
    destination: 'TVC',
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    schedule: [
      { stationCode: 'NDLS', stationName: 'New Delhi', sequence: 1, scheduledArrival: 'START', scheduledDeparture: '20:10', haltMinutes: 0, distanceKm: 0, dayOffset: 0 },
      { stationCode: 'AGC', stationName: 'Agra Cantt', sequence: 2, scheduledArrival: '22:20', scheduledDeparture: '22:25', haltMinutes: 5, distanceKm: 195, dayOffset: 0 },
      { stationCode: 'GWL', stationName: 'Gwalior Junction', sequence: 3, scheduledArrival: '23:56', scheduledDeparture: '23:58', haltMinutes: 2, distanceKm: 313, dayOffset: 0 },
      { stationCode: 'VGLJ', stationName: 'Virangana Lakshmibai Jhansi', sequence: 4, scheduledArrival: '01:30', scheduledDeparture: '01:38', haltMinutes: 8, distanceKm: 410, dayOffset: 1 },
      { stationCode: 'BPL', stationName: 'Bhopal Junction', sequence: 5, scheduledArrival: '05:20', scheduledDeparture: '05:25', haltMinutes: 5, distanceKm: 702, dayOffset: 1 },
      { stationCode: 'ET', stationName: 'Itarsi Junction', sequence: 6, scheduledArrival: '07:00', scheduledDeparture: '07:10', haltMinutes: 10, distanceKm: 794, dayOffset: 1 },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', sequence: 7, scheduledArrival: '11:45', scheduledDeparture: '11:50', haltMinutes: 5, distanceKm: 1092, dayOffset: 1 }
    ]
  },
  {
    trainNumber: '12002',
    trainName: 'New Delhi - Rani Kamalapati (Bhopal) Shatabdi Express',
    trainType: 'Shatabdi Express',
    source: 'NDLS',
    destination: 'RKMP',
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    schedule: [
      { stationCode: 'NDLS', stationName: 'New Delhi', sequence: 1, scheduledArrival: 'START', scheduledDeparture: '06:00', haltMinutes: 0, distanceKm: 0, dayOffset: 0 },
      { stationCode: 'AGC', stationName: 'Agra Cantt', sequence: 2, scheduledArrival: '07:50', scheduledDeparture: '07:55', haltMinutes: 5, distanceKm: 195, dayOffset: 0 },
      { stationCode: 'GWL', stationName: 'Gwalior Junction', sequence: 3, scheduledArrival: '09:23', scheduledDeparture: '09:28', haltMinutes: 5, distanceKm: 313, dayOffset: 0 },
      { stationCode: 'VGLJ', stationName: 'Virangana Lakshmibai Jhansi', sequence: 4, scheduledArrival: '10:45', scheduledDeparture: '10:50', haltMinutes: 5, distanceKm: 410, dayOffset: 0 },
      { stationCode: 'BPL', stationName: 'Bhopal Junction', sequence: 5, scheduledArrival: '14:07', scheduledDeparture: '14:12', haltMinutes: 5, distanceKm: 702, dayOffset: 0 },
      { stationCode: 'RKMP', stationName: 'Rani Kamalapati (Habibganj)', sequence: 6, scheduledArrival: '14:40', scheduledDeparture: 'DEST', haltMinutes: 0, distanceKm: 708, dayOffset: 0 }
    ]
  }
];

const MOCK_STATIONS = [
  { stationCode: 'NDLS', stationName: 'New Delhi', city: 'New Delhi', state: 'Delhi', platforms: 16, coordinates: [77.2217, 28.6427] },
  { stationCode: 'BPL', stationName: 'Bhopal Junction', city: 'Bhopal', state: 'Madhya Pradesh', platforms: 6, coordinates: [77.4126, 23.2599] },
  { stationCode: 'ET', stationName: 'Itarsi Junction', city: 'Itarsi', state: 'Madhya Pradesh', platforms: 8, coordinates: [77.7554, 22.6139] },
  { stationCode: 'NGP', stationName: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra', platforms: 8, coordinates: [79.0882, 21.1458] },
  { stationCode: 'KOTA', stationName: 'Kota Junction', city: 'Kota', state: 'Rajasthan', platforms: 6, coordinates: [75.8362, 25.1818] },
  { stationCode: 'RTM', stationName: 'Ratlam Junction', city: 'Ratlam', state: 'Madhya Pradesh', platforms: 7, coordinates: [75.0416, 23.3315] },
  { stationCode: 'BRC', stationName: 'Vadodara Junction', city: 'Vadodara', state: 'Gujarat', platforms: 7, coordinates: [73.1812, 22.3072] },
  { stationCode: 'ST', stationName: 'Surat', city: 'Surat', state: 'Gujarat', platforms: 4, coordinates: [72.8407, 21.2035] },
  { stationCode: 'MMCT', stationName: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', platforms: 5, coordinates: [72.8194, 18.9696] },
  { stationCode: 'ADI', stationName: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', platforms: 12, coordinates: [72.6009, 23.0225] }
];

export class RoundpayProvider {
  constructor() {
    this.baseUrl = ENV.ROUNDPAY_BASE_URL;
    this.apiKey = ENV.ROUNDPAY_API_KEY;
    this.username = ENV.ROUNDPAY_USERNAME;
    this.password = ENV.ROUNDPAY_PASSWORD;
    this.isMock = ENV.ROUNDPAY_MOCK_MODE || !this.apiKey;
  }

  async verifyPNR(pnr) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();

    // If live credentials exist and mock mode is off, execute actual Roundpay call
    if (!this.isMock && this.apiKey) {
      try {
        const response = await axios.post(`${this.baseUrl}/api/rail/pnr-status`, {
          apiKey: this.apiKey,
          pnr: pnr
        }, { timeout: 10000 });

        await this.logCall('PNR_STATUS', correlationId, '/api/rail/pnr-status', response.status, Date.now() - startTime, { pnrLength: pnr.length }, false);
        return {
          success: true,
          isMock: false,
          isDemo: false,
          data: response.data
        };
      } catch (err) {
        logger.error(`Live Roundpay PNR failed: ${err.message}. Falling back safely.`);
      }
    }

    // High fidelity Mock Adapter response with DEMO indicator
    const matchedTrain = MOCK_TRAINS[0];
    const mockData = {
      pnr: pnr,
      trainNumber: matchedTrain.trainNumber,
      trainName: matchedTrain.trainName,
      journeyDate: new Date().toISOString().slice(0, 10),
      boardingStation: matchedTrain.source,
      destinationStation: matchedTrain.destination,
      passengerCount: 2,
      passengers: [
        { name: 'Praveen Jain', age: 42, berth: 'B3-24', status: 'CONFIRMED' },
        { name: 'Sunita Jain', age: 39, berth: 'B3-25', status: 'CONFIRMED' }
      ],
      chartStatus: 'CHART_PREPARED',
      coach: 'B3',
      seat: '24'
    };

    await this.logCall('PNR_STATUS', correlationId, '/api/rail/pnr-status/mock', 200, Date.now() - startTime, { pnrLength: pnr.length }, true);

    return {
      success: true,
      isMock: true,
      isDemo: true,
      source: 'MOCK_ADAPTER',
      data: mockData
    };
  }

  async searchTrain(query) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();
    const q = (query || '').toLowerCase().trim();

    const matches = MOCK_TRAINS.filter(t => 
      t.trainNumber.includes(q) || t.trainName.toLowerCase().includes(q)
    );

    await this.logCall('TRAIN_SEARCH', correlationId, '/api/rail/train-search', 200, Date.now() - startTime, { queryLength: q.length }, true);

    return {
      success: true,
      isMock: true,
      isDemo: true,
      data: matches
    };
  }

  async getTrainSchedule(trainNumber) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();

    const found = MOCK_TRAINS.find(t => t.trainNumber === trainNumber) || MOCK_TRAINS[0];

    await this.logCall('TRAIN_SCHEDULE', correlationId, '/api/rail/train-schedule', 200, Date.now() - startTime, { trainNumber }, true);

    return {
      success: true,
      isMock: true,
      isDemo: true,
      data: {
        trainNumber: found.trainNumber,
        trainName: found.trainName,
        source: found.source,
        destination: found.destination,
        route: found.schedule
      }
    };
  }

  async searchStation(query) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();
    const q = (query || '').toLowerCase().trim();

    const matches = MOCK_STATIONS.filter(s => 
      s.stationCode.toLowerCase().includes(q) || s.stationName.toLowerCase().includes(q) || s.city.toLowerCase().includes(q)
    );

    await this.logCall('STATION_SEARCH', correlationId, '/api/rail/station-search', 200, Date.now() - startTime, { queryLength: q.length }, true);

    return {
      success: true,
      isMock: true,
      isDemo: true,
      data: matches
    };
  }

  async getLiveTrainStatus(trainNumber, stationCode) {
    const correlationId = crypto.randomUUID();
    const startTime = Date.now();

    const delayMinutes = Math.floor(Math.random() * 20); // 0 to 20 minutes delay
    const now = new Date();
    const expectedArrival = new Date(now.getTime() + 90 * 60 * 1000); // 90 mins from now

    await this.logCall('LIVE_RUNNING_STATUS', correlationId, '/api/rail/live-status', 200, Date.now() - startTime, { trainNumber, stationCode }, true);

    return {
      success: true,
      isMock: true,
      isDemo: true,
      data: {
        trainNumber,
        currentStation: stationCode || 'KOTA',
        delayMinutes,
        statusDescription: delayMinutes === 0 ? 'On Time' : `Running late by ${delayMinutes} mins`,
        expectedArrivalIST: expectedArrival.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
        lastUpdated: new Date().toISOString()
      }
    };
  }

  async logCall(serviceName, correlationId, endpoint, httpStatus, responseTimeMs, maskedParams, isMock) {
    try {
      await RailwayApiLog.create({
        serviceName,
        correlationId,
        provider: 'ROUNDPAY',
        isMock,
        endpoint,
        httpStatus,
        responseTimeMs,
        requestParamsMasked: maskedParams
      });
    } catch (e) {
      // Non-blocking log failure
      logger.warn(`Failed to write RailwayApiLog: ${e.message}`);
    }
  }
}

export const roundpayProvider = new RoundpayProvider();

