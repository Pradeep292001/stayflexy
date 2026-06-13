import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getDb } from '../db';

const router = Router();

// ─── Validation schemas ───────────────────────────────────────────────────────

const BillingSummaryQuerySchema = z.object({
  organizationId: z.string().min(1),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
});

// ─── GET /billing/summary ─────────────────────────────────────────────────────

router.get('/summary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = BillingSummaryQuerySchema.parse(req.query);
    const db = getDb();

    // Compute start and end of the specified month
    const startDate = new Date(Date.UTC(query.year, query.month - 1, 1));
    const endDate = new Date(Date.UTC(query.year, query.month, 0, 23, 59, 59, 999));

    const orgId = query.organizationId;

    const [bookingAgg, paymentAgg, outstandingInvoiceCount] = await Promise.all([
      db.booking.aggregate({
        where: {
          organizationId: orgId,
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] },
          createdAt: { gte: startDate, lte: endDate },
        },
        _sum: { finalAmount: true },
        _count: { id: true },
      }),
      db.payment.aggregate({
        where: {
          organizationId: orgId,
          paymentStatus: 'SUCCESS',
          createdAt: { gte: startDate, lte: endDate },
        },
        _sum: { amount: true },
      }),
      db.invoice.count({
        where: {
          organizationId: orgId,
          invoiceStatus: 'FINALIZED',
          createdAt: { gte: startDate, lte: endDate },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        organizationId: orgId,
        period: {
          month: query.month,
          year: query.year,
          startDate: startDate.toISOString().slice(0, 10),
          endDate: endDate.toISOString().slice(0, 10),
        },
        bookings: {
          count: bookingAgg._count.id,
          totalRevenue: bookingAgg._sum.finalAmount?.toNumber() ?? 0,
        },
        payments: {
          totalCollected: paymentAgg._sum.amount?.toNumber() ?? 0,
        },
        invoices: {
          outstandingCount: outstandingInvoiceCount,
        },
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

export { router as billingRouter };
