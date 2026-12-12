import { describe, it, expect, vi } from 'vitest';
import { AuthService } from '../../src/modules/auth/auth.service';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError';

describe('AuthService (Unit)', () => {
  it('throws ConflictError when email is already registered', async () => {
    const mockRepo = {
      findByEmail: vi.fn().mockResolvedValue({
        id: '1',
        name: 'Existing',
        email: 'taken@example.com',
        passwordHash: 'hash',
        role: 'USER',
        createdAt: new Date(),
      }),
      findById: vi.fn(),
      create: vi.fn(),
    };

    const service = new AuthService(mockRepo, {
      jwtSecret: 'unit-test-secret-key-16chars',
      jwtExpiresIn: '1h',
    });

    await expect(
      service.register({
        name: 'New User',
        email: 'taken@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictError);
    expect(mockRepo.create).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedError when user does not exist on login', async () => {
    const mockRepo = {
      findByEmail: vi.fn().mockResolvedValue(null),
      findById: vi.fn(),
      create: vi.fn(),
    };

    const service = new AuthService(mockRepo, {
      jwtSecret: 'unit-test-secret-key-16chars',
      jwtExpiresIn: '1h',
    });

    await expect(
      service.login({ email: 'missing@example.com', password: 'Password123!' }),
    ).rejects.toThrow(UnauthorizedError);
  });
});

