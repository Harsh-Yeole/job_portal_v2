import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../db';
import { postComments, postLikes, posts, users, type Post } from '../../db/schema';
import { uploadBufferToCloudinary } from '../../utils/cloudinary';
import { ForbiddenError, NotFoundError } from '../../utils/errors';
import { getAcceptedConnectionUserIds } from '../connections/connections.service';
import { PUBLIC_USER_FIELDS, type PublicUser } from '../users/users.public';
import type { CreatePostInput, FeedQuery } from './posts.schema';

export interface HydratedPost {
  id: string;
  authorId: string;
  content: string;
  mediaUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: PublicUser;
  likeCount: number;
  commentCount: number;
  isLikedByMe: boolean;
}

export interface HydratedComment {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: Date;
  author: PublicUser;
}

export async function hydratePosts(
  rawPosts: Post[],
  currentUserId: string
): Promise<HydratedPost[]> {
  if (rawPosts.length === 0) {
    return [];
  }

  const postIds = rawPosts.map((p) => p.id);
  const authorIds = Array.from(new Set(rawPosts.map((p) => p.authorId)));

  const [authorRows, likeCountRows, commentCountRows, myLikeRows] =
    await Promise.all([
      db
        .select(PUBLIC_USER_FIELDS)
        .from(users)
        .where(inArray(users.id, authorIds)),
      db
        .select({
          postId: postLikes.postId,
          total: count(),
        })
        .from(postLikes)
        .where(inArray(postLikes.postId, postIds))
        .groupBy(postLikes.postId),
      db
        .select({
          postId: postComments.postId,
          total: count(),
        })
        .from(postComments)
        .where(inArray(postComments.postId, postIds))
        .groupBy(postComments.postId),
      db
        .select({ postId: postLikes.postId })
        .from(postLikes)
        .where(
          and(
            inArray(postLikes.postId, postIds),
            eq(postLikes.userId, currentUserId)
          )
        ),
    ]);

  const authorMap = new Map(authorRows.map((a) => [a.id, a]));
  const likeCountMap = new Map(likeCountRows.map((r) => [r.postId, Number(r.total)]));
  const commentCountMap = new Map(
    commentCountRows.map((r) => [r.postId, Number(r.total)])
  );
  const myLikesSet = new Set(myLikeRows.map((r) => r.postId));

  return rawPosts
    .map((post) => {
      const author = authorMap.get(post.authorId);
      if (!author) return null;
      return {
        id: post.id,
        authorId: post.authorId,
        content: post.content,
        mediaUrl: post.mediaUrl,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        author,
        likeCount: likeCountMap.get(post.id) ?? 0,
        commentCount: commentCountMap.get(post.id) ?? 0,
        isLikedByMe: myLikesSet.has(post.id),
      };
    })
    .filter((item): item is HydratedPost => item !== null);
}

export async function createPost(
  authorId: string,
  input: CreatePostInput,
  imageFile?: Express.Multer.File
): Promise<HydratedPost> {
  let mediaUrl: string | null = null;

  if (imageFile) {
    const uploaded = await uploadBufferToCloudinary(imageFile.buffer, {
      folder: 'job-portal/posts',
      resourceType: 'image',
      publicId: `post-${authorId}-${Date.now()}`,
    });
    mediaUrl = uploaded.secure_url;
  }

  const [created] = await db
    .insert(posts)
    .values({
      authorId,
      content: input.content,
      mediaUrl,
    })
    .returning();

  const hydrated = await hydratePosts([created], authorId);
  return hydrated[0];
}

export async function getFeed(currentUserId: string, query: FeedQuery) {
  const connectedIds = await getAcceptedConnectionUserIds(currentUserId);
  const authorIds = [currentUserId, ...connectedIds];
  const offset = (query.page - 1) * query.limit;

  const rawPosts = await db
    .select()
    .from(posts)
    .where(inArray(posts.authorId, authorIds))
    .orderBy(desc(posts.createdAt))
    .limit(query.limit)
    .offset(offset);

  const hydrated = await hydratePosts(rawPosts, currentUserId);

  return {
    posts: hydrated,
    page: query.page,
    limit: query.limit,
  };
}

export async function deletePost(
  postId: string,
  currentUserId: string
): Promise<void> {
  const existing = await db.query.posts.findFirst({
    where: eq(posts.id, postId),
    columns: { id: true, authorId: true },
  });

  if (!existing) {
    throw new NotFoundError('Post not found');
  }

  if (existing.authorId !== currentUserId) {
    throw new ForbiddenError('You can only delete your own posts');
  }

  await db.delete(posts).where(eq(posts.id, postId));
}

export async function togglePostLike(
  postId: string,
  currentUserId: string
): Promise<{ liked: boolean; likeCount: number }> {
  const existingPost = await db.query.posts.findFirst({
    where: eq(posts.id, postId),
    columns: { id: true },
  });

  if (!existingPost) {
    throw new NotFoundError('Post not found');
  }

  const existingLike = await db.query.postLikes.findFirst({
    where: and(
      eq(postLikes.postId, postId),
      eq(postLikes.userId, currentUserId)
    ),
  });

  let liked: boolean;
  if (existingLike) {
    await db
      .delete(postLikes)
      .where(
        and(
          eq(postLikes.postId, postId),
          eq(postLikes.userId, currentUserId)
        )
      );
    liked = false;
  } else {
    await db.insert(postLikes).values({
      postId,
      userId: currentUserId,
    });
    liked = true;
  }

  const [{ total }] = await db
    .select({ total: count() })
    .from(postLikes)
    .where(eq(postLikes.postId, postId));

  return {
    liked,
    likeCount: Number(total),
  };
}

export async function listPostComments(
  postId: string
): Promise<HydratedComment[]> {
  const existingPost = await db.query.posts.findFirst({
    where: eq(posts.id, postId),
    columns: { id: true },
  });

  if (!existingPost) {
    throw new NotFoundError('Post not found');
  }

  const rows = await db
    .select({
      id: postComments.id,
      postId: postComments.postId,
      authorId: postComments.authorId,
      content: postComments.content,
      createdAt: postComments.createdAt,
      author: PUBLIC_USER_FIELDS,
    })
    .from(postComments)
    .innerJoin(users, eq(postComments.authorId, users.id))
    .where(eq(postComments.postId, postId))
    .orderBy(asc(postComments.createdAt));

  return rows;
}

export async function createPostComment(
  postId: string,
  authorId: string,
  content: string
): Promise<HydratedComment> {
  const existingPost = await db.query.posts.findFirst({
    where: eq(posts.id, postId),
    columns: { id: true },
  });

  if (!existingPost) {
    throw new NotFoundError('Post not found');
  }

  const [created] = await db
    .insert(postComments)
    .values({
      postId,
      authorId,
      content,
    })
    .returning();

  const [author] = await db
    .select(PUBLIC_USER_FIELDS)
    .from(users)
    .where(eq(users.id, authorId))
    .limit(1);

  return {
    ...created,
    author,
  };
}
