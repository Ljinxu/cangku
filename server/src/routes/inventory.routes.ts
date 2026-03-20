import { Router, Request, Response, NextFunction } from 'express';
import { inventoryService } from '../services/inventory.service';

const router = Router();

/** Wrap async route handler to forward errors to Express error middleware */
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// --- Routes ---

/** GET /api/inventory – inventory overview with optional filters */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const category = req.query.category as string | undefined;
    const sortBy = (req.query.sortBy as string) || 'quantity';
    const order = (req.query.order as 'asc' | 'desc') || 'desc';
    const page = req.query.page ? Number(req.query.page) : 1;
    const size = req.query.size ? Number(req.query.size) : 20;

    const result = await inventoryService.getOverview(category, sortBy, order, page, size);
    res.json(result);
  }),
);

/** GET /api/inventory/:code – single product inventory detail */
router.get(
  '/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const detail = await inventoryService.getDetail(req.params.code as string);
    res.json(detail);
  }),
);

export default router;
