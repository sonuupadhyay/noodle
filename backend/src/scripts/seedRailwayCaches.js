import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { Train } from '../models/Train.js';
import { TrainInformationCache } from '../models/TrainInformationCache.js';
import { Vendor } from '../models/Vendor.js';

const ALL_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const TRAINS_DATA = [
  {
    trainNumber: '20172',
    trainName: 'VANDE BHARAT EXP',
    trainNameHindi: 'वंदे भारत एक्सप्रेस',
    trainType: 'VANDE_BHARAT',
    sourceStation: 'RKMP',
    destinationStation: 'NZM',
    operatingDays: ALL_DAYS,
    route: [
      {
        stnCode: 'RKMP',
        stnName: 'RANI KAMLAPATI',
        stationNameHindi: 'रानी कमलापति',
        arrival: '--',
        departure: '15:30',
        haltMinutes: 0,
        distance: '0',
        day: '1',
        platform: 2
      },
      {
        stnCode: 'BPL',
        stnName: 'BHOPAL JN',
        stationNameHindi: 'भोपाल जं',
        arrival: '15:40',
        departure: '15:45',
        haltMinutes: 5,
        distance: '6',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'VGLJ',
        stnName: 'V LAKSHMIBAI JHANSI',
        stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी',
        arrival: '18:56',
        departure: '19:00',
        haltMinutes: 4,
        distance: '298',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'GWL',
        stnName: 'GWALIOR JN',
        stationNameHindi: 'ग्वालियर जं',
        arrival: '19:58',
        departure: '20:00',
        haltMinutes: 2,
        distance: '395',
        day: '1',
        platform: 2
      },
      {
        stnCode: 'AGC',
        stnName: 'AGRA CANTT',
        stationNameHindi: 'आगरा कैंट',
        arrival: '21:25',
        departure: '21:27',
        haltMinutes: 2,
        distance: '514',
        day: '1',
        platform: 2
      },
      {
        stnCode: 'NZM',
        stnName: 'H NIZAMUDDIN',
        stationNameHindi: 'हज़रत निज़ामुद्दीन',
        arrival: '23:15',
        departure: '--',
        haltMinutes: 0,
        distance: '702',
        day: '1',
        platform: 5
      }
    ]
  },
  {
    trainNumber: '20171',
    trainName: 'VANDE BHARAT EXP',
    trainNameHindi: 'वंदे भारत एक्सप्रेस',
    trainType: 'VANDE_BHARAT',
    sourceStation: 'NZM',
    destinationStation: 'RKMP',
    operatingDays: ALL_DAYS,
    route: [
      {
        stnCode: 'NZM',
        stnName: 'H NIZAMUDDIN',
        stationNameHindi: 'हज़रत निज़ामुद्दीन',
        arrival: '--',
        departure: '06:00',
        haltMinutes: 0,
        distance: '0',
        day: '1',
        platform: 5
      },
      {
        stnCode: 'AGC',
        stnName: 'AGRA CANTT',
        stationNameHindi: 'आगरा कैंट',
        arrival: '07:50',
        departure: '07:52',
        haltMinutes: 2,
        distance: '188',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'GWL',
        stnName: 'GWALIOR JN',
        stationNameHindi: 'ग्वालियर जं',
        arrival: '09:15',
        departure: '09:17',
        haltMinutes: 2,
        distance: '306',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'VGLJ',
        stnName: 'V LAKSHMIBAI JHANSI',
        stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी',
        arrival: '10:20',
        departure: '10:24',
        haltMinutes: 4,
        distance: '403',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'BPL',
        stnName: 'BHOPAL JN',
        stationNameHindi: 'भोपाल जं',
        arrival: '13:20',
        departure: '13:25',
        haltMinutes: 5,
        distance: '695',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'RKMP',
        stnName: 'RANI KAMLAPATI',
        stationNameHindi: 'रानी कमलापति',
        arrival: '13:40',
        departure: '--',
        haltMinutes: 0,
        distance: '702',
        day: '1',
        platform: 2
      }
    ]
  },
  {
    trainNumber: '01447',
    trainName: 'JBP NZM SPECIAL',
    trainNameHindi: 'जबलपुर निजामुद्दीन स्पेशल',
    trainType: 'SPECIAL',
    sourceStation: 'JBP',
    destinationStation: 'NZM',
    operatingDays: ALL_DAYS,
    route: [
      {
        stnCode: 'JBP',
        stnName: 'JABALPUR',
        stationNameHindi: 'जबलपुर',
        arrival: '--',
        departure: '17:45',
        haltMinutes: 0,
        distance: '0',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'KTE',
        stnName: 'KATNI',
        stationNameHindi: 'कटनी',
        arrival: '19:00',
        departure: '19:05',
        haltMinutes: 5,
        distance: '91',
        day: '1',
        platform: 2
      },
      {
        stnCode: 'BPL',
        stnName: 'BHOPAL JN',
        stationNameHindi: 'भोपाल जं',
        arrival: '23:30',
        departure: '23:40',
        haltMinutes: 10,
        distance: '335',
        day: '1',
        platform: 3
      },
      {
        stnCode: 'VGLJ',
        stnName: 'V LAKSHMIBAI JHANSI',
        stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी',
        arrival: '03:15',
        departure: '03:20',
        haltMinutes: 5,
        distance: '625',
        day: '2',
        platform: 4
      },
      {
        stnCode: 'GWL',
        stnName: 'GWALIOR JN',
        stationNameHindi: 'ग्वालियर जं',
        arrival: '04:30',
        departure: '04:32',
        haltMinutes: 2,
        distance: '722',
        day: '2',
        platform: 2
      },
      {
        stnCode: 'AGC',
        stnName: 'AGRA CANTT',
        stationNameHindi: 'आगरा कैंट',
        arrival: '06:10',
        departure: '06:15',
        haltMinutes: 5,
        distance: '840',
        day: '2',
        platform: 1
      },
      {
        stnCode: 'NZM',
        stnName: 'H NIZAMUDDIN',
        stationNameHindi: 'हज़रत निज़ामुद्दीन',
        arrival: '08:50',
        departure: '--',
        haltMinutes: 0,
        distance: '1028',
        day: '2',
        platform: 6
      }
    ]
  },
  {
    trainNumber: '01448',
    trainName: 'NZM JBP SPECIAL',
    trainNameHindi: 'निजामुद्दीन जबलपुर स्पेशल',
    trainType: 'SPECIAL',
    sourceStation: 'NZM',
    destinationStation: 'JBP',
    operatingDays: ALL_DAYS,
    route: [
      {
        stnCode: 'NZM',
        stnName: 'H NIZAMUDDIN',
        stationNameHindi: 'हज़रत निज़ामुद्दीन',
        arrival: '--',
        departure: '14:05',
        haltMinutes: 0,
        distance: '0',
        day: '1',
        platform: 6
      },
      {
        stnCode: 'AGC',
        stnName: 'AGRA CANTT',
        stationNameHindi: 'आगरा कैंट',
        arrival: '16:30',
        departure: '16:35',
        haltMinutes: 5,
        distance: '188',
        day: '1',
        platform: 1
      },
      {
        stnCode: 'GWL',
        stnName: 'GWALIOR JN',
        stationNameHindi: 'ग्वालियर जं',
        arrival: '18:05',
        departure: '18:07',
        haltMinutes: 2,
        distance: '306',
        day: '1',
        platform: 2
      },
      {
        stnCode: 'VGLJ',
        stnName: 'V LAKSHMIBAI JHANSI',
        stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी',
        arrival: '19:40',
        departure: '19:45',
        haltMinutes: 5,
        distance: '403',
        day: '1',
        platform: 4
      },
      {
        stnCode: 'BPL',
        stnName: 'BHOPAL JN',
        stationNameHindi: 'भोपाल जं',
        arrival: '23:50',
        departure: '23:55',
        haltMinutes: 5,
        distance: '695',
        day: '1',
        platform: 3
      },
      {
        stnCode: 'KTE',
        stnName: 'KATNI',
        stationNameHindi: 'कटनी',
        arrival: '04:15',
        departure: '04:20',
        haltMinutes: 5,
        distance: '937',
        day: '2',
        platform: 2
      },
      {
        stnCode: 'JBP',
        stnName: 'JABALPUR',
        stationNameHindi: 'जबलपुर',
        arrival: '05:45',
        departure: '--',
        haltMinutes: 0,
        distance: '1028',
        day: '2',
        platform: 1
      }
    ]
  }
];

