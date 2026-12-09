import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '../../middleware/auth';
import { UnauthorizedError } from '../../utils/errors';
import { parseDurationToMs } from '../../utils/jwt';
import * as authService from './auth.service';

function getCookieBaseOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction ? true : env.COOKIE_SECURE,
    sameSite: isProduction ? 'none' : env.COOKIE_SAME_SITE,
    path: '/',
  };
}

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const base = getCookieBaseOptions();

  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    ...base,
    maxAge: parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN),
  });

  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...base,
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  });
}

function clearAuthCookies(res: Response): void {
  const base = getCookieBaseOptions();
  res.clearCookie(ACCESS_TOKEN_COOKIE, base);
  res.clearCookie(REFRESH_TOKEN_COOKIE, base);
}

export async function signupHandler(req: Request, res: Response): Promise<void> {
  const session = await authService.signup(req.body);
  setAuthCookies(res, session.accessToken, session.refreshToken);

  res.status(201).json({
    success: true,
    data: {
      user: session.user,
    },
  });
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const session = await authService.login(req.body);
  setAuthCookies(res, session.accessToken, session.refreshToken);

  res.status(200).json({
    success: true,
    data: {
      user: session.user,
    },
  });
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  if (typeof rawRefreshToken !== 'string' || !rawRefreshToken) {
    clearAuthCookies(res);
    throw new UnauthorizedError('Refresh token cookie is missing');
  }

  try {
    const session = await authService.refreshSession(rawRefreshToken);
    setAuthCookies(res, session.accessToken, session.refreshToken);

    res.status(200).json({
      success: true,
      data: {
        user: session.user,
      },
    });
  } catch (error) {
    clearAuthCookies(res);
    throw error;
  }
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const rawRefreshToken =
    typeof req.cookies?.[REFRESH_TOKEN_COOKIE] === 'string'
      ? req.cookies[REFRESH_TOKEN_COOKIE]
      : undefined;

  await authService.revokeRefreshToken(rawRefreshToken);
  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}
