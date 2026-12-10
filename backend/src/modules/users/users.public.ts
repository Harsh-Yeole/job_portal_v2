import { users } from '../../db/schema';

/**
 * Reusable privacy-safe public user projection.
 * Never exposes `email`, `phone`, or `passwordHash`.
 */
export const PUBLIC_USER_FIELDS = {
  id: users.id,
  name: users.name,
  role: users.role,
  bio: users.bio,
  college: users.college,
  company: users.company,
  interests: users.interests,
  photoUrl: users.photoUrl,
  createdAt: users.createdAt,
} as const;

export interface PublicUser {
  id: string;
  name: string;
  role: 'STUDENT' | 'RECRUITER';
  bio: string | null;
  college: string | null;
  company: string | null;
  interests: string[];
  photoUrl: string | null;
  createdAt: Date;
}
