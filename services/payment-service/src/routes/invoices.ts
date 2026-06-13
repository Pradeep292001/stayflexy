import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { getDb } from '../db';

const router = Router();

// ─── Validation schemas ───────────────────────────────────────────────────────

const InvoiceItemSchema = z.object({
  itemType: z.enum([
    'ROOM_CHARGE',
    'TAX',
    'DISCOUNT',
    'SERVICE_CHARGE',
    'FOOD_BEVERAGE',
    'LAUNDRY',
    'TRANSPORT',
    'OTHER',
  ]),
  itemName: z.string().min(1).max(255),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});

const CreateInvoiceSchema = z.object({
  bookingId: z.string().min(1),
  items: z.array(InvoiceItemSchema).min(1),
  notes: z.string().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const ListInvoicesQuerySchema = z.object({
  bookingId: z.string().optional(),
  hotelId: z.string().optional(),
  invoiceStatus: z.enum(['DRAFT', 'FINALIZED', 'PAID', 'VOID']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function serializeInvoice(
  invoice: Prisma.InvoiceGetPayload<{ include: { items: true } }>,
) {
  return {
    id: invoice.id,
    organizationId: invoice.organizationId,
    hotelId: invoice.hotelId,
    bookingId: invoice.bookingId,
    invoiceNumber: invoice.invoiceNumber,
    invoiceStatus: invoice.invoiceStatus,
    subtotal: invoice.subtotal.toNumber(),
    taxAmount: invoice.taxAmount.toNumber(),
    discountAmount: invoice.discountAmount.toNumber(),
    totalAmount: invoice.totalAmount.toNumber(),
    currency: invoice.currency,
    issuedAt: invoice.issuedAt,
    dueDate: invoice.dueDate,
    notes: invoice.notes,
    createdById: invoice.createdById,
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt,
    items: invoice.items.map((item) => ({
      id: item.id,
      itemType: item.itemType,
      itemName: item.itemName,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toNumber(),
      totalPrice: item.totalPrice.toNumber(),
      taxRate: item.taxRate.toNumber(),
      createdAt: item.createdAt,
    })),
  };
}

// ─── POST /invoices ────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreateInvoiceSchema.parse(req.body);
    const db = getDb();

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

    // Get hotel for code generation
    const hotel = await db.hotel.findUnique({
      where: { id: booking.hotelId },
      select: { hotelCode: true, id: true },
    });

    const hotelCode = hotel?.hotelCode ?? hotel?.id.slice(0, 6).toUpperCase() ?? 'HTL';

    // Compute amounts
    const subtotalNum = body.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    const taxAmountNum = Math.round(subtotalNum * 0.18 * 100) / 100;
    const totalAmountNum = Math.round((subtotalNum + taxAmountNum) * 100) / 100;

    const invoiceNumber =
      'INV-' + hotelCode + '-' + Date.now().toString(36).toUpperCase();

    const result = await db.$transaction(async (tx) => {
      // 1. Create invoice
      const invoice = await tx.invoice.create({
        data: {
          organizationId: req.organizationId,
          hotelId: booking.hotelId,
          bookingId: body.bookingId,
          invoiceNumber,
          invoiceStatus: 'DRAFT',
          subtotal: new Prisma.Decimal(subtotalNum),
          taxAmount: new Prisma.Decimal(taxAmountNum),
          discountAmount: new Prisma.Decimal(0),
          totalAmount: new Prisma.Decimal(totalAmountNum),
          currency: 'USD',
          notes: body.notes ?? null,
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
          createdById: req.userId,
        },
      });

      // 2. Create invoice items
      await tx.invoiceItem.createMany({
        data: body.items.map((item) => ({
          invoiceId: invoice.id,
          itemType: item.itemType,
          itemName: item.itemName,
          quantity: item.quantity,
          unitPrice: new Prisma.Decimal(item.unitPrice),
          totalPrice: new Prisma.Decimal(
            Math.round(item.quantity * item.unitPrice * 100) / 100,
          ),
          taxRate: new Prisma.Decimal(0.18),
        })),
      });

      return invoice;
    });

    const fullInvoice = await db.invoice.findUniqueOrThrow({
      where: { id: result.id },
      include: { items: true },
    });

    res.status(201).json({
      success: true,
      data: serializeInvoice(fullInvoice),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /invoices ─────────────────────────────────────────────────────────────

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = ListInvoicesQuerySchema.parse(req.query);
    const db = getDb();

    const where: Prisma.InvoiceWhereInput = {
      organizationId: req.organizationId,
      ...(query.bookingId !== undefined ? { bookingId: query.bookingId } : {}),
      ...(query.hotelId !== undefined ? { hotelId: query.hotelId } : {}),
      ...(query.invoiceStatus !== undefined ? { invoiceStatus: query.invoiceStatus } : {}),
    };

    const [total, invoices] = await Promise.all([
      db.invoice.count({ where }),
      db.invoice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { items: true },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        invoices: invoices.map(serializeInvoice),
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

// ─── GET /invoices/:id ─────────────────────────────────────────────────────────

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!invoice) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Invoice not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (invoice.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: serializeInvoice(invoice),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /invoices/:id/finalize ───────────────────────────────────────────────

router.post('/:id/finalize', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!invoice) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Invoice not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (invoice.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (invoice.invoiceStatus !== 'DRAFT') {
      res.status(409).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot finalize invoice in status: ${invoice.invoiceStatus}`,
          statusCode: 409,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    await db.invoice.update({
      where: { id },
      data: { invoiceStatus: 'FINALIZED', issuedAt: new Date() },
    });

    const updated = await db.invoice.findUniqueOrThrow({
      where: { id },
      include: { items: true },
    });

    res.status(200).json({
      success: true,
      data: serializeInvoice(updated),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /invoices/:id/void ───────────────────────────────────────────────────

router.post('/:id/void', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as { id: string };
    const db = getDb();

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!invoice) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Invoice not found', statusCode: 404 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (invoice.organizationId !== req.organizationId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
        correlationId: req.correlationId,
      });
      return;
    }

    if (invoice.invoiceStatus !== 'FINALIZED') {
      res.status(409).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Cannot void invoice in status: ${invoice.invoiceStatus}. Only FINALIZED invoices can be voided.`,
          statusCode: 409,
        },
        correlationId: req.correlationId,
      });
      return;
    }

    await db.invoice.update({
      where: { id },
      data: { invoiceStatus: 'VOID' },
    });

    const updated = await db.invoice.findUniqueOrThrow({
      where: { id },
      include: { items: true },
    });

    res.status(200).json({
      success: true,
      data: serializeInvoice(updated),
      correlationId: req.correlationId,
    });
  } catch (err) {
    next(err);
  }
});

export { router as invoicesRouter };
