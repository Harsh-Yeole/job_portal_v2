import type { Request, Response } from 'express';
import { BadRequestError, UnauthorizedError } from '../../utils/errors';
import * as applicationsService from './applications.service';

export async function applyToJobHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  if (!req.file) {
    throw new BadRequestError('Resume file is required under field name "resume"');
  }

  const { id: jobId } = (req.validated?.params ?? req.params) as { id: string };
  const application = await applicationsService.applyToJob(jobId, req.user.id, req.file);

  res.status(201).json({
    success: true,
    data: { application },
  });
}

export async function listMyApplicationsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const list = await applicationsService.listMyApplications(req.user.id);

  res.status(200).json({
    success: true,
    data: { applications: list },
  });
}

export async function listJobApplicationsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id: jobId } = (req.validated?.params ?? req.params) as { id: string };
  const list = await applicationsService.listJobApplications(jobId, req.user.id);

  res.status(200).json({
    success: true,
    data: { applications: list },
  });
}

export async function updateApplicationStatusHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id: applicationId } = (req.validated?.params ?? req.params) as { id: string };
  const updated = await applicationsService.updateApplicationStatus(
    applicationId,
    req.user.id,
    req.body
  );

  res.status(200).json({
    success: true,
    data: { application: updated },
  });
}
