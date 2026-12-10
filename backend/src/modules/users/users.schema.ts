import { z } from 'zod';

const nullableTextField = (maxLen: number) =>
  z
    .union([z.string().trim().max(maxLen), z.literal(''), z.null()])
    .transform((val) => (val === '' ? null : val))
    .optional();

const interestsSchema = z
  .union([
    z.array(z.string().trim().min(1).max(60)),
    z.string().transform((raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return [];
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            return parsed.map((item) => String(item).trim()).filter(Boolean);
          }
        } catch {
          // Fall through to comma-separated parsing
        }
      }
      return trimmed
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }),
  ])
  .transform((items) =>
    Array.from(new Set(items.map((item) => item.trim()).filter(Boolean))).slice(0, 30)
  )
  .optional();

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
  phone: z
    .union([z.string().trim().min(5).max(30), z.literal(''), z.null()])
    .transform((val) => (val === '' ? null : val))
    .optional(),
  bio: nullableTextField(1500),
  college: nullableTextField(200),
  company: nullableTextField(200),
  interests: interestsSchema,
});

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SearchUsersQuery = z.infer<typeof searchUsersQuerySchema>;
