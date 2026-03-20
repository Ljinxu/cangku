import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { productService } from '../services/product.service';

const router = Router();

/** Wrap async route handler to forward errors to Express error middleware */
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// --- Zod schemas ---

const createProductSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  unit: z.string().min(1),
  remark: z.string().optional(),
});

const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  unit: z.string().min(1).optional(),
  remark: z.string().optional(),
});

// --- Routes ---

/** GET /api/products – list with optional keyword, category, page, size */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const keyword = req.query.keyword as string | undefined;
    const category = req.query.category as string | undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const size = req.query.size ? Number(req.query.size) : 20;

    const result = await productService.search(keyword, category, page, size);
    res.json(result);
  }),
);

/** GET /api/products/:code – find by code */
router.get(
  '/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.findByCode(req.params.code as string);
    res.json(product);
  }),
);

/** POST /api/products – create */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = createProductSchema.parse(req.body);
    const product = await productService.create(parsed);
    res.status(201).json(product);
  }),
);

/** PUT /api/products/:code – update */
router.put(
  '/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = updateProductSchema.parse(req.body);
    const product = await productService.update(req.params.code as string, parsed);
    res.json(product);
  }),
);

/** DELETE /api/products/:code – delete */
router.delete(
  '/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.delete(req.params.code as string);
    res.json(product);
  }),
);

export default router;
