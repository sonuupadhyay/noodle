import { roundpayProvider } from './roundpay.provider.js';

export class RailwayService {
  constructor(provider = roundpayProvider) {
    this.provider = provider;
  }

  async verifyPNR(pnr) {
    return this.provider.verifyPNR(pnr);
  }

  async searchTrain(query) {
    return this.provider.searchTrain(query);
  }

  async getTrainSchedule(trainNumber) {
    return this.provider.getTrainSchedule(trainNumber);
  }

  async searchStation(query) {
    return this.provider.searchStation(query);
  }

  async getLiveTrainStatus(trainNumber, stationCode) {
    return this.provider.getLiveTrainStatus(trainNumber, stationCode);
  }
}

export const railwayService = new RailwayService();

