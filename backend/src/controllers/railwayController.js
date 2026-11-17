import { railwayService } from '../integrations/railway/railway.provider.js';
import { Train } from '../models/Train.js';
import { Station } from '../models/Station.js';
import { TrainRoute } from '../models/TrainRoute.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

export async function verifyPNR(req, res, next) {
  try {
    const { pnr } = req.body;
    if (!pnr || pnr.length !== 10) {
      return sendError(res, 'Please provide a valid 10-digit Indian Railways PNR number.', 400);
    }

    const result = await railwayService.verifyPNR(pnr);
    return sendSuccess(res, result.data, result.isMock ? 'PNR details retrieved (Roundpay Demo Adapter).' : 'PNR details verified from Indian Railways.');
  } catch (err) {
    next(err);
  }
}

export async function searchTrains(req, res, next) {
  try {
    const { q = '' } = req.query;
    // Check in database first
    const dbTrains = await Train.find({
      $or: [
        { trainNumber: { $regex: q, $options: 'i' } },
        { trainName: { $regex: q, $options: 'i' } }
      ]
    }).limit(20);

    if (dbTrains.length > 0) {
      return sendSuccess(res, dbTrains);
    }

    // Fallback to railway service
    const result = await railwayService.searchTrain(q);
    return sendSuccess(res, result.data);
  } catch (err) {
    next(err);
  }
}

export async function getTrainSchedule(req, res, next) {
  try {
    const { trainNumber } = req.params;
    // Check DB routes first
    const routes = await TrainRoute.find({ trainNumber }).sort({ sequence: 1 });
    const train = await Train.findOne({ trainNumber });

    if (routes.length > 0) {
      return sendSuccess(res, {
        trainNumber,
        trainName: train?.trainName || `Train ${trainNumber}`,
        source: train?.sourceStation || routes[0].stationCode,
        destination: train?.destinationStation || routes[routes.length - 1].stationCode,
        route: routes
      });
    }

    // Call railway adapter
    const result = await railwayService.getTrainSchedule(trainNumber);
    return sendSuccess(res, result.data);
  } catch (err) {
    next(err);
  }
}

export async function searchStations(req, res, next) {
  try {
    const { q = '' } = req.query;
    const stations = await Station.find({
      $or: [
        { stationCode: { $regex: q, $options: 'i' } },
        { stationName: { $regex: q, $options: 'i' } },
        { city: { $regex: q, $options: 'i' } }
      ]
    }).limit(20);

    if (stations.length > 0) {
      return sendSuccess(res, stations);
    }

    const result = await railwayService.searchStation(q);
    return sendSuccess(res, result.data);
  } catch (err) {
    next(err);
  }
}

export async function getLiveTrainStatus(req, res, next) {
  try {
    const { trainNumber } = req.params;
    const { stationCode } = req.query;
    const result = await railwayService.getLiveTrainStatus(trainNumber, stationCode);
    return sendSuccess(res, result.data);
  } catch (err) {
    next(err);
  }
}

