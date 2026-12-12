import { Request } from 'express';
import { UnauthorizedError, ValidationError } from '../errors/AppError';
import { AuthenticatedUser } from '../types/express';

export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user;
}

export function getRequiredParam(req: Request, paramName: string): string {
  const value = req.params[paramName];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`Missing route parameter: ${paramName}`);
  }
  return value;
}

