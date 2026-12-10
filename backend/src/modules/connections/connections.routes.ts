import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { uuidParamSchema, validate } from '../../middleware/validate';
import {
  createConnectionHandler,
  deleteConnectionHandler,
  listConnectionsHandler,
  listIncomingRequestsHandler,
  respondConnectionHandler,
} from './connections.controller';
import {
  createConnectionSchema,
  respondConnectionSchema,
} from './connections.schema';

export const connectionsRouter = Router();

connectionsRouter.use(authenticate);

connectionsRouter.post(
  '/',
  validate({ body: createConnectionSchema }),
  createConnectionHandler
);

connectionsRouter.get('/requests', listIncomingRequestsHandler);

connectionsRouter.get('/', listConnectionsHandler);

connectionsRouter.patch(
  '/:id',
  validate({
    params: uuidParamSchema,
    body: respondConnectionSchema,
  }),
  respondConnectionHandler
);

connectionsRouter.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  deleteConnectionHandler
);
