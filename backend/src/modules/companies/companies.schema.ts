import { z } from 'zod';

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, 'Company name must be at least 2 characters').max(150),
  about: z.string().trim().max(5000).default(''),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
