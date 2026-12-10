import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { db } from '../../db';
import { connections, users } from '../../db/schema';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors';
import { PUBLIC_USER_FIELDS, type PublicUser } from '../users/users.public';
import type { RespondConnectionInput } from './connections.schema';

export type RelationStatus =
  | 'NONE'
  | 'PENDING_SENT'
  | 'PENDING_RECEIVED'
  | 'ACCEPTED';

export interface ConnectionRelation {
  connectionStatus: RelationStatus;
  connectionId: string | null;
}

export async function resolveConnectionRelations(
  currentUserId: string,
  otherUserIds: string[]
): Promise<Map<string, ConnectionRelation>> {
  const result = new Map<string, ConnectionRelation>();
  for (const id of otherUserIds) {
    result.set(id, { connectionStatus: 'NONE', connectionId: null });
  }

  if (otherUserIds.length === 0) {
    return result;
  }

  const rows = await db
    .select()
    .from(connections)
    .where(
      or(
        and(
          eq(connections.requesterId, currentUserId),
          inArray(connections.addresseeId, otherUserIds)
        ),
        and(
          eq(connections.addresseeId, currentUserId),
          inArray(connections.requesterId, otherUserIds)
        )
      )
    );

  for (const row of rows) {
    if (row.status === 'REJECTED') {
      continue;
    }

    const otherId =
      row.requesterId === currentUserId ? row.addresseeId : row.requesterId;

    if (row.status === 'ACCEPTED') {
      result.set(otherId, {
        connectionStatus: 'ACCEPTED',
        connectionId: row.id,
      });
    } else if (row.status === 'PENDING') {
      result.set(otherId, {
        connectionStatus:
          row.requesterId === currentUserId ? 'PENDING_SENT' : 'PENDING_RECEIVED',
        connectionId: row.id,
      });
    }
  }

  return result;
}

export async function getAcceptedConnectionUserIds(
  userId: string
): Promise<string[]> {
  const rows = await db
    .select({
      requesterId: connections.requesterId,
      addresseeId: connections.addresseeId,
    })
    .from(connections)
    .where(
      and(
        eq(connections.status, 'ACCEPTED'),
        or(
          eq(connections.requesterId, userId),
          eq(connections.addresseeId, userId)
        )
      )
    );

  return rows.map((row) =>
    row.requesterId === userId ? row.addresseeId : row.requesterId
  );
}

export async function sendConnectionRequest(
  requesterId: string,
  targetUserId: string
) {
  if (requesterId === targetUserId) {
    throw new BadRequestError('You cannot connect with yourself');
  }

  const targetUser = await db.query.users.findFirst({
    where: eq(users.id, targetUserId),
    columns: { id: true },
  });

  if (!targetUser) {
    throw new NotFoundError('Target user not found');
  }

  const existing = await db
    .select()
    .from(connections)
    .where(
      or(
        and(
          eq(connections.requesterId, requesterId),
          eq(connections.addresseeId, targetUserId)
        ),
        and(
          eq(connections.requesterId, targetUserId),
          eq(connections.addresseeId, requesterId)
        )
      )
    )
    .limit(1);

  const row = existing[0];
  if (row) {
    if (row.status === 'PENDING') {
      throw new ConflictError('A connection request is already pending');
    }
    if (row.status === 'ACCEPTED') {
      throw new ConflictError('You are already connected with this user');
    }

    // Reset REJECTED row to PENDING with the current user as requester
    const [reopened] = await db
      .update(connections)
      .set({
        requesterId,
        addresseeId: targetUserId,
        status: 'PENDING',
        updatedAt: new Date(),
      })
      .where(eq(connections.id, row.id))
      .returning();

    return reopened;
  }

  const [created] = await db
    .insert(connections)
    .values({
      requesterId,
      addresseeId: targetUserId,
      status: 'PENDING',
    })
    .returning();

  return created;
}

export async function listIncomingRequests(currentUserId: string) {
  const rows = await db
    .select({
      id: connections.id,
      status: connections.status,
      createdAt: connections.createdAt,
      requester: PUBLIC_USER_FIELDS,
    })
    .from(connections)
    .innerJoin(users, eq(connections.requesterId, users.id))
    .where(
      and(
        eq(connections.addresseeId, currentUserId),
        eq(connections.status, 'PENDING')
      )
    )
    .orderBy(desc(connections.createdAt));

  return {
    requests: rows,
    pendingCount: rows.length,
  };
}

export async function respondToConnectionRequest(
  connectionId: string,
  currentUserId: string,
  input: RespondConnectionInput
) {
  const existing = await db.query.connections.findFirst({
    where: eq(connections.id, connectionId),
  });

  if (!existing) {
    throw new NotFoundError('Connection request not found');
  }

  if (existing.addresseeId !== currentUserId) {
    throw new ForbiddenError('Only the recipient can respond to this request');
  }

  if (existing.status !== 'PENDING') {
    throw new ConflictError('This connection request has already been handled');
  }

  const nextStatus = input.action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';

  const [updated] = await db
    .update(connections)
    .set({
      status: nextStatus,
      updatedAt: new Date(),
    })
    .where(eq(connections.id, connectionId))
    .returning();

  return updated;
}

export async function deleteConnection(
  connectionId: string,
  currentUserId: string
): Promise<void> {
  const existing = await db.query.connections.findFirst({
    where: eq(connections.id, connectionId),
  });

  if (!existing) {
    throw new NotFoundError('Connection not found');
  }

  if (existing.status === 'PENDING') {
    if (existing.requesterId !== currentUserId) {
      throw new ForbiddenError('Only the sender can withdraw a pending request');
    }
    await db.delete(connections).where(eq(connections.id, connectionId));
    return;
  }

  if (existing.status === 'ACCEPTED') {
    const isParticipant =
      existing.requesterId === currentUserId ||
      existing.addresseeId === currentUserId;
    if (!isParticipant) {
      throw new ForbiddenError('You do not have permission to remove this connection');
    }
    await db.delete(connections).where(eq(connections.id, connectionId));
    return;
  }

  throw new ForbiddenError('Cannot delete a rejected connection record');
}

export async function listAcceptedConnections(currentUserId: string): Promise<
  Array<{
    connectionId: string;
    connectedAt: Date;
    user: PublicUser;
  }>
> {
  const rows = await db
    .select()
    .from(connections)
    .where(
      and(
        eq(connections.status, 'ACCEPTED'),
        or(
          eq(connections.requesterId, currentUserId),
          eq(connections.addresseeId, currentUserId)
        )
      )
    )
    .orderBy(desc(connections.updatedAt));

  if (rows.length === 0) {
    return [];
  }

  const otherUserIds = rows.map((row) =>
    row.requesterId === currentUserId ? row.addresseeId : row.requesterId
  );

  const userRows = await db
    .select(PUBLIC_USER_FIELDS)
    .from(users)
    .where(inArray(users.id, otherUserIds));

  const userMap = new Map(userRows.map((u) => [u.id, u]));

  return rows
    .map((row) => {
      const otherId =
        row.requesterId === currentUserId ? row.addresseeId : row.requesterId;
      const user = userMap.get(otherId);
      if (!user) return null;
      return {
        connectionId: row.id,
        connectedAt: row.updatedAt,
        user,
      };
    })
    .filter(
      (item): item is { connectionId: string; connectedAt: Date; user: PublicUser } =>
        item !== null
    );
}
