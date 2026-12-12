import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../src/config/prisma';
import { UserRole } from '../../src/types/express';

export async function createTestUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}) {
  const email = overrides?.email ?? `user-${Date.now()}-${Math.random()}@example.com`;
  const password = overrides?.password ?? 'Password123!';
  const role = overrides?.role ?? 'USER';
  const passwordHash = await bcrypt.hash(password, 4);

  const user = await prisma.user.create({
    data: {
      name: overrides?.name ?? 'Test User',
      email: email.toLowerCase(),
      passwordHash,
      role,
    },
  });

  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '1h' },
  );

  return { user, token };
}

