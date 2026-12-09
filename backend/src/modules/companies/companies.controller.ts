import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../utils/errors';
import * as companiesService from './companies.service';

export async function createCompanyHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const company = await companiesService.createCompany(req.user.id, req.body);

  res.status(201).json({
    success: true,
    data: { company },
  });
}

export async function listMyCompaniesHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const list = await companiesService.listRecruiterCompanies(req.user.id);

  res.status(200).json({
    success: true,
    data: { companies: list },
  });
}

export async function getCompanyByIdHandler(req: Request, res: Response): Promise<void> {
  const { id } = (req.validated?.params ?? req.params) as { id: string };
  const company = await companiesService.getCompanyById(id);

  res.status(200).json({
    success: true,
    data: { company },
  });
}
