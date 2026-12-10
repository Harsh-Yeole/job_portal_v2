import { z } from 'zod';

export const createConnectionSchema = z.object({
  targetUserId: z.string().uuid('Invalid targetUserId'),
});

export const respondConnectionSchema = z.object({
  action: z.enum(['ACCEPT', 'IGNORE']),
});

export type CreateConnectionInput = z.infer<typeof createConnectionSchema>;
export type RespondConnectionInput = z.infer<typeof respondConnectionSchema>;
