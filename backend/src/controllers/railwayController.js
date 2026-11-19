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

const POPULAR_STATIONS = [
  { stationCode: 'NDLS', stationName: 'New Delhi', city: 'New Delhi', state: 'Delhi', platforms: 16 },
  { stationCode: 'BPL', stationName: 'Bhopal Junction', city: 'Bhopal', state: 'Madhya Pradesh', platforms: 6 },
  { stationCode: 'RKMP', stationName: 'Rani Kamalapati (Habibganj)', city: 'Bhopal', state: 'Madhya Pradesh', platforms: 5 },
  { stationCode: 'KOTA', stationName: 'Kota Junction', city: 'Kota', state: 'Rajasthan', platforms: 6 },
  { stationCode: 'RTM', stationName: 'Ratlam Junction', city: 'Ratlam', state: 'Madhya Pradesh', platforms: 7 },
  { stationCode: 'BRC', stationName: 'Vadodara Junction', city: 'Vadodara', state: 'Gujarat', platforms: 7 },
  { stationCode: 'ST', stationName: 'Surat', city: 'Surat', state: 'Gujarat', platforms: 4 },
  { stationCode: 'MMCT', stationName: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', platforms: 5 },
  { stationCode: 'BVI', stationName: 'Borivali', city: 'Mumbai', state: 'Maharashtra', platforms: 10 },
  { stationCode: 'ADI', stationName: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', platforms: 12 },
  { stationCode: 'ET', stationName: 'Itarsi Junction', city: 'Itarsi', state: 'Madhya Pradesh', platforms: 8 },
  { stationCode: 'NGP', stationName: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra', platforms: 8 },
  { stationCode: 'CNB', stationName: 'Kanpur Central', city: 'Kanpur', state: 'Uttar Pradesh', platforms: 10 },
  { stationCode: 'PRYJ', stationName: 'Prayagraj Junction', city: 'Prayagraj', state: 'Uttar Pradesh', platforms: 10 },
  { stationCode: 'DDU', stationName: 'Pt. Deen Dayal Upadhyaya Junction', city: 'Mughalsarai', state: 'Uttar Pradesh', platforms: 8 },
  { stationCode: 'PNBE', stationName: 'Patna Junction', city: 'Patna', state: 'Bihar', platforms: 10 },
  { stationCode: 'HWH', stationName: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', platforms: 23 },
  { stationCode: 'AGC', stationName: 'Agra Cantt', city: 'Agra', state: 'Uttar Pradesh', platforms: 6 },
  { stationCode: 'GWL', stationName: 'Gwalior Junction', city: 'Gwalior', state: 'Madhya Pradesh', platforms: 5 },
  { stationCode: 'VGLJ', stationName: 'Virangana Lakshmibai Jhansi', city: 'Jhansi', state: 'Uttar Pradesh', platforms: 8 },
  { stationCode: 'JP', stationName: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', platforms: 8 },
  { stationCode: 'AII', stationName: 'Ajmer Junction', city: 'Ajmer', state: 'Rajasthan', platforms: 5 },
  { stationCode: 'BSB', stationName: 'Varanasi Junction', city: 'Varanasi', state: 'Uttar Pradesh', platforms: 9 },
  { stationCode: 'LKO', stationName: 'Lucknow Charbagh', city: 'Lucknow', state: 'Uttar Pradesh', platforms: 9 },
  { stationCode: 'GKP', stationName: 'Gorakhpur Junction', city: 'Gorakhpur', state: 'Uttar Pradesh', platforms: 10 },
  { stationCode: 'PUNE', stationName: 'Pune Junction', city: 'Pune', state: 'Maharashtra', platforms: 6 },
  { stationCode: 'BSL', stationName: 'Bhusaval Junction', city: 'Bhusaval', state: 'Maharashtra', platforms: 8 },
  { stationCode: 'UJN', stationName: 'Ujjain Junction', city: 'Ujjain', state: 'Madhya Pradesh', platforms: 8 },
  { stationCode: 'INDB', stationName: 'Indore Junction', city: 'Indore', state: 'Madhya Pradesh', platforms: 6 },
  { stationCode: 'HYB', stationName: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', platforms: 6 },
  { stationCode: 'SC', stationName: 'Secunderabad Junction', city: 'Secunderabad', state: 'Telangana', platforms: 10 },
  { stationCode: 'MAS', stationName: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', platforms: 12 },
  { stationCode: 'SBC', stationName: 'KSR Bengaluru', city: 'Bengaluru', state: 'Karnataka', platforms: 10 }
];

export async function getStations(req, res, next) {
  try {
    let count = await Station.countDocuments();
    if (count === 0) {
      try {
        await Station.insertMany(POPULAR_STATIONS);
      } catch (seedErr) {
        // ignore duplicate
      }
    }
    const stations = await Station.find({ isActive: true }).sort({ stationCode: 1 });
    return sendSuccess(res, stations);
  } catch (err) {
    next(err);
  }
}

export async function searchStations(req, res, next) {
  try {
    const { q = '' } = req.query;
    let count = await Station.countDocuments();
    if (count === 0) {
      try {
        await Station.insertMany(POPULAR_STATIONS);
      } catch (seedErr) {
        // ignore duplicate
      }
    }

    const trimmed = (q || '').trim();
    let query = { isActive: true };
    if (trimmed) {
      query.$or = [
        { stationCode: { $regex: trimmed, $options: 'i' } },
        { stationName: { $regex: trimmed, $options: 'i' } },
        { city: { $regex: trimmed, $options: 'i' } }
      ];
    }

    const stations = await Station.find(query).limit(30).sort({ stationCode: 1 });
    if (stations.length > 0) {
      return sendSuccess(res, stations);
    }

    const result = await railwayService.searchStation(trimmed);
    return sendSuccess(res, result.data || []);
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

