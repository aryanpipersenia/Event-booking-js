import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import bcrypt from 'bcryptjs';

describe('Auth & RBAC API (Integration)', () => {
  const app = createApp();

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password, USER role, and JWT token', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Aryan Test',
        email: 'Aryan@Example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.user).toMatchObject({
        name: 'Aryan Test',
        email: 'aryan@example.com',
        role: 'USER',
      });
      expect(response.body.user.id).toBeDefined();
      expect(response.body.user.passwordHash).toBeUndefined();
      expect(response.body.token).toBeTypeOf('string');

      const dbUser = await prisma.user.findUnique({ where: { email: 'aryan@example.com' } });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', dbUser!.passwordHash)).toBe(true);
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'Password123!',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('ignores attempted role elevation in register payload and assigns USER role', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');
    });

    it('rejects invalid input (bad email, short password, empty name) with 400', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'SecretPass123!',
      });
    });

    it('authenticates valid credentials and returns JWT token + safe user profile', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'SecretPass123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toBeTypeOf('string');
      expect(response.body.user).toMatchObject({
        name: 'Login User',
        email: 'login@example.com',
        role: 'USER',
      });
      expect(response.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects unknown email with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'SecretPass123!',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('JWT Authentication & Role Middleware', () => {
    it('rejects missing Authorization header on protected route with 401', async () => {
      const response = await request(app).get('/api/auth/me');
      expect(response.status).toBe(401);
    });

    it('rejects invalid/expired token on protected route with 401', async () => {
      const expiredToken = jwt.sign(
        { sub: 'user-1', email: 'a@b.com', role: 'USER' },
        process.env.JWT_SECRET!,
        { expiresIn: -10 },
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
    });

    it('returns authenticated user profile on GET /api/auth/me with valid token', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Me User',
        email: 'me@example.com',
        password: 'Password123!',
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({
        email: 'me@example.com',
        role: 'USER',
      });
    });
  });
});

