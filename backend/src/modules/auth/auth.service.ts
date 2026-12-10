import { and, eq, gt } from 'drizzle-orm';
import { env } from '../../config/env';
import { db } from '../../db';
import { refreshTokens, users, type User } from '../../db/schema';
import { hashPassword, hashToken, verifyPassword } from '../../utils/crypto';
import { ConflictError, UnauthorizedError } from '../../utils/errors';
import {
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import type { LoginInput, SignupInput } from './auth.schema';

export interface SafeUser {
  id: string;
  email: string;
  role: User['role'];
  name: string;
  phone: string | null;
  photoUrl: string | null;
  bio: string | null;
  college: string | null;
  company: string | null;
  interests: string[];
  createdAt: Date;
}

export interface AuthSessionResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
}

export function sanitizeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    phone: user.phone,
    photoUrl: user.photoUrl,
    bio: user.bio ?? null,
    college: user.college ?? null,
    company: user.company ?? null,
    interests: user.interests ?? [],
    createdAt: user.createdAt,
  };
}

async function issueSessionForUser(user: User): Promise<AuthSessionResult> {
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  const { token: refreshToken } = signRefreshToken(user.id);
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
  });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

export async function signup(input: SignupInput): Promise<AuthSessionResult> {
  const existing = await db.query.users.findFirst({
    where: eq(users.email, input.email),
    columns: { id: true },
  });

  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);

  const [createdUser] = await db
    .insert(users)
    .values({
      email: input.email,
      passwordHash,
      role: input.role,
      name: input.name,
      phone: input.phone ?? null,
    })
    .returning();

  return issueSessionForUser(createdUser);
}

export async function login(input: LoginInput): Promise<AuthSessionResult> {
  const user = await db.query.users.findFirst({
    where: eq(users.email, input.email),
  });

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  return issueSessionForUser(user);
}

export async function refreshSession(rawRefreshToken: string): Promise<AuthSessionResult> {
  const payload = verifyRefreshToken(rawRefreshToken);
  const incomingHash = hashToken(rawRefreshToken);
  const now = new Date();

  const existingToken = await db.query.refreshTokens.findFirst({
    where: and(
      eq(refreshTokens.userId, payload.sub),
      eq(refreshTokens.tokenHash, incomingHash),
      gt(refreshTokens.expiresAt, now)
    ),
  });

  if (!existingToken) {
    throw new UnauthorizedError('Refresh token is invalid, expired, or revoked');
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.sub),
  });

  if (!user) {
    throw new UnauthorizedError('User no longer exists');
  }

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  const { token: newRefreshToken } = signRefreshToken(user.id);
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

  await db.transaction(async (tx) => {
    await tx.delete(refreshTokens).where(eq(refreshTokens.id, existingToken.id));
    await tx.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: hashToken(newRefreshToken),
      expiresAt,
    });
  });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function revokeRefreshToken(rawRefreshToken?: string): Promise<void> {
  if (!rawRefreshToken) {
    return;
  }
  await db
    .delete(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hashToken(rawRefreshToken)));
}
