import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../utils/errors';
import * as usersService from './users.service';

export async function getMeHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const user = await usersService.getMyProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: {
      user,
    },
  });
}

export async function updateMeHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const updatedUser = await usersService.updateMyProfile(
    req.user.id,
    req.body,
    req.file
  );

  res.status(200).json({
    success: true,
    data: {
      user: updatedUser,
    },
  });
}
