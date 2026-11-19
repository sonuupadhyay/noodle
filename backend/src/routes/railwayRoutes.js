import express from 'express';
import {
  verifyPNR,
  searchTrains,
  getTrainSchedule,
  getStations,
  searchStations,
  getLiveTrainStatus
} from '../controllers/railwayController.js';

const router = express.Router();

router.post('/verify-pnr', verifyPNR);
router.get('/trains/search', searchTrains);
router.get('/trains/:trainNumber/schedule', getTrainSchedule);
router.get('/stations', getStations);
router.get('/stations/search', searchStations);
router.get('/trains/:trainNumber/live-status', getLiveTrainStatus);

export default router;

