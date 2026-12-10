import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../utils/errors';
import type { FeedQuery } from './posts.schema';
import * as postsService from './posts.service';

export async function createPostHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const post = await postsService.createPost(req.user.id, req.body, req.file);

  res.status(201).json({
    success: true,
    data: { post },
  });
}

export async function getFeedHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const query = req.validated?.query as FeedQuery;
  const result = await postsService.getFeed(req.user.id, query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function deletePostHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id } = (req.validated?.params ?? req.params) as { id: string };
  await postsService.deletePost(id, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Post deleted',
  });
}

export async function togglePostLikeHandler(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id } = (req.validated?.params ?? req.params) as { id: string };
  const result = await postsService.togglePostLike(id, req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function listPostCommentsHandler(
  req: Request,
  res: Response
): Promise<void> {
  const { id } = (req.validated?.params ?? req.params) as { id: string };
  const comments = await postsService.listPostComments(id);

  res.status(200).json({
    success: true,
    data: { comments },
  });
}

export async function createPostCommentHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id } = (req.validated?.params ?? req.params) as { id: string };
  const comment = await postsService.createPostComment(
    id,
    req.user.id,
    req.body.content
  );

  res.status(201).json({
    success: true,
    data: { comment },
  });
}
