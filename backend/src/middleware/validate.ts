import type { Request, Response, NextFunction } from 'express';
import { type AnyZodObject, type ZodTypeAny, z } from 'zod';
import { ValidationError } from '../utils/errors';

export interface RequestSchemas {
  body?: ZodTypeAny;
  query?: AnyZodObject | ZodTypeAny;
  params?: AnyZodObject | ZodTypeAny;
}

declare global {
  namespace Express {
    interface Request {
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

/**
 * Validates request body, query, and params against Zod schemas.
 * Stores parsed results in `req.validated` (and updates `req.body` when present)
 * to remain compatible with Express v5 read-only `req.query`.
 */
export function validate(schemas: RequestSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const validated: NonNullable<Request['validated']> = {};
    const errors: Record<string, unknown> = {};

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        errors.body = result.error.flatten();
      } else {
        validated.body = result.data;
        req.body = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        errors.query = result.error.flatten();
      } else {
        validated.query = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        errors.params = result.error.flatten();
      } else {
        validated.params = result.data;
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError('Request validation failed', errors);
    }

    req.validated = { ...req.validated, ...validated };
    next();
  };
}

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid UUID format'),
});
