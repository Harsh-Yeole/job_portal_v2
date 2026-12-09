import type { Request, Response } from 'express';
import { BadRequestError, UnauthorizedError } from '../../utils/errors';
import type { RecommendedJobsQuery, SearchJobsQuery } from './jobs.schema';
import * as jobsService from './jobs.service';

export async function createJobHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const job = await jobsService.createJob(req.user.id, req.body);

  res.status(201).json({
    success: true,
    data: { job },
  });
}

export async function listMyJobsHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const jobsList = await jobsService.listRecruiterJobs(req.user.id);

  res.status(200).json({
    success: true,
    data: { jobs: jobsList },
  });
}

export async function searchJobsHandler(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as SearchJobsQuery;
  const jobsList = await jobsService.searchJobs(query);

  res.status(200).json({
    success: true,
    data: { jobs: jobsList },
  });
}

export async function getJobByIdHandler(req: Request, res: Response): Promise<void> {
  const { id } = (req.validated?.params ?? req.params) as { id: string };
  const job = await jobsService.getJobById(id);

  res.status(200).json({
    success: true,
    data: { job },
  });
}

export async function recommendJobsHandler(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new BadRequestError('Resume file is required under field name "resume"');
  }

  const { limit } = (req.validated?.query ?? { limit: 10 }) as RecommendedJobsQuery;
  const recommendations = await jobsService.recommendJobsForResume(req.file, limit);

  res.status(200).json({
    success: true,
    data: { jobs: recommendations },
  });
}
