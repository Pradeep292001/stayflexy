import type { PrismaClient } from '@stayflexi/shared-database';
import type { ForecastDataPointProps } from '../../algorithms/ForecastEngine';
export declare class PrismaForecastRepository {
    private readonly db;
    private get repo();
    constructor(db: PrismaClient);
    findByHotelAndDate(hotelId: string, forecastDate: string): Promise<any | null>;
    findByHotelAndDateRange(hotelId: string, from: string, to: string): Promise<any[]>;
    upsertMany(data: Omit<ForecastDataPointProps, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<number>;
}
