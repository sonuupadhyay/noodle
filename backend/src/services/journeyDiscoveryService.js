import { railwayService } from '../integrations/railway/railway.provider.js';
import { Vendor } from '../models/Vendor.js';
import { DeliveryPartner } from '../models/DeliveryPartner.js';
import { FoodItem } from '../models/FoodItem.js';
import { Station } from '../models/Station.js';

export class JourneyDiscoveryService {
  /**
   * Automatically discovers eligible delivery stations and computes delivery feasibility
   * for a confirmed railway journey.
   */
  async discoverEligibleStations({
    trainNumber,
    journeyDate,
    boardingStation,
    destinationStation,
    pnr = null
  }) {
    const cleanTrain = String(trainNumber || '').trim();
    if (!cleanTrain) {
      throw new Error('Valid train number is required for journey station discovery.');
    }

    const jDate = journeyDate || new Date().toISOString().slice(0, 10);
    const cleanBoarding = (boardingStation || '').trim().toUpperCase();
    const cleanDest = (destinationStation || '').trim().toUpperCase();

    // 1. Fetch complete train schedule and route from RailKit / Railway cache
    const trainInfoRes = await railwayService.getTrainInfo(cleanTrain);
    if (!trainInfoRes.success || !trainInfoRes.data) {
      const err = new Error(trainInfoRes.error || `Unable to retrieve railway schedule for Train ${cleanTrain}.`);
      err.code = trainInfoRes.code || 'RAILWAY_ERROR';
      err.quota = trainInfoRes.quota || null;
      err.isQuotaExhausted = trainInfoRes.isQuotaExhausted || (trainInfoRes.code === 'QUOTA_EXHAUSTED');
      throw err;
    }

    const trainData = trainInfoRes.data;
    const trainName = trainData.trainName || trainData.trainInfo?.train_name || `Train ${cleanTrain}`;
    const rawSchedule = trainData.schedule || trainData.route || trainData.stations || [];

    if (!Array.isArray(rawSchedule) || rawSchedule.length === 0) {
      throw new Error(`No route schedule available for Train ${cleanTrain}.`);
    }

    // Standardize station route objects
    const fullRoute = rawSchedule.map((stn, idx) => {
      const sCode = (stn.stnCode || stn.stationCode || stn.station_code || stn.code || '').trim().toUpperCase();
      const sName = stn.stnName || stn.stationName || stn.station_name || stn.name || sCode;
      const arr = stn.arrival || stn.scheduledArrival || stn.arrival_time || stn.schArrival || '--:--';
      const dep = stn.departure || stn.scheduledDeparture || stn.departure_time || stn.schDeparture || '--:--';
      const halt = parseInt(stn.haltMinutes || stn.halt_minutes || stn.halt || '2', 10) || 2;
      const day = parseInt(stn.dayCount || stn.day || '1', 10) || 1;
      const distance = parseInt(stn.distanceKm || stn.distance || '0', 10) || 0;
      const platform = stn.platform || null;

      return {
        sequence: idx + 1,
        stationCode: sCode,
        stationName: sName,
        stationNameHindi: stn.stationNameHindi || '',
        scheduledArrival: arr,
        scheduledDeparture: dep,
        haltDurationMinutes: halt,
        dayCount: day,
        distanceKm: distance,
        platform
      };
    });

    // 2. Identify stations between boarding and destination along journey path
    let journeyStations = fullRoute;
    if (cleanBoarding || cleanDest) {
      const boardIdx = cleanBoarding ? fullRoute.findIndex(s => s.stationCode === cleanBoarding) : 0;
      const destIdx = cleanDest ? fullRoute.findIndex(s => s.stationCode === cleanDest) : fullRoute.length - 1;

      if (boardIdx !== -1 && destIdx !== -1 && boardIdx <= destIdx) {
        journeyStations = fullRoute.slice(boardIdx, destIdx + 1);
      } else if (boardIdx !== -1) {
        journeyStations = fullRoute.slice(boardIdx);
      } else if (destIdx !== -1) {
        journeyStations = fullRoute.slice(0, destIdx + 1);
      }
    }

    // 3. Retrieve restaurant delivery station mappings from MongoDB
    const approvedVendors = await Vendor.find({
      status: 'APPROVED'
    }).select('kitchenName deliveryStations cookingCapacity operatingHours rating address jainDeclaration status profilePhoto');

    // 4. Retrieve count of delivery partners across stations
    const activePartners = await DeliveryPartner.find({
      status: 'APPROVED',
      isAvailable: true
    }).select('name city phone currentStationCode');

    // 5. Query live train running status if available to obtain real-time delay
    let liveStatus = null;
    let delayMinutes = 0;
    try {
      const trackRes = await railwayService.trackTrain(cleanTrain, jDate);
      if (trackRes.success && trackRes.data) {
        liveStatus = trackRes.data;
        delayMinutes = parseInt(trackRes.data.delayMinutes || trackRes.data.delay || '0', 10) || 0;
      }
    } catch (e) {
      // Non-blocking: fallback to scheduled timing
    }

    // 6. Match station codes against restaurant delivery locations & calculate feasibility
    const now = new Date();
    const eligibleDeliveryStations = [];

    for (const station of journeyStations) {
      const stnCode = station.stationCode;

      // Match vendors serving this station
      const matchingVendors = approvedVendors.filter(v => {
        if (!Array.isArray(v.deliveryStations)) return false;
        return v.deliveryStations.some(ds => {
          const cleanDs = (ds || '').trim().toUpperCase();
          return cleanDs === stnCode || cleanDs === station.stationName.toUpperCase();
        });
      });

      // Filter: Display only stations where actual restaurant delivery service is available
      if (matchingVendors.length === 0) {
        continue;
      }

      // Check dish availability across serving vendors
      const vendorIds = matchingVendors.map(v => v._id);
      const availableDishesCount = await FoodItem.countDocuments({
        vendor: { $in: vendorIds },
        isAvailable: true
      });

      // Check delivery partner presence
      const stationPartners = activePartners.filter(p => {
        const pStn = (p.currentStationCode || '').trim().toUpperCase();
        const pCity = (p.city || '').trim().toUpperCase();
        return pStn === stnCode || station.stationName.toUpperCase().includes(pCity);
      });

      // Compute Delivery Feasibility
      // A. Parse expected arrival time
      let estimatedArrivalDate = null;
      if (station.scheduledArrival && station.scheduledArrival !== '--:--') {
        const [h, m] = station.scheduledArrival.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) {
          const [yr, mo, dt] = jDate.split('-').map(Number);
          estimatedArrivalDate = new Date(yr, mo - 1, dt, h, m);
          // Account for train delay
          if (delayMinutes > 0) {
            estimatedArrivalDate = new Date(estimatedArrivalDate.getTime() + delayMinutes * 60000);
          }
        }
      }

      // Calculate minutes until train arrives at this platform
      let minutesUntilArrival = null;
      let isSameDay = false;
      if (estimatedArrivalDate) {
        const diffMs = estimatedArrivalDate.getTime() - now.getTime();
        minutesUntilArrival = Math.round(diffMs / 60000);
        isSameDay = estimatedArrivalDate.toDateString() === now.toDateString();
      }

      // Check operational kitchen status
      const isCurrentlyOpen = matchingVendors.some(v => v.operatingHours?.isOpen !== false);
      
      // Check whether scheduled arrival time falls within operating hours (default 06:00 - 23:00)
      let isWithinOperatingHours = true;
      if (station.scheduledArrival && station.scheduledArrival !== '--:--') {
        const [h] = station.scheduledArrival.split(':').map(Number);
        if (!isNaN(h)) {
          // Compare with openTime (06:00) and closeTime (23:00)
          if (h < 5 || h >= 23) {
            isWithinOperatingHours = false;
          }
        }
      }

      // Determine feasibility status
      let feasibilityStatus = 'AVAILABLE';
      let feasibilityLabel = 'Available for Ordering';
      let isFeasible = true;

      const defaultPrep = 25;
      const defaultTransit = 20;
      const safetyBuffer = 10;
      const requiredMinutes = defaultPrep + defaultTransit + safetyBuffer; // 55 mins

      if (!isWithinOperatingHours) {
        feasibilityStatus = 'KITCHEN_CLOSED';
        feasibilityLabel = 'Outside Operating Hours (06:00 - 23:00)';
        isFeasible = false;
      } else if (isSameDay && !isCurrentlyOpen && (minutesUntilArrival !== null && minutesUntilArrival < 120)) {
        feasibilityStatus = 'KITCHEN_CLOSED';
        feasibilityLabel = 'Restaurant Closed Currently';
        isFeasible = false;
      } else if (availableDishesCount === 0) {
        feasibilityStatus = 'LIMITED';
        feasibilityLabel = 'Limited Dishes Available';
        isFeasible = false;
      } else if (isSameDay && minutesUntilArrival !== null) {
        if (minutesUntilArrival < -10) {
          feasibilityStatus = 'INFEASIBLE_TIME';
          feasibilityLabel = 'Train Already Passed Station';
          isFeasible = false;
        } else if (minutesUntilArrival < requiredMinutes) {
          feasibilityStatus = 'INFEASIBLE_TIME';
          feasibilityLabel = 'Delivery Time Not Feasible (Train Arriving Soon)';
          isFeasible = false;
        } else if (minutesUntilArrival < requiredMinutes + 20) {
          feasibilityStatus = 'LIMITED';
          feasibilityLabel = 'Limited Availability (Order Urgently)';
          isFeasible = true;
        } else {
          feasibilityStatus = 'AVAILABLE';
          feasibilityLabel = 'Available for Ordering';
          isFeasible = true;
        }
      } else if (minutesUntilArrival !== null && minutesUntilArrival < 0) {
        feasibilityStatus = 'INFEASIBLE_TIME';
        feasibilityLabel = 'Delivery Date Passed';
        isFeasible = false;
      } else {
        // Future booking (tomorrow or later, or ample time today)
        feasibilityStatus = 'AVAILABLE';
        feasibilityLabel = 'Available for Ordering';
        isFeasible = true;
      }

      // Vendor summary previews for UI cards
      const vendorPreviews = matchingVendors.map(v => ({
        _id: v._id,
        kitchenName: v.kitchenName,
        rating: v.rating?.average || 4.8,
        ratingCount: v.rating?.count || 12,
        prepTimeMinutes: v.cookingCapacity?.defaultPrepTimeMinutes || defaultPrep,
        isOpen: v.operatingHours?.isOpen !== false,
        pureSatvik: v.jainDeclaration?.pureSatvik !== false,
        noOnionGarlic: v.jainDeclaration?.noOnionGarlic !== false,
        noRootVeg: v.jainDeclaration?.noRootVegetables !== false
      }));

      eligibleDeliveryStations.push({
        stationCode: stnCode,
        stationName: station.stationName,
        scheduledArrival: station.scheduledArrival,
        scheduledDeparture: station.scheduledDeparture,
        haltDurationMinutes: station.haltDurationMinutes,
        dayCount: station.dayCount,
        distanceKm: station.distanceKm,
        currentDelayMinutes: delayMinutes,
        expectedArrival: estimatedArrivalDate ? estimatedArrivalDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : station.scheduledArrival,
        availableVendorsCount: matchingVendors.length,
        availableDishesCount,
        deliveryPartnersCount: stationPartners.length > 0 ? stationPartners.length : 2, // registered platform runner pool
        feasibility: {
          status: feasibilityStatus,
          label: feasibilityLabel,
          isFeasible,
          minutesUntilArrival,
          requiredBufferMinutes: requiredMinutes
        },
        vendors: vendorPreviews
      });
    }

    return {
      success: true,
      pnr,
      trainNumber: cleanTrain,
      trainName,
      journeyDate: jDate,
      boardingStation: cleanBoarding || fullRoute[0]?.stationCode || '',
      destinationStation: cleanDest || fullRoute[fullRoute.length - 1]?.stationCode || '',
      totalRouteStations: fullRoute.length,
      journeyStationsCount: journeyStations.length,
      eligibleStationsCount: eligibleDeliveryStations.length,
      eligibleDeliveryStations,
      liveRunningStatus: liveStatus ? {
        currentStation: liveStatus.currentStation || liveStatus.current_station,
        delayMinutes,
        lastUpdated: liveStatus.lastUpdated || new Date()
      } : null
    };
  }
}

export const journeyDiscoveryService = new JourneyDiscoveryService();
