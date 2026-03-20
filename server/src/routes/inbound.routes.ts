import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { inboundService } from '../services/inbound.service';

const router = Router();

/** Wrap async route handler to forward errors to Express error middleware */
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// --- Zod schemas ---

const createInboundSchema = z.object({
  productCode: z.string().min(1),
  quantity: z.number().int().positive(),
  operator: z.string().min(1),
});

// --- Routes ---

/** POST /api/inbound-orders – create and confirm an inbound order */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = createInboundSchema.parse(req.body);
    const order = await inboundService.confirmInbound(
      parsed.productCode,
      parsed.quantity,
      parsed.operator,
    );
    res.status(201).json(order);
  }),
);

/** GET /api/inbound-orders – list inbound orders with optional filters */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const productCode = req.query.productCode as string | undefined;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const size = req.query.size ? Number(req.query.size) : 20;

    const result = await inboundService.listOrders(productCode, startDate, endDate, page, size);
    res.json(result);
  }),
);

export default router;
