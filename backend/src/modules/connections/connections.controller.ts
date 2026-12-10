import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../utils/errors';
import * as connectionsService from './connections.service';

export async function createConnectionHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const connection = await connectionsService.sendConnectionRequest(
    req.user.id,
    req.body.targetUserId
  );

  res.status(201).json({
    success: true,
    data: { connection },
  });
}

export async function listIncomingRequestsHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const result = await connectionsService.listIncomingRequests(req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function respondConnectionHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id } = (req.validated?.params ?? req.params) as { id: string };
  const connection = await connectionsService.respondToConnectionRequest(
    id,
    req.user.id,
    req.body
  );

  res.status(200).json({
    success: true,
    data: { connection },
  });
}

export async function deleteConnectionHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const { id } = (req.validated?.params ?? req.params) as { id: string };
  await connectionsService.deleteConnection(id, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Connection removed',
  });
}

export async function listConnectionsHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  const connectionsList = await connectionsService.listAcceptedConnections(
    req.user.id
  );

  res.status(200).json({
    success: true,
    data: { connections: connectionsList },
  });
}
