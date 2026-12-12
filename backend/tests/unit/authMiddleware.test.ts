import { describe, it, expect, vi } from 'vitest';
import { Request, Response } from 'express';
import { authorizeRole } from '../../src/middleware/authenticate';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError';

describe('authorizeRole middleware (Unit)', () => {
  it('passes UnauthorizedError to next when req.user is missing', () => {
    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn();

    authorizeRole('ADMIN')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it('passes ForbiddenError to next when user role is not permitted', () => {
    const req = { user: { id: 'u1', email: 'u@test.com', role: 'USER' } } as Request;
    const res = {} as Response;
    const next = vi.fn();

    authorizeRole('ADMIN')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });

  it('calls next() with no error when user role is permitted', () => {
    const req = { user: { id: 'a1', email: 'a@test.com', role: 'ADMIN' } } as Request;
    const res = {} as Response;
    const next = vi.fn();

    authorizeRole('ADMIN')(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});

