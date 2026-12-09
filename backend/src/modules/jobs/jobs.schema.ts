import { z } from 'zod';

export const createJobSchema = z.object({
  companyId: z.string().uuid('Invalid companyId'),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(20000),
  salary: z.coerce.number().int().nonnegative('Salary must be a non-negative integer'),
  location: z.string().trim().min(2, 'Location must be at least 2 characters').max(150),
});

export const searchJobsQuerySchema = z.object({
  q: z.string().trim().optional(),
  minSalary: z.coerce.number().int().nonnegative().optional(),
  location: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const recommendedJobsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type SearchJobsQuery = z.infer<typeof searchJobsQuerySchema>;
export type RecommendedJobsQuery = z.infer<typeof recommendedJobsQuerySchema>;
