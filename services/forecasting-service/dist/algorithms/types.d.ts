export interface HistoricalMetric {
    date: string;
    occupancyRate: number;
    adr: number;
    revpar: number;
    bookingCount: number;
    cancellationRate?: number;
}
