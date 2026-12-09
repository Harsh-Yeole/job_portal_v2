import { Router } from 'express';
import { validate } from '../../middleware/validate';
import {
  loginHandler,
  logoutHandler,
  refreshHandler,
  signupHandler,
} from './auth.controller';
import { loginSchema, signupSchema } from './auth.schema';

export const authRouter = Router();

authRouter.post('/signup', validate({ body: signupSchema }), signupHandler);
authRouter.post('/login', validate({ body: loginSchema }), loginHandler);
authRouter.post('/refresh', refreshHandler);
authRouter.post('/logout', logoutHandler);
