import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { ZodError } from 'zod';
import { AppError, ApiError } from './errors';
import productRoutes from './routes/product.routes';
import inboundRoutes from './routes/inbound.routes';
import outboundRoutes from './routes/outbound.routes';
import inventoryRoutes from './routes/inventory.routes';
import statisticsRoutes from './routes/statistics.routes';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Routes
app.use('/api/products', productRoutes);
app.use('/api/inbound-orders', inboundRoutes);
app.use('/api/outbound-orders', outboundRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/statistics', statisticsRoutes);

// In production / Electron, serve the built frontend
if (process.env.NODE_ENV === 'production' || process.env.ELECTRON === 'true') {
  const clientDist = process.env.CLIENT_DIST_PATH || path.join(__dirname, '../../client-dist');
  app.use(express.static(clientDist));
  // SPA fallback: any non-API route returns index.html
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    const apiError: ApiError = {
      code: 'VALIDATION_ERROR',
      message: '请求参数校验失败',
      details: (err as ZodError).errors,
    };
    res.status(400).json(apiError);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json(err.toApiError());
    return;
  }

  console.error('Unhandled error:', err);

  const apiError: ApiError = {
    code: 'INTERNAL_ERROR',
    message: '服务器内部错误',
  };
  res.status(500).json(apiError);
});

/**
 * Start the Express server on the given port.
 * Returns the HTTP server instance so it can be closed later.
 */
export function startServer(port: number = 3000) {
  return app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

// When run directly (not imported by Electron), start immediately
if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  startServer(PORT);
}

export default app;
