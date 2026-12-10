import { and, count, desc, eq, ilike, ne, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db';
import { connections, posts, users } from '../../db/schema';
import { uploadBufferToCloudinary } from '../../utils/cloudinary';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { sanitizeUser, type SafeUser } from '../auth/auth.service';
import {
  resolveConnectionRelations,
  type RelationStatus,
} from '../connections/connections.service';
import { hydratePosts, type HydratedPost } from '../posts/posts.service';
import { PUBLIC_USER_FIELDS, type PublicUser } from './users.public';
import type { SearchUsersQuery, UpdateProfileInput } from './users.schema';

export interface SearchUserResult extends PublicUser {
  connectionStatus: RelationStatus;
  connectionId: string | null;
}

export interface PublicProfileResponse {
  user: PublicUser;
  connectionStatus: RelationStatus;
  connectionId: string | null;
  connectionCount: number;
  posts: HydratedPost[];
}

export async function getMyProfile(userId: string): Promise<SafeUser> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return sanitizeUser(user);
}

export async function updateMyProfile(
  userId: string,
  input: UpdateProfileInput,
  photoFile?: Express.Multer.File
): Promise<SafeUser> {
  if (
    input.name === undefined &&
    input.phone === undefined &&
    input.bio === undefined &&
    input.college === undefined &&
    input.company === undefined &&
    input.interests === undefined &&
    !photoFile
  ) {
    throw new BadRequestError('Provide at least one field or photo to update');
  }

  let photoUrl: string | undefined;
  if (photoFile) {
    const uploaded = await uploadBufferToCloudinary(photoFile.buffer, {
      folder: 'job-portal/profile-photos',
      resourceType: 'image',
      publicId: `user-${userId}-${Date.now()}`,
    });
    photoUrl = uploaded.secure_url;
  }

  const updateFields: Partial<{
    name: string;
    phone: string | null;
    photoUrl: string;
    bio: string | null;
    college: string | null;
    company: string | null;
    interests: string[];
  }> = {};

  if (input.name !== undefined) {
    updateFields.name = input.name;
  }
  if (input.phone !== undefined) {
    updateFields.phone = input.phone;
  }
  if (input.bio !== undefined) {
    updateFields.bio = input.bio;
  }
  if (input.college !== undefined) {
    updateFields.college = input.college;
  }
  if (input.company !== undefined) {
    updateFields.company = input.company;
  }
  if (input.interests !== undefined) {
    updateFields.interests = input.interests;
  }
  if (photoUrl !== undefined) {
    updateFields.photoUrl = photoUrl;
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, userId))
    .returning();

  if (!updated) {
    throw new NotFoundError('User not found');
  }

  return sanitizeUser(updated);
}

export async function searchUsers(
  currentUserId: string,
  query: SearchUsersQuery
): Promise<{
  users: SearchUserResult[];
  total: number;
  page: number;
  limit: number;
}> {
  const conditions: SQL[] = [ne(users.id, currentUserId)];

  if (query.q) {
    const pattern = `%${query.q}%`;
    const searchCondition = or(
      ilike(users.name, pattern),
      ilike(users.bio, pattern),
      ilike(users.college, pattern),
      ilike(users.company, pattern),
      sql`${users.role}::text ILIKE ${pattern}`,
      sql`array_to_string(${users.interests}, ' ') ILIKE ${pattern}`
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  const whereClause = and(...conditions);
  const offset = (query.page - 1) * query.limit;

  const [rows, totalRows] = await Promise.all([
    db
      .select(PUBLIC_USER_FIELDS)
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(query.limit)
      .offset(offset),
    db.select({ total: count() }).from(users).where(whereClause),
  ]);

  const relationsMap = await resolveConnectionRelations(
    currentUserId,
    rows.map((u) => u.id)
  );

  const enriched: SearchUserResult[] = rows.map((u) => {
    const relation = relationsMap.get(u.id) ?? {
      connectionStatus: 'NONE',
      connectionId: null,
    };
    return {
      ...u,
      ...relation,
    };
  });

  return {
    users: enriched,
    total: Number(totalRows[0]?.total ?? 0),
    page: query.page,
    limit: query.limit,
  };
}

export async function getPublicUserProfile(
  targetUserId: string,
  currentUserId: string
): Promise<PublicProfileResponse> {
  const [user] = await db
    .select(PUBLIC_USER_FIELDS)
    .from(users)
    .where(eq(users.id, targetUserId))
    .limit(1);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const [relationsMap, connectionCountRows, rawPosts] = await Promise.all([
    targetUserId === currentUserId
      ? Promise.resolve(new Map())
      : resolveConnectionRelations(currentUserId, [targetUserId]),
    db
      .select({ total: count() })
      .from(connections)
      .where(
        and(
          eq(connections.status, 'ACCEPTED'),
          or(
            eq(connections.requesterId, targetUserId),
            eq(connections.addresseeId, targetUserId)
          )
        )
      ),
    db
      .select()
      .from(posts)
      .where(eq(posts.authorId, targetUserId))
      .orderBy(desc(posts.createdAt)),
  ]);

  const relation = relationsMap.get(targetUserId) ?? {
    connectionStatus: 'NONE' as RelationStatus,
    connectionId: null,
  };

  const hydratedPosts = await hydratePosts(rawPosts, currentUserId);

  return {
    user,
    connectionStatus: relation.connectionStatus,
    connectionId: relation.connectionId,
    connectionCount: Number(connectionCountRows[0]?.total ?? 0),
    posts: hydratedPosts,
  };
}
