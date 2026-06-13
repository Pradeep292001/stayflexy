import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

const router = Router();

const BookingAnalyticsSchema = z.object({
  hotelId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  organizationId: z.string().optional(),
});

const PaymentAnalyticsSchema = z.object({
  hotelId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const OTAAnalyticsSchema = z.object({
  hotelId: z.string().min(1),
  providerId: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const OperationsAnalyticsSchema = z.object({
  hotelId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// GET /analytics/bookings
router.get('/bookings', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orgId = req.headers['x-organization-id'] as string | undefined;
    const query = BookingAnalyticsSchema.parse({
      hotelId: req.query['hotelId'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
      organizationId: req.query['organizationId'] ?? orgId,
    });

    const db = getDb();

    const baseWhere = {
      hotelId: query.hotelId,
      ...(query.organizationId ? { organizationId: query.organizationId } : {}),
      createdAt: {
        gte: new Date(query.startDate),
        lte: new Date(query.endDate),
      },
      deletedAt: null,
    };

    const [byStatus, totalCount] = await Promise.all([
      db.booking.groupBy({
        by: ['status'],
        where: baseWhere,
        _count: { id: true },
        _sum: { finalAmount: true },
      }),
      db.booking.count({ where: baseWhere }),
    ]);

    const byStatusMapped = byStatus.map((row) => ({
      status: row.status,
      count: row._count.id,
      revenue: row._sum.finalAmount != null ? row._sum.finalAmount.toNumber() : 0,
    }));

    const totalRevenue = byStatusMapped.reduce((acc, r) => acc + r.revenue, 0);
    const averageValue = totalCount > 0 ? totalRevenue / totalCount : 0;

    res.json({
      byStatus: byStatusMapped,
      totals: {
        totalBookings: totalCount,
        totalRevenue,
        averageValue,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /analytics/payments
router.get('/payments', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = PaymentAnalyticsSchema.parse({
      hotelId: req.query['hotelId'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
    });

    const db = getDb();

    const dateFilter = {
      gte: new Date(query.startDate),
      lte: new Date(query.endDate),
    };

    const [byMethod, refundAgg] = await Promise.all([
      db.payment.groupBy({
        by: ['paymentMethod'],
        where: {
          hotelId: query.hotelId,
          paymentStatus: 'SUCCESS',
          createdAt: dateFilter,
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      db.refund.aggregate({
        where: {
          payment: {
            hotelId: query.hotelId,
            createdAt: dateFilter,
          },
        },
        _sum: { refundAmount: true },
      }),
    ]);

    const byMethodMapped = byMethod.map((row) => ({
      paymentMethod: row.paymentMethod,
      count: row._count.id,
      amount: row._sum.amount != null ? row._sum.amount.toNumber() : 0,
    }));

    const totalCollected = byMethodMapped.reduce((acc, r) => acc + r.amount, 0);
    const totalRefunded =
      refundAgg._sum.refundAmount != null ? refundAgg._sum.refundAmount.toNumber() : 0;

    res.json({
      byMethod: byMethodMapped,
      totals: {
        collected: totalCollected,
        refunded: totalRefunded,
        net: totalCollected - totalRefunded,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /analytics/ota
router.get('/ota', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = OTAAnalyticsSchema.parse({
      hotelId: req.query['hotelId'],
      providerId: req.query['providerId'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
    });

    const db = getDb();

    const dateFilter = {
      gte: new Date(query.startDate),
      lte: new Date(query.endDate),
    };

    const [syncJobStats, reservationStats] = await Promise.all([
      db.syncJob.groupBy({
        by: ['syncType', 'syncStatus'],
        where: {
          hotelId: query.hotelId,
          ...(query.providerId ? { providerId: query.providerId } : {}),
          createdAt: dateFilter,
        },
        _count: { id: true },
      }),
      db.oTAReservation.groupBy({
        by: ['syncStatus'],
        where: {
          hotelId: query.hotelId,
          ...(query.providerId ? { providerId: query.providerId } : {}),
          createdAt: dateFilter,
        },
        _count: { id: true },
      }),
    ]);

    const syncSummary = syncJobStats.map((row) => ({
      syncType: row.syncType,
      syncStatus: row.syncStatus,
      count: row._count.id,
    }));

    const reservationSummary = reservationStats.map((row) => ({
      syncStatus: row.syncStatus,
      count: row._count.id,
    }));

    const totalSyncs = syncSummary.reduce((acc, r) => acc + r.count, 0);
    const successfulSyncs = syncSummary
      .filter((r) => r.syncStatus === 'SUCCESS')
      .reduce((acc, r) => acc + r.count, 0);

    res.json({
      syncJobs: syncSummary,
      reservations: reservationSummary,
      performance: {
        totalSyncs,
        successfulSyncs,
        successRate: totalSyncs > 0 ? Math.round((successfulSyncs / totalSyncs) * 100) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /analytics/operations
router.get('/operations', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = OperationsAnalyticsSchema.parse({
      hotelId: req.query['hotelId'],
      date: req.query['date'],
    });

    const db = getDb();

    const dayStart = new Date(query.date);
    const dayEnd = new Date(query.date);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const [housekeepingByStatus, maintenanceByStatus] = await Promise.all([
      db.housekeepingTask.groupBy({
        by: ['taskStatus'],
        where: {
          hotelId: query.hotelId,
          createdAt: { gte: dayStart, lt: dayEnd },
        },
        _count: { id: true },
      }),
      db.maintenanceTicket.groupBy({
        by: ['ticketStatus'],
        where: {
          hotelId: query.hotelId,
          createdAt: { gte: dayStart, lt: dayEnd },
        },
        _count: { id: true },
      }),
    ]);

    res.json({
      date: query.date,
      hotelId: query.hotelId,
      housekeeping: housekeepingByStatus.map((r) => ({
        status: r.taskStatus,
        count: r._count.id,
      })),
      maintenance: maintenanceByStatus.map((r) => ({
        status: r.ticketStatus,
        count: r._count.id,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
