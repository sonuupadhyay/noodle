import { railkitProvider } from './railkit.provider.js';
import { roundpayProvider } from './roundpay.provider.js';

export class RailwayService {
  constructor(provider = railkitProvider) {
    this.provider = provider;
    this.legacyProvider = roundpayProvider;
  }

  // Health
  async checkHealth(options = {}) {
    return this.provider.checkHealth(options);
  }

  // PNR
  async verifyPNR(pnr, userId = null) {
    return this.provider.checkPNRStatus(pnr, userId);
  }

  async checkPNRStatus(pnr, userId = null) {
    return this.provider.checkPNRStatus(pnr, userId);
  }

  // Trains
  async searchTrain(query, userId = null) {
    return this.provider.searchTrains(query, userId);
  }

  async getTrainInfo(trainNumber) {
    return this.provider.getTrainInfo(trainNumber);
  }

  async getTrainSchedule(trainNumber) {
    return this.provider.getTrainInfo(trainNumber);
  }

  async trackTrain(trainNumber, date) {
    return this.provider.trackTrain(trainNumber, date);
  }

  async trackTrainV2(trainNumber, date) {
    return this.provider.trackTrainV2(trainNumber, date);
  }

  async getTrainHistory(trainNumber, date, options = {}) {
    return this.provider.getTrainHistory(trainNumber, date, options);
  }

  async getLiveTrainStatus(trainNumber, stationCode, date) {
    return this.provider.trackTrain(trainNumber, date);
  }

  async searchTrainBetweenStations(from, to, date, userId = null) {
    return this.provider.searchTrainBetweenStations(from, to, date, userId);
  }

  async getTrainDelays(trainNumber, options = {}) {
    return this.provider.getTrainDelays(trainNumber, options);
  }

  async getLiveTrainMap(trainNumber, date) {
    return this.provider.getLiveTrainMap(trainNumber, date);
  }

  // Stations
  async searchStation(query, userId = null) {
    return this.provider.searchStations(query, userId);
  }

  async getStationByCode(code) {
    return this.provider.stationByCode(code);
  }

  async getStationAmenities(code) {
    return this.provider.stationAmenities(code);
  }

  async getLiveAtStation(code, hours) {
    return this.provider.liveAtStation(code, hours);
  }

  async getStationTimetable(code) {
    return this.provider.trainTimetableAtStation(code);
  }

  async getStationRoutes(from, to) {
    return this.provider.stationRoutes(from, to);
  }

  // Journey & Booking
  async getAvailability(trainNo, from, to, date, travelClass, quota) {
    return this.provider.getAvailability(trainNo, from, to, date, travelClass, quota);
  }

  async fareLookup(trainNo, from, to, date, travelClass, quota) {
    return this.provider.fareLookup(trainNo, from, to, date, travelClass, quota);
  }

  async getCancelledTrains(date) {
    return this.provider.cancelList(date);
  }

  // Monitoring
  async getAdminMonitoringStats(days) {
    return this.provider.getAdminMonitoringStats(days);
  }
}

export const railwayService = new RailwayService();

