import type { HistoricalMetric } from './types';
export type ForecastConfidence = 'LOW' | 'MEDIUM' | 'HIGH';
export interface ForecastDataPointProps {
    organizationId: string;
    hotelId: string;
    forecastDate: string;
    projectedOccupancy: number;
    projectedAdr: number;
    projectedRevPar: number;
    confidence: ForecastConfidence;
    bookingVelocity: number | null;
    competitorRateIndex: number | null;
    eventImpact: any;
    forecastedBy: string;
}
export interface ForecastInput {
    hotelId: string;
    organizationId: string;
    targetDates: string[];
    historicalMetrics: HistoricalMetric[];
    totalRooms: number;
}
export interface CancellationPredictionInput {
    hotelId: string;
    organizationId: string;
    leadTime: number;
    source: string;
    roomRate: number;
    averageHistoricalCancellationRate?: number;
}
export declare class ForecastEngine {
    generate(input: ForecastInput): ForecastDataPointProps[];
    predictCancellationProbability(input: CancellationPredictionInput): {
        probability: number;
        riskScore: number;
    };
    private computeWeightedAvgOccupancy;
    private computeWeightedAvgAdr;
    private computeBookingVelocity;
    private getSimilarDayOfWeekMetrics;
}
