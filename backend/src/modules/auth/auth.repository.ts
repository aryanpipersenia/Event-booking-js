import { PrismaClient, User } from '@prisma/client';

export interface CreateUserRecord {
  name: string;
  email: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: CreateUserRecord): Promise<User>;
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create(data: CreateUserRecord): Promise<User> {
    return this.prisma.user.create({ data });
  }
}

