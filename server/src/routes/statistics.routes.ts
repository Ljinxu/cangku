import { Router, Request, Response, NextFunction } from 'express';
import { statisticsService, Granularity } from '../services/statistics.service';

const router = Router();

/** Wrap async route handler to forward errors to Express error middleware */
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// --- Routes ---

/** GET /api/statistics/summary – aggregated inbound/outbound summary */
router.get(
  '/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const startDate = new Date(req.query.startDate as string);
    const endDate = new Date(req.query.endDate as string);
    const granularity: Granularity = (req.query.granularity as Granularity) || 'day';

    const result = await statisticsService.getSummary(startDate, endDate, granularity);
    res.json(result);
  }),
);

/** GET /api/statistics/product/:code – single product inbound/outbound detail */
router.get(
  '/product/:code',
  asyncHandler(async (req: Request, res: Response) => {
    const startDate = new Date(req.query.startDate as string);
    const endDate = new Date(req.query.endDate as string);

    const result = await statisticsService.getProductDetail(req.params.code as string, startDate, endDate);
    res.json(result);
  }),
);

/** GET /api/statistics/export – export summary as Excel file */
router.get(
  '/export',
  asyncHandler(async (req: Request, res: Response) => {
    const startDate = new Date(req.query.startDate as string);
    const endDate = new Date(req.query.endDate as string);
    const granularity: Granularity = (req.query.granularity as Granularity) || 'day';

    const buffer = await statisticsService.exportExcel(startDate, endDate, granularity);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="statistics_${req.query.startDate}_${req.query.endDate}.xlsx"`,
    );
    res.send(buffer);
  }),
);

export default router;
