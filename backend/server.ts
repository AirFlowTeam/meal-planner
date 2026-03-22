import express from 'express';
import cors from 'cors';
import { ENV, validateEnv } from '../config/env';
import { closeDb } from '../database/db';
import { logger } from './utils/logger';

import { generateMealPlanRouter } from './routes/generateMealPlan';
import { regenerateMealPlanRouter } from './routes/regenerateMealPlan';
import { confirmMealPlanRouter } from './routes/confirmMealPlan';
import { downloadPdfRouter } from './routes/downloadPdf';
import { searchProductsRouter } from './routes/searchProducts';

validateEnv();

const app = express();

app.use(cors({ origin: ENV.CORS_ORIGIN }));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// API routes
app.use('/api/generate', generateMealPlanRouter);
app.use('/api/regenerate', regenerateMealPlanRouter);
app.use('/api/confirm', confirmMealPlanRouter);
app.use('/api/pdf', downloadPdfRouter);
app.use('/api/search', searchProductsRouter);

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error', { message: err.message });
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(ENV.PORT, () => {
  logger.info(`Server running on http://localhost:${ENV.PORT}`);
});

function shutdown() {
  logger.info('Shutting down...');
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default app;
