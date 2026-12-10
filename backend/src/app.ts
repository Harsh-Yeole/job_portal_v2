import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { globalErrorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  applicationsRouter,
  jobApplicationsRouter,
} from './modules/applications/applications.routes';
import { authRouter } from './modules/auth/auth.routes';
import { companiesRouter } from './modules/companies/companies.routes';
import { connectionsRouter } from './modules/connections/connections.routes';
import { jobsRouter } from './modules/jobs/jobs.routes';
import { postsRouter } from './modules/posts/posts.routes';
import { usersRouter } from './modules/users/users.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());

  const allowedOrigins = new Set([
    ...[env.CORS_ORIGIN, env.FRONTEND_URL]
      .flatMap((value) => value.split(','))
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    'https://job-portal-v2-zeta.vercel.app',
    ...(env.NODE_ENV !== 'production' ? ['http://localhost:5173'] : []),
  ]);

  const vercelDeploymentOriginPattern =
    /^https:\/\/job-portal-v2(?:-[a-z0-9-]+)?\.vercel\.app$/;

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.trim().replace(/\/+$/, '');
        if (
          allowedOrigins.has(normalized) ||
          vercelDeploymentOriginPattern.test(normalized)
        ) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/companies', companiesRouter);
  app.use('/api/jobs', jobsRouter);
  app.use('/api/jobs', jobApplicationsRouter);
  app.use('/api/applications', applicationsRouter);
  app.use('/api/connections', connectionsRouter);
  app.use('/api/posts', postsRouter);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
