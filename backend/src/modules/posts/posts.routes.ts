import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { uploadProfilePhoto } from '../../middleware/upload';
import { uuidParamSchema, validate } from '../../middleware/validate';
import {
  createPostCommentHandler,
  createPostHandler,
  deletePostHandler,
  getFeedHandler,
  listPostCommentsHandler,
  togglePostLikeHandler,
} from './posts.controller';
import {
  createCommentSchema,
  createPostSchema,
  feedQuerySchema,
} from './posts.schema';

export const postsRouter = Router();

postsRouter.use(authenticate);

postsRouter.post(
  '/',
  uploadProfilePhoto.single('image'),
  validate({ body: createPostSchema }),
  createPostHandler
);

postsRouter.get('/feed', validate({ query: feedQuerySchema }), getFeedHandler);

postsRouter.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  deletePostHandler
);

postsRouter.post(
  '/:id/like',
  validate({ params: uuidParamSchema }),
  togglePostLikeHandler
);

postsRouter.get(
  '/:id/comments',
  validate({ params: uuidParamSchema }),
  listPostCommentsHandler
);

postsRouter.post(
  '/:id/comments',
  validate({
    params: uuidParamSchema,
    body: createCommentSchema,
  }),
  createPostCommentHandler
);
