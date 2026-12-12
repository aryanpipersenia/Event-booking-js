import { Router } from 'express';
import { getEnvConfig } from '../../config/env';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validateRequest';
import { AuthController } from './auth.controller';
import { PrismaUserRepository } from './auth.repository';
import { loginSchema, registerSchema } from './auth.schemas';
import { AuthService } from './auth.service';

export function createAuthRouter(): Router {
  const env = getEnvConfig();
  const userRepository = new PrismaUserRepository(prisma);
  const authService = new AuthService(userRepository, {
    jwtSecret: env.jwtSecret,
    jwtExpiresIn: env.jwtExpiresIn,
  });
  const controller = new AuthController(authService);

  const router = Router();
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  router.get('/me', authenticate, controller.me);

  return router;
}

