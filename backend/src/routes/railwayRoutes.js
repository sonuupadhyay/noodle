import express from 'express';
import {
  getRailwayHealth,
  verifyPNR,
  searchTrains,
  searchTrainsBetween,
  getTrainSchedule,
  getLiveTrainStatus,
  getLiveTrainTrackingV2,
  getTrainHistory,
  getTrainDelays,
  getLiveTrainMap,
  getStations,
  searchStations,
  getStationDetails,
  getStationAmenities,
  getLiveAtStation,
  getStationTimetable,
  getStationRoutes,
  getCancelledTrains,
  getSeatAvailability,
  getFareLookup,
  getRailwayMonitoring,
  resetRailwayQuota,
  planJourneyDelivery
} from '../controllers/railwayController.js';

const router = express.Router();

// Health Check
router.get('/health', getRailwayHealth);

// Journey Discovery & Feasibility Engine
router.post('/journey/plan', planJourneyDelivery);
router.post('/journey/eligible-stations', planJourneyDelivery);

// PNR Status
router.post('/verify-pnr', verifyPNR);
router.post('/pnr-status', verifyPNR);

// Trains
router.get('/trains/search', searchTrains);
router.get('/trains/between', searchTrainsBetween);
router.get('/trains/:trainNumber/schedule', getTrainSchedule);
router.get('/trains/:trainNumber/live', getLiveTrainStatus);
router.get('/trains/:trainNumber/live-status', getLiveTrainStatus);
router.get('/trains/:trainNumber/live-v2', getLiveTrainTrackingV2);
router.get('/trains/:trainNumber/history', getTrainHistory);
router.get('/trains/:trainNumber/delays', getTrainDelays);
router.get('/trains/:trainNumber/map', getLiveTrainMap);
router.get('/trains/:trainNumber', getTrainSchedule);

// Stations
router.get('/stations', getStations);
router.get('/stations/search', searchStations);
router.get('/stations/:code/amenities', getStationAmenities);
router.get('/stations/:code/live', getLiveAtStation);
router.get('/stations/:code/timetable', getStationTimetable);
router.get('/stations/:from/routes/:to', getStationRoutes);
router.get('/stations/:code', getStationDetails);

// Journey Utilities
router.get('/cancelled', getCancelledTrains);
router.get('/availability', getSeatAvailability);
router.get('/fare', getFareLookup);

// Admin Monitoring
router.get('/admin/monitoring', getRailwayMonitoring);
router.post('/admin/reset-quota', resetRailwayQuota);

export default router;
