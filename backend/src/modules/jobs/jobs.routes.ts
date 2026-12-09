import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { uploadResume } from '../../middleware/upload';
import { uuidParamSchema, validate } from '../../middleware/validate';
import {
  createJobHandler,
  getJobByIdHandler,
  listMyJobsHandler,
  recommendJobsHandler,
  searchJobsHandler,
} from './jobs.controller';
import {
  createJobSchema,
  recommendedJobsQuerySchema,
  searchJobsQuerySchema,
} from './jobs.schema';

export const jobsRouter = Router();

jobsRouter.post(
  '/',
  authenticate,
  requireRole('RECRUITER'),
  validate({ body: createJobSchema }),
  createJobHandler
);

jobsRouter.get(
  '/me',
  authenticate,
  requireRole('RECRUITER'),
  listMyJobsHandler
);

jobsRouter.post(
  '/recommended',
  authenticate,
  requireRole('STUDENT'),
  uploadResume.single('resume'),
  validate({ query: recommendedJobsQuerySchema }),
  recommendJobsHandler
);

jobsRouter.get(
  '/',
  validate({ query: searchJobsQuerySchema }),
  searchJobsHandler
);

jobsRouter.get(
  '/:id',
  validate({ params: uuidParamSchema }),
  getJobByIdHandler
);
