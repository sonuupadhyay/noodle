import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { Train } from '../models/Train.js';
import { TrainRoute } from '../models/TrainRoute.js';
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
  },
  {
    trainNumber: '22181',
    trainName: 'GONDWANA EXP',
    trainNameHindi: 'गोंडवाना एक्सप्रेस',
    trainType: 'SUPERFAST',
    sourceStation: 'JBP',
    destinationStation: 'NZM',
    operatingDays: ALL_DAYS,
    route: [
      { stnCode: 'JBP', stnName: 'JABALPUR', stationNameHindi: 'जबलपुर', arrival: '--', departure: '15:15', haltMinutes: 0, distance: '0', day: '1', platform: 6 },
      { stnCode: 'SHR', stnName: 'SIHORA ROAD', stationNameHindi: 'सिहोरा रोड', arrival: '15:48', departure: '15:50', haltMinutes: 2, distance: '38', day: '1', platform: 1 },
      { stnCode: 'KTE', stnName: 'KATNI MURWARA', stationNameHindi: 'कटनी मुड़वारा', arrival: '16:35', departure: '16:40', haltMinutes: 5, distance: '91', day: '1', platform: 5 },
      { stnCode: 'DMO', stnName: 'DAMOH', stationNameHindi: 'दमोह', arrival: '17:58', departure: '18:00', haltMinutes: 2, distance: '200', day: '1', platform: 1 },
      { stnCode: 'SGO', stnName: 'SAUGOR', stationNameHindi: 'सागर', arrival: '19:00', departure: '19:05', haltMinutes: 5, distance: '277', day: '1', platform: 2 },
      { stnCode: 'BINA', stnName: 'BINA JN', stationNameHindi: 'बीना जं', arrival: '20:30', departure: '20:35', haltMinutes: 5, distance: '352', day: '1', platform: 3 },
      { stnCode: 'LAR', stnName: 'LALITPUR JN', stationNameHindi: 'ललितपुर जं', arrival: '21:18', departure: '21:20', haltMinutes: 2, distance: '415', day: '1', platform: 3 },
      { stnCode: 'VGLJ', stnName: 'V LAKSHMIBAI JHANSI', stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी', arrival: '22:40', departure: '22:48', haltMinutes: 8, distance: '505', day: '1', platform: 4 },
      { stnCode: 'GWL', stnName: 'GWALIOR JN', stationNameHindi: 'ग्वालियर जं', arrival: '23:58', departure: '00:01', haltMinutes: 3, distance: '603', day: '1', platform: 2 },
      { stnCode: 'AGC', stnName: 'AGRA CANTT', stationNameHindi: 'आगरा कैंट', arrival: '01:25', departure: '01:27', haltMinutes: 2, distance: '721', day: '2', platform: 2 },
      { stnCode: 'MTJ', stnName: 'MATHURA JN', stationNameHindi: 'मथुरा जं', arrival: '02:08', departure: '02:10', haltMinutes: 2, distance: '775', day: '2', platform: 2 },
      { stnCode: 'NZM', stnName: 'H NIZAMUDDIN', stationNameHindi: 'हज़रत निज़ामुद्दीन', arrival: '04:15', departure: '--', haltMinutes: 0, distance: '909', day: '2', platform: 5 }
    ]
  },
  {
    trainNumber: '22182',
    trainName: 'GONDWANA EXP',
    trainNameHindi: 'गोंडवाना एक्सप्रेस',
    trainType: 'SUPERFAST',
    sourceStation: 'NZM',
    destinationStation: 'JBP',
    operatingDays: ALL_DAYS,
    route: [
      { stnCode: 'NZM', stnName: 'H NIZAMUDDIN', stationNameHindi: 'हज़रत निज़ामुद्दीन', arrival: '--', departure: '17:45', haltMinutes: 0, distance: '0', day: '1', platform: 3 },
      { stnCode: 'MTJ', stnName: 'MATHURA JN', stationNameHindi: 'मथुरा जं', arrival: '19:12', departure: '19:14', haltMinutes: 2, distance: '134', day: '1', platform: 1 },
      { stnCode: 'AGC', stnName: 'AGRA CANTT', stationNameHindi: 'आगरा कैंट', arrival: '19:53', departure: '19:55', haltMinutes: 2, distance: '188', day: '1', platform: 1 },
      { stnCode: 'GWL', stnName: 'GWALIOR JN', stationNameHindi: 'ग्वालियर जं', arrival: '21:30', departure: '21:32', haltMinutes: 2, distance: '306', day: '1', platform: 1 },
      { stnCode: 'VGLJ', stnName: 'V LAKSHMIBAI JHANSI', stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी', arrival: '23:10', departure: '23:18', haltMinutes: 8, distance: '404', day: '1', platform: 1 },
      { stnCode: 'LAR', stnName: 'LALITPUR JN', stationNameHindi: 'ललितपुर जं', arrival: '00:23', departure: '00:25', haltMinutes: 2, distance: '494', day: '2', platform: 2 },
      { stnCode: 'BINA', stnName: 'BINA JN', stationNameHindi: 'बीना जं', arrival: '01:40', departure: '01:45', haltMinutes: 5, distance: '557', day: '2', platform: 2 },
      { stnCode: 'SGO', stnName: 'SAUGOR', stationNameHindi: 'सागर', arrival: '02:40', departure: '02:45', haltMinutes: 5, distance: '632', day: '2', platform: 1 },
      { stnCode: 'DMO', stnName: 'DAMOH', stationNameHindi: 'दमोह', arrival: '03:45', departure: '03:50', haltMinutes: 5, distance: '709', day: '2', platform: 2 },
      { stnCode: 'KTE', stnName: 'KATNI MURWARA', stationNameHindi: 'कटनी मुड़वारा', arrival: '05:40', departure: '05:50', haltMinutes: 10, distance: '818', day: '2', platform: 5 },
      { stnCode: 'SHR', stnName: 'SIHORA ROAD', stationNameHindi: 'सिहोरा रोड', arrival: '06:33', departure: '06:35', haltMinutes: 2, distance: '870', day: '2', platform: 2 },
      { stnCode: 'JBP', stnName: 'JABALPUR', stationNameHindi: 'जबलपुर', arrival: '07:25', departure: '--', haltMinutes: 0, distance: '909', day: '2', platform: 4 }
    ]
  },
  {
    trainNumber: '12952',
    trainName: 'MMCT TEJAS RAJ',
    trainNameHindi: 'तेजस राजधानी एक्सप्रेस',
    trainType: 'RAJDHANI',
    sourceStation: 'NDLS',
    destinationStation: 'MMCT',
    operatingDays: ALL_DAYS,
    route: [
      { stnCode: 'NDLS', stnName: 'NEW DELHI', stationNameHindi: 'नई दिल्ली', arrival: '--', departure: '16:55', haltMinutes: 0, distance: '0', day: '1', platform: 3 },
      { stnCode: 'KOTA', stnName: 'KOTA JN', stationNameHindi: 'कोटा जं', arrival: '21:30', departure: '21:40', haltMinutes: 10, distance: '466', day: '1', platform: 1 },
      { stnCode: 'RTM', stnName: 'RATLAM JN', stationNameHindi: 'रतलाम जं', arrival: '00:25', departure: '00:28', haltMinutes: 3, distance: '732', day: '2', platform: 4 },
      { stnCode: 'BRC', stnName: 'VADODARA JN', stationNameHindi: 'वडोदरा जं', arrival: '03:40', departure: '03:50', haltMinutes: 10, distance: '993', day: '2', platform: 1 },
      { stnCode: 'ST', stnName: 'SURAT', stationNameHindi: 'सूरत', arrival: '05:13', departure: '05:18', haltMinutes: 5, distance: '1123', day: '2', platform: 2 },
      { stnCode: 'BVI', stnName: 'BORIVALI', stationNameHindi: 'बोरीवली', arrival: '07:40', departure: '07:42', haltMinutes: 2, distance: '1356', day: '2', platform: 7 },
      { stnCode: 'MMCT', stnName: 'MUMBAI CENTRAL', stationNameHindi: 'मुंबई सेंट्रल', arrival: '08:35', departure: '--', haltMinutes: 0, distance: '1386', day: '2', platform: 1 }
    ]
  },
  {
    trainNumber: '12951',
    trainName: 'TEJAS RAJDHANI',
    trainNameHindi: 'तेजस राजधानी एक्सप्रेस',
    trainType: 'RAJDHANI',
    sourceStation: 'MMCT',
    destinationStation: 'NDLS',
    operatingDays: ALL_DAYS,
    route: [
      { stnCode: 'MMCT', stnName: 'MUMBAI CENTRAL', stationNameHindi: 'मुंबई सेंट्रल', arrival: '--', departure: '17:00', haltMinutes: 0, distance: '0', day: '1', platform: 2 },
      { stnCode: 'BVI', stnName: 'BORIVALI', stationNameHindi: 'बोरीवली', arrival: '17:22', departure: '17:24', haltMinutes: 2, distance: '30', day: '1', platform: 6 },
      { stnCode: 'ST', stnName: 'SURAT', stationNameHindi: 'सूरत', arrival: '19:43', departure: '19:48', haltMinutes: 5, distance: '263', day: '1', platform: 1 },
      { stnCode: 'BRC', stnName: 'VADODARA JN', stationNameHindi: 'वडोदरा जं', arrival: '21:06', departure: '21:16', haltMinutes: 10, distance: '393', day: '1', platform: 2 },
      { stnCode: 'RTM', stnName: 'RATLAM JN', stationNameHindi: 'रतलाम जं', arrival: '00:25', departure: '00:28', haltMinutes: 3, distance: '654', day: '2', platform: 1 },
      { stnCode: 'KOTA', stnName: 'KOTA JN', stationNameHindi: 'कोटा जं', arrival: '03:15', departure: '03:20', haltMinutes: 5, distance: '920', day: '2', platform: 1 },
      { stnCode: 'NDLS', stnName: 'NEW DELHI', stationNameHindi: 'नई दिल्ली', arrival: '08:32', departure: '--', haltMinutes: 0, distance: '1386', day: '2', platform: 4 }
    ]
  },
  {
    trainNumber: '12002',
    trainName: 'SHATABDI EXP',
    trainNameHindi: 'शताब्दी एक्सप्रेस',
    trainType: 'SHATABDI',
    sourceStation: 'NDLS',
    destinationStation: 'RKMP',
    operatingDays: ALL_DAYS,
    route: [
      { stnCode: 'NDLS', stnName: 'NEW DELHI', stationNameHindi: 'नई दिल्ली', arrival: '--', departure: '06:00', haltMinutes: 0, distance: '0', day: '1', platform: 1 },
      { stnCode: 'MTJ', stnName: 'MATHURA JN', stationNameHindi: 'मथुरा जं', arrival: '07:19', departure: '07:20', haltMinutes: 1, distance: '141', day: '1', platform: 1 },
      { stnCode: 'AGC', stnName: 'AGRA CANTT', stationNameHindi: 'आगरा कैंट', arrival: '07:50', departure: '07:55', haltMinutes: 5, distance: '195', day: '1', platform: 1 },
      { stnCode: 'GWL', stnName: 'GWALIOR JN', stationNameHindi: 'ग्वालियर जं', arrival: '09:23', departure: '09:28', haltMinutes: 5, distance: '313', day: '1', platform: 1 },
      { stnCode: 'VGLJ', stnName: 'V LAKSHMIBAI JHANSI', stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी', arrival: '10:45', departure: '10:50', haltMinutes: 5, distance: '410', day: '1', platform: 1 },
      { stnCode: 'LAR', stnName: 'LALITPUR JN', stationNameHindi: 'ललितपुर जं', arrival: '11:42', departure: '11:43', haltMinutes: 1, distance: '501', day: '1', platform: 1 },
      { stnCode: 'BPL', stnName: 'BHOPAL JN', stationNameHindi: 'भोपाल जं', arrival: '14:07', departure: '14:12', haltMinutes: 5, distance: '702', day: '1', platform: 1 },
      { stnCode: 'RKMP', stnName: 'RANI KAMLAPATI', stationNameHindi: 'रानी कमलापति', arrival: '14:40', departure: '--', haltMinutes: 0, distance: '708', day: '1', platform: 1 }
    ]
  },
  {
    trainNumber: '12001',
    trainName: 'SHATABDI EXP',
    trainNameHindi: 'शताब्दी एक्सप्रेस',
    trainType: 'SHATABDI',
    sourceStation: 'RKMP',
    destinationStation: 'NDLS',
    operatingDays: ALL_DAYS,
    route: [
      { stnCode: 'RKMP', stnName: 'RANI KAMLAPATI', stationNameHindi: 'रानी कमलापति', arrival: '--', departure: '15:15', haltMinutes: 0, distance: '0', day: '1', platform: 1 },
      { stnCode: 'BPL', stnName: 'BHOPAL JN', stationNameHindi: 'भोपाल जं', arrival: '15:27', departure: '15:30', haltMinutes: 3, distance: '6', day: '1', platform: 2 },
      { stnCode: 'LAR', stnName: 'LALITPUR JN', stationNameHindi: 'ललितपुर जं', arrival: '17:35', departure: '17:36', haltMinutes: 1, distance: '207', day: '1', platform: 3 },
      { stnCode: 'VGLJ', stnName: 'V LAKSHMIBAI JHANSI', stationNameHindi: 'वीरांगना लक्ष्मीबाई झाँसी', arrival: '18:40', departure: '18:45', haltMinutes: 5, distance: '298', day: '1', platform: 4 },
      { stnCode: 'GWL', stnName: 'GWALIOR JN', stationNameHindi: 'ग्वालियर जं', arrival: '19:40', departure: '19:45', haltMinutes: 5, distance: '395', day: '1', platform: 2 },
      { stnCode: 'AGC', stnName: 'AGRA CANTT', stationNameHindi: 'आगरा कैंट', arrival: '21:10', departure: '21:15', haltMinutes: 5, distance: '513', day: '1', platform: 2 },
      { stnCode: 'MTJ', stnName: 'MATHURA JN', stationNameHindi: 'मथुरा जं', arrival: '21:58', departure: '22:00', haltMinutes: 2, distance: '567', day: '1', platform: 2 },
      { stnCode: 'NDLS', stnName: 'NEW DELHI', stationNameHindi: 'नई दिल्ली', arrival: '23:50', departure: '--', haltMinutes: 0, distance: '708', day: '1', platform: 1 }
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

    // 3. Upsert each route station into TrainRoute
    for (let seq = 0; seq < t.route.length; seq++) {
      const r = t.route[seq];
      await TrainRoute.findOneAndUpdate(
        { trainNumber: t.trainNumber, stationCode: r.stnCode },
        {
          trainNumber: t.trainNumber,
          stationCode: r.stnCode,
          stationName: r.stnName,
          sequence: seq + 1,
          scheduledArrival: r.arrival,
          scheduledDeparture: r.departure,
          dayOffset: parseInt(r.day || '1', 10) - 1,
          haltMinutes: r.haltMinutes || 2,
          distanceKm: parseInt(r.distance || '0', 10)
        },
        { upsert: true, new: true }
      );
    }
    console.log(`[TrainRoute] Upserted ${t.route.length} route stops for ${t.trainNumber}`);
  }

  // 4. Ensure approved vendors include all corridor stations (RKMP, VGLJ, GWL, AGC, JBP, KTE, DMO, SGO, BINA, LAR, MTJ, KOTA, RTM, BRC, ST, BVI)
  const corridorStations = ['RKMP', 'VGLJ', 'GWL', 'AGC', 'JBP', 'KTE', 'DMO', 'SGO', 'BINA', 'LAR', 'MTJ', 'KOTA', 'RTM', 'BRC', 'ST', 'BVI', 'BPL', 'NDLS', 'MMCT'];
  const updateRes = await Vendor.updateMany(
    { status: 'APPROVED' },
    { $addToSet: { deliveryStations: { $each: corridorStations } } }
  );
  console.log(`[Vendors Updated] Added corridor stations to ${updateRes.modifiedCount} approved kitchens.`);

  console.log('Seed completed successfully!');
  await mongoose.disconnect();
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