async function runSeed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected successfully.');

  const now = new Date();
  const expiresAt = new Date(Date.now() + ONE_YEAR_MS);

  for (const t of TRAINS_DATA) {
    // 1. Upsert into Train Master
    await Train.findOneAndUpdate(
      { trainNumber: t.trainNumber },
      {
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        trainType: t.trainType,
        sourceStation: t.sourceStation,
        destinationStation: t.destinationStation,
        operatingDays: t.operatingDays,
        isActive: true
      },
      { upsert: true, new: true }
    );
    console.log(`[Train Master] Upserted ${t.trainNumber} - ${t.trainName}`);

    // 2. Upsert into TrainInformationCache
    const rawData = {
      trainInfo: {
        train_no: t.trainNumber,
        train_name: t.trainName,
        from_stn_code: t.sourceStation,
        to_stn_code: t.destinationStation
      },
      route: t.route
    };

    await TrainInformationCache.findOneAndUpdate(
      { trainNumber: t.trainNumber },
      {
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        trainNameHindi: t.trainNameHindi,
        trainType: t.trainType,
        sourceStation: t.sourceStation,
        destinationStation: t.destinationStation,
        operatingDays: t.operatingDays,
        schedule: t.route,
        rawData,
        cachedAt: now,
        expiresAt
      },
      { upsert: true, new: true }
    );
    console.log(`[TrainInformationCache] Upserted ${t.trainNumber} - ${t.trainName} (valid until ${expiresAt.toISOString()})`);
  }

  // 3. Ensure approved vendors include RKMP, VGLJ, GWL, AGC stations for comprehensive meal discovery
  const updateRes = await Vendor.updateMany(
    { status: 'APPROVED', deliveryStations: { $in: ['BPL', 'NDLS'] } },
    { $addToSet: { deliveryStations: { $each: ['RKMP', 'VGLJ', 'GWL', 'AGC'] } } }
  );
  console.log(`[Vendors Updated] Added route stations to ${updateRes.modifiedCount} approved kitchens.`);

  console.log('Seed completed successfully!');
  await mongoose.disconnect();
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
