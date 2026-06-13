"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaForecastRepository = void 0;
class PrismaForecastRepository {
    db;
    get repo() { return this.db['forecastDataPoint']; }
    constructor(db) {
        this.db = db;
    }
    async findByHotelAndDate(hotelId, forecastDate) {
        const raw = await this.repo.findUnique({ where: { hotelId_forecastDate: { hotelId, forecastDate } } });
        return raw;
    }
    async findByHotelAndDateRange(hotelId, from, to) {
        const rows = await this.repo.findMany({
            where: { hotelId, forecastDate: { gte: from, lte: to } },
            orderBy: { forecastDate: 'asc' },
        });
        return rows;
    }
    async upsertMany(data) {
        let count = 0;
        for (const d of data) {
            await this.repo.upsert({
                where: { hotelId_forecastDate: { hotelId: d.hotelId, forecastDate: d.forecastDate } },
                create: d,
                update: {
                    projectedOccupancy: d.projectedOccupancy,
                    projectedAdr: d.projectedAdr,
                    projectedRevPar: d.projectedRevPar,
                    confidence: d.confidence,
                    bookingVelocity: d.bookingVelocity,
                    competitorRateIndex: d.competitorRateIndex,
                    eventImpact: d.eventImpact || {},
                    forecastedBy: d.forecastedBy,
                },
            });
            count++;
        }
        return count;
    }
}
exports.PrismaForecastRepository = PrismaForecastRepository;
//# sourceMappingURL=PrismaForecastRepository.js.map