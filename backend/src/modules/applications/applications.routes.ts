import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { uploadResume } from '../../middleware/upload';
import { uuidParamSchema, validate } from '../../middleware/validate';
import {
  applyToJobHandler,
  listJobApplicationsHandler,
  listMyApplicationsHandler,
  updateApplicationStatusHandler,
} from './applications.controller';
import { updateApplicationStatusSchema } from './applications.schema';

export const applicationsRouter = Router();

applicationsRouter.get(
  '/me',
  authenticate,
  requireRole('STUDENT'),
  listMyApplicationsHandler
);

applicationsRouter.patch(
  '/:id/status',
  authenticate,
  requireRole('RECRUITER'),
  validate({
    params: uuidParamSchema,
    body: updateApplicationStatusSchema,
  }),
  updateApplicationStatusHandler
);

/**
 * Job-scoped application routes mounted under `/api/jobs`.
 */
export const jobApplicationsRouter = Router();

jobApplicationsRouter.post(
  '/:id/apply',
  authenticate,
  requireRole('STUDENT'),
  validate({ params: uuidParamSchema }),
  uploadResume.single('resume'),
  applyToJobHandler
);

jobApplicationsRouter.get(
  '/:id/applications',
  authenticate,
  requireRole('RECRUITER'),
  validate({ params: uuidParamSchema }),
  listJobApplicationsHandler
);
