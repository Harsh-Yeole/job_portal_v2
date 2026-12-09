import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { uploadProfilePhoto } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { getMeHandler, updateMeHandler } from './users.controller';
import { updateProfileSchema } from './users.schema';

export const usersRouter = Router();

usersRouter.get('/me', authenticate, getMeHandler);

usersRouter.patch(
  '/me',
  authenticate,
  uploadProfilePhoto.single('photo'),
  validate({ body: updateProfileSchema }),
  updateMeHandler
);
