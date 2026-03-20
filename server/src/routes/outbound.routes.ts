import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { outboundService } from '../services/outbound.service';

const router = Router();

/** Wrap async route handler to forward errors to Express error middleware */
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// --- Zod schemas ---

const createOutboundSchema = z.object({
  productCode: z.string().min(1),
  quantity: z.number().int().positive(),
  operator: z.string().min(1),
});

// --- Routes ---

/** POST /api/outbound-orders – create and confirm an outbound order */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = createOutboundSchema.parse(req.body);
    const order = await outboundService.confirmOutbound(
      parsed.productCode,
      parsed.quantity,
      parsed.operator,
    );
    res.status(201).json(order);
  }),
);

/** GET /api/outbound-orders – list outbound orders with optional filters */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const productCode = req.query.productCode as string | undefined;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const size = req.query.size ? Number(req.query.size) : 20;

    const result = await outboundService.listOrders(productCode, startDate, endDate, page, size);
    res.json(result);
  }),
);

export default router;
