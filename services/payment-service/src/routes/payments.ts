import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { getDb } from '../db';
import { getEventPublisher } from '../events';
import { loadConfig } from '../config';

const router = Router();

// ─── Validation schemas ───────────────────────────────────────────────────────

const CreatePaymentSchema = z.object({
  bookingId: z.string().min(1),
  paymentMethod: z.enum([
    'CASH',
    'CREDIT_CARD',
    'DEBIT_CARD',
    'BANK_TRANSFER',
    'UPI',
    'WALLET',
    'OTA_COLLECT',
    'OTHER',
  ]),
  amount: z.number().positive(),
  currency: z.string().length(3).optional(),
  paymentProvider: z.string().optional(),
  transactionId: z.string().optional(),
});

const RefundSchema = z.object({
  refundAmount: z.number().positive(),
  refundReason: z.string().min(1).max(500),
});

const ListPaymentsQuerySchema = z.object({
  hotelId: z.string().optional(),
  bookingId: z.string().optional(),
  paymentStatus: z
    .enum(['PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'])
    .optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

const ReconciliationQuerySchema = z.object({
  hotelId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generatePaymentReference(): string {
  return (
    'PAY-' +
    Date.now().toString(36).toUpperCase() +
    '-' +
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );
}

// ─── POST /payments ────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreatePaymentSchema.parse(req.body);
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const booking = await db.booking.findUnique({ where: { id: body.bookingId } });
    if (!booking) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (booking.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    const paymentReference = generatePaymentReference();
    const paidAt = new Date();

    const result = await db.$transaction(async (tx) => {
      // 1. Create payment
      const payment = await tx.payment.create({
        data: {
          organizationId: req.organizationId,
          hotelId: booking.hotelId,
          bookingId: body.bookingId,
          paymentReference,
          paymentMethod: body.paymentMethod,
          paymentProvider: body.paymentProvider ?? null,
          transactionId: body.transactionId ?? null,
          paymentStatus: 'SUCCESS',
          amount: new Prisma.Decimal(body.amount),
          currency: body.currency ?? booking.currency,
          paidAt,
          processedById: req.userId,
        },
      });

      // 2. Create audit
      await tx.paymentAudit.create({
        data: {
          paymentId: payment.id,
          eventType: 'SUCCESS',
          eventDescription: 'Payment processed',
          performedById: req.userId,
          metadata: { paymentReference, paymentMethod: body.paymentMethod },
        },
      });

      return payment;
    });

    res.status(201).json({
      success: true,
      data: {
        id: result.id,
        organizationId: result.organizationId,
        hotelId: result.hotelId,
        bookingId: result.bookingId,
        paymentReference: result.paymentReference,
        paymentMethod: result.paymentMethod,
        paymentProvider: result.paymentProvider,
        transactionId: result.transactionId,
        paymentStatus: result.paymentStatus,
        amount: result.amount.toNumber(),
        currency: result.currency,
        paidAt: result.paidAt,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
      },
      correlationId: req.correlationId,
    });

    void publisher.publishPaymentCompleted({
      paymentId: result.id,
      bookingId: body.bookingId,
      amount: result.amount.toNumber(),
      currency: result.currency,
      paymentMethod: body.paymentMethod,
      paidAt: paidAt.toISOString(),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /payments/reconciliation ──────────────────────────────────────────────
// Must be before /:id to avoid conflict

router.get('/reconciliation', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = ReconciliationQuerySchema.parse(req.query);
    const db = getDb();

    const startDate = new Date(query.startDate + 'T00:00:00.000Z');
    const endDate = new Date(query.endDate + 'T23:59:59.999Z');

    const [byMethod, refundAgg] = await Promise.all([
      db.payment.groupBy({
        by: ['paymentMethod'],
        where: {
          hotelId: query.hotelId,
          organizationId: req.organizationId,
          createdAt: { gte: startDate, lte: endDate },
          paymentStatus: 'SUCCESS',
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      db.refund.aggregate({
        where: {
          payment: {
            hotelId: query.hotelId,
            organizationId: req.organizationId,
            createdAt: { gte: startDate, lte: endDate },
          },
          refundStatus: 'SUCCESS',
        },
        _sum: { refundAmount: true },
      }),
    ]);

    const grossRevenue = byMethod.reduce(
      (sum, row) => sum + (row._sum.amount?.toNumber() ?? 0),
      0,
    );
    const totalRefunds = refundAgg._sum.refundAmount?.toNumber() ?? 0;
    const netRevenue = grossRevenue - totalRefunds;

    res.status(200).json({
      success: true,
      data: {
        byMethod: byMethod.map((row) => ({
          paymentMethod: row.paymentMethod,
          totalAmount: row._sum.amount?.toNumber() ?? 0,
          transactionCount: row._count.id,
        })),
        totals: {
          grossRevenue,
          totalRefunds,
          netRevenue,
        },
        period: {
          startDate: query.startDate,
          endDate: query.endDate,
        },
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /payments ─────────────────────────────────────────────────────────────

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = ListPaymentsQuerySchema.parse(req.query);
    const db = getDb();

    const where: Prisma.PaymentWhereInput = {
      organizationId: req.organizationId,
      ...(query.hotelId !== undefined ? { hotelId: query.hotelId } : {}),
      ...(query.bookingId !== undefined ? { bookingId: query.bookingId } : {}),
      ...(query.paymentStatus !== undefined ? { paymentStatus: query.paymentStatus } : {}),
    };

    const [total, payments] = await Promise.all([
      db.payment.count({ where }),
      db.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const data = payments.map((p) => ({
      id: p.id,
      bookingId: p.bookingId,
      hotelId: p.hotelId,
      paymentReference: p.paymentReference,
      paymentMethod: p.paymentMethod,
      paymentStatus: p.paymentStatus,
      amount: p.amount.toNumber(),
      currency: p.currency,
      paidAt: p.paidAt,
      createdAt: p.createdAt,
    }));

    res.status(200).json({
      success: true,
      data: {
        payments: data,
        pagination: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /payments/:id ─────────────────────────────────────────────────────────

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();

    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        audit: { orderBy: { createdAt: 'desc' } },
        refunds: true,
      },
    });

    if (!payment) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Payment not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (payment.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        id: payment.id,
        organizationId: payment.organizationId,
        hotelId: payment.hotelId,
        bookingId: payment.bookingId,
        paymentReference: payment.paymentReference,
        paymentMethod: payment.paymentMethod,
        paymentProvider: payment.paymentProvider,
        transactionId: payment.transactionId,
        paymentStatus: payment.paymentStatus,
        amount: payment.amount.toNumber(),
        currency: payment.currency,
        paidAt: payment.paidAt,
        refundedAt: payment.refundedAt,
        failureReason: payment.failureReason,
        processedById: payment.processedById,
        createdAt: payment.createdAt,
        updatedAt: payment.updatedAt,
        refunds: payment.refunds.map((r) => ({
          id: r.id,
          refundReference: r.refundReference,
          refundAmount: r.refundAmount.toNumber(),
          refundReason: r.refundReason,
          refundStatus: r.refundStatus,
          processedAt: r.processedAt,
          createdAt: r.createdAt,
        })),
        audit: payment.audit,
      },
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /payments/:id/refund ─────────────────────────────────────────────────

router.post('/:id/refund', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const body = RefundSchema.parse(req.body);
    const db = getDb();
    const config = loadConfig();
    const publisher = getEventPublisher(config.redisUrl);

    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'x-user-id header is required',
          statusCode: 401,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const payment = await db.payment.findUnique({ where: { id } });
    if (!payment) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Payment not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (payment.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (payment.paymentStatus !== 'SUCCESS' && payment.paymentStatus !== 'PARTIALLY_REFUNDED') {
      res.status(409).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot refund payment in status: ${payment.paymentStatus}`,
          statusCode: 409,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    // Compute already refunded
    const refundAgg = await db.refund.aggregate({
      where: { paymentId: id, refundStatus: 'SUCCESS' },
      _sum: { refundAmount: true },
    });

    const alreadyRefunded = refundAgg._sum.refundAmount?.toNumber() ?? 0;
    const maxRefundable = payment.amount.toNumber() - alreadyRefunded;

    if (body.refundAmount > maxRefundable) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: `Refund amount ${body.refundAmount} exceeds refundable amount ${maxRefundable}`,
          statusCode: 400,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    const refundReference =
      'REF-' + Date.now().toString(36).toUpperCase();
    const processedAt = new Date();

    const totalRefundedAfter = alreadyRefunded + body.refundAmount;
    const newStatus =
      totalRefundedAfter >= payment.amount.toNumber() ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    const result = await db.$transaction(async (tx) => {
      // 1. Create refund
      const refund = await tx.refund.create({
        data: {
          paymentId: id,
          refundReference,
          refundAmount: new Prisma.Decimal(body.refundAmount),
          refundReason: body.refundReason,
          refundStatus: 'SUCCESS',
          processedById: req.userId,
          processedAt,
        },
      });

      // 2. Update payment status
      await tx.payment.update({
        where: { id },
        data: {
          paymentStatus: newStatus,
          refundedAt: processedAt,
        },
      });

      // 3. Create audit
      await tx.paymentAudit.create({
        data: {
          paymentId: id,
          eventType: 'REFUND_SUCCESS',
          eventDescription: `Refund processed: ${body.refundReason}`,
          performedById: req.userId,
          metadata: {
            refundId: refund.id,
            refundAmount: body.refundAmount,
            refundReference,
          },
        },
      });

      return refund;
    });

    res.status(200).json({
      success: true,
      data: {
        id: result.id,
        paymentId: result.paymentId,
        refundReference: result.refundReference,
        refundAmount: result.refundAmount.toNumber(),
        refundReason: result.refundReason,
        refundStatus: result.refundStatus,
        processedAt: result.processedAt,
        createdAt: result.createdAt,
        newPaymentStatus: newStatus,
      },
      correlationId: req.correlationId,
    });

    void publisher.publishRefundCompleted({
      refundId: result.id,
      paymentId: id,
      refundAmount: result.refundAmount.toNumber(),
      currency: payment.currency,
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

export { router as paymentsRouter };
