import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { Clock, systemClock } from './config/clock';
import { getEnvConfig } from './config/env';
import { prisma } from './config/prisma';
import { NotFoundError } from './errors/AppError';
import { errorHandler } from './middleware/errorHandler';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createBookingsRouter } from './modules/bookings/booking.routes';
import { createEventsRouter } from './modules/events/event.routes';

export interface AppDependencies {
  clock?: Clock;
}

/**
 * Express application factory so integration tests can construct isolated instances
 * with custom dependencies (such as a deterministic Clock) without binding a port.
 */
export function createApp(deps: AppDependencies = {}): Express {
  const env = getEnvConfig();
  const clock = deps.clock ?? systemClock;
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'ok', database: 'connected' });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/events', createEventsRouter(clock));
  app.use('/api/bookings', createBookingsRouter(clock));

  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError('Route not found'));
  });

  app.use(errorHandler);

  return app;
}
