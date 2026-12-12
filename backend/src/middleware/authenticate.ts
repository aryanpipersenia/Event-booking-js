import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getEnvConfig } from '../config/env';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { UserRole } from '../types/express';

interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

/**
 * Verifies Bearer JWT token and attaches the authenticated user onto req.user.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or malformed Authorization header'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new UnauthorizedError('Authentication token is required'));
    return;
  }

  try {
    const { jwtSecret } = getEnvConfig();
    const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

/**
 * Restricts route access to users holding one of the permitted roles.
 */
export function authorizeRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Admin privileges are required for this action'));
      return;
    }

    next();
  };
}

