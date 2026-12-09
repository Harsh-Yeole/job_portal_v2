import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { uuidParamSchema, validate } from '../../middleware/validate';
import {
  createCompanyHandler,
  getCompanyByIdHandler,
  listMyCompaniesHandler,
} from './companies.controller';
import { createCompanySchema } from './companies.schema';

export const companiesRouter = Router();

companiesRouter.post(
  '/',
  authenticate,
  requireRole('RECRUITER'),
  validate({ body: createCompanySchema }),
  createCompanyHandler
);

companiesRouter.get(
  '/me',
  authenticate,
  requireRole('RECRUITER'),
  listMyCompaniesHandler
);

companiesRouter.get(
  '/:id',
  validate({ params: uuidParamSchema }),
  getCompanyByIdHandler
);
