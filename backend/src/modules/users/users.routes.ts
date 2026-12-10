import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { uploadProfilePhoto } from '../../middleware/upload';
import { uuidParamSchema, validate } from '../../middleware/validate';
import {
  getMeHandler,
  getPublicUserProfileHandler,
  searchUsersHandler,
  updateMeHandler,
} from './users.controller';
import { searchUsersQuerySchema, updateProfileSchema } from './users.schema';

export const usersRouter = Router();

usersRouter.get('/me', authenticate, getMeHandler);

usersRouter.patch(
  '/me',
  authenticate,
  uploadProfilePhoto.single('photo'),
  validate({ body: updateProfileSchema }),
  updateMeHandler
);

usersRouter.get(
  '/search',
  authenticate,
  validate({ query: searchUsersQuerySchema }),
  searchUsersHandler
);

usersRouter.get(
  '/:id',
  authenticate,
  validate({ params: uuidParamSchema }),
  getPublicUserProfileHandler
);
