import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

const router = Router();

const MetricsSchema = z.object({
  hotelId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const ForecastSchema = z.object({
  hotelId: z.string().min(1),
  days: z.coerce.number().int().positive().max(365).default(30),
});

const OccupancySchema = z.object({
  hotelId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function daysBetween(start: string, end: string): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.max(
    1,
    Math.round((new Date(end).getTime() - new Date(start).getTime()) / msPerDay)
  );
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toDateStr(date: Date): string {
  return date.toISOString().split('T')[0] ?? '';
}

// GET /revenue/metrics
router.get('/metrics', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = MetricsSchema.parse({
      hotelId: req.query['hotelId'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
    });

    const db = getDb();

    const dateFilter = {
      gte: new Date(query.startDate),
      lte: new Date(query.endDate),
    };

    // Try RevenueMetric first
    const revenueMetrics = await db.revenueMetric.findMany({
      where: {
        hotelId: query.hotelId,
        metricDate: dateFilter,
      },
      orderBy: { metricDate: 'asc' },
    });

    if (revenueMetrics.length > 0) {
      const totalRevenue = revenueMetrics.reduce(
        (acc, m) => acc + m.totalRevenue.toNumber(),
        0
      );
      const totalBookings = revenueMetrics.reduce((acc, m) => acc + m.bookingCount, 0);
      const avgOccupancy =
        revenueMetrics.reduce((acc, m) => acc + m.occupancyRate.toNumber(), 0) /
        revenueMetrics.length;
      const avgADR =
        revenueMetrics.reduce((acc, m) => acc + m.adr.toNumber(), 0) / revenueMetrics.length;
      const avgRevPAR =
        revenueMetrics.reduce((acc, m) => acc + m.revpar.toNumber(), 0) / revenueMetrics.length;

      res.json({
        source: 'revenue_metrics',
        totalRevenue,
        averageBookingValue: totalBookings > 0 ? totalRevenue / totalBookings : 0,
        occupancyRate: avgOccupancy,
        revPAR: avgRevPAR,
        ADR: avgADR,
        dailyMetrics: revenueMetrics.map((m) => ({
          date: toDateStr(m.metricDate),
          occupancyRate: m.occupancyRate.toNumber(),
          adr: m.adr.toNumber(),
          revpar: m.revpar.toNumber(),
          totalRevenue: m.totalRevenue.toNumber(),
          bookingCount: m.bookingCount,
        })),
      });
      return;
    }

    // Fallback: compute from payments and hotel
    const [paymentAgg, bookingAgg, hotel] = await Promise.all([
      db.payment.aggregate({
        where: {
          hotelId: query.hotelId,
          paymentStatus: 'SUCCESS',
          createdAt: dateFilter,
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      db.booking.aggregate({
        where: {
          hotelId: query.hotelId,
          createdAt: dateFilter,
          deletedAt: null,
        },
        _count: { id: true },
      }),
      db.hotel.findUnique({
        where: { id: query.hotelId },
        select: { totalRooms: true },
      }),
    ]);

    const totalRevenue = paymentAgg._sum.amount != null ? paymentAgg._sum.amount.toNumber() : 0;
    const totalBookings = bookingAgg._count.id;
    const totalRooms = hotel?.totalRooms ?? 1;
    const nights = daysBetween(query.startDate, query.endDate);
    const availableRoomNights = totalRooms * nights;
    const occupancyRate =
      availableRoomNights > 0 ? Math.min(totalBookings / availableRoomNights, 1) : 0;
    const ADR = totalBookings > 0 ? totalRevenue / totalBookings : 0;
    const revPAR = ADR * occupancyRate;

    res.json({
      source: 'computed',
      totalRevenue,
      averageBookingValue: totalBookings > 0 ? totalRevenue / totalBookings : 0,
      occupancyRate,
      revPAR,
      ADR,
    });
  } catch (err) {
    next(err);
  }
});

// GET /revenue/forecast
router.get('/forecast', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = ForecastSchema.parse({
      hotelId: req.query['hotelId'],
      days: req.query['days'],
    });

    const db = getDb();

    const thirtyDaysAgo = addDays(new Date(), -30);

    const recentBookings = await db.booking.findMany({
      where: {
        hotelId: query.hotelId,
        status: 'CHECKED_OUT',
        createdAt: { gte: thirtyDaysAgo },
      },
      select: { finalAmount: true, createdAt: true },
    });

    // Compute daily totals over last 30 days
    const dailyTotals: Record<string, number> = {};
    for (const b of recentBookings) {
      const dateKey = toDateStr(b.createdAt);
      dailyTotals[dateKey] = (dailyTotals[dateKey] ?? 0) + b.finalAmount.toNumber();
    }

    const days = Object.keys(dailyTotals);
    const avgDailyRevenue =
      days.length > 0
        ? Object.values(dailyTotals).reduce((a, v) => a + v, 0) / days.length
        : 0;

    const forecast: Array<{ date: string; estimatedRevenue: number; confidence: number }> = [];
    const today = new Date();

    for (let i = 1; i <= query.days; i++) {
      const futureDate = addDays(today, i);
      const estimatedRevenue = avgDailyRevenue * Math.pow(1.02, i / 30);
      const confidence = Math.max(0.3, 0.9 - i * 0.015);
      forecast.push({
        date: toDateStr(futureDate),
        estimatedRevenue: Math.round(estimatedRevenue * 100) / 100,
        confidence: Math.round(confidence * 100) / 100,
      });
    }

    res.json({
      hotelId: query.hotelId,
      basedOnDays: days.length,
      avgDailyRevenue: Math.round(avgDailyRevenue * 100) / 100,
      forecast,
    });
  } catch (err) {
    next(err);
  }
});

// GET /revenue/occupancy
router.get('/occupancy', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = OccupancySchema.parse({
      hotelId: req.query['hotelId'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
    });

    const db = getDb();

    const hotel = await db.hotel.findUnique({
      where: { id: query.hotelId },
      select: { totalRooms: true },
    });

    const totalRooms = hotel?.totalRooms ?? 0;

    // Enumerate each day in range
    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);
    const occupancy: Array<{ date: string; occupied: number; total: number; rate: number }> = [];

    const current = new Date(startDate);
    while (current < endDate) {
      const dayStart = new Date(current);
      const dayEnd = addDays(current, 1);

      const occupied = await db.bookingRoom.count({
        where: {
          hotelId: query.hotelId,
          booking: {
            status: 'CHECKED_IN',
            deletedAt: null,
          },
          checkInDate: { lte: dayEnd },
          checkOutDate: { gt: dayStart },
        },
      });

      occupancy.push({
        date: toDateStr(current),
        occupied,
        total: totalRooms,
        rate: totalRooms > 0 ? Math.round((occupied / totalRooms) * 10000) / 100 : 0,
      });

      current.setDate(current.getDate() + 1);
    }

    res.json({
      hotelId: query.hotelId,
      totalRooms,
      startDate: query.startDate,
      endDate: query.endDate,
      occupancy,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
