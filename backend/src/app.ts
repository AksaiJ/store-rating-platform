import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import adminRoutes from './routes/adminRoutes';
import authRoutes from './routes/authRoutes';
import ownerRoutes from './routes/ownerRoutes';
import storeRoutes from './routes/storeRoutes';
import { errorHandler } from './utils/errors';

export function createApp(): express.Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/stores', storeRoutes);
  app.use('/api/owner', ownerRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found.',
    });
  });

  app.use(errorHandler);

  return app;
}
