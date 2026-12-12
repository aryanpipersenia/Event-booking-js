import { User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../../errors/AppError';
import { UserRole } from '../../types/express';
import { UserRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schemas';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export interface AuthResponse {
  user: SafeUser;
  token: string;
}

export interface AuthTokenConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

const BCRYPT_SALT_ROUNDS = 10;

function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly tokenConfig: AuthTokenConfig,
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existingUser = await this.userRepository.findByEmail(input.email);
    if (existingUser) {
      throw new ConflictError('EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    const createdUser = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
    });

    const user = toSafeUser(createdUser);
    return {
      user,
      token: this.signToken(user),
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const existingUser = await this.userRepository.findByEmail(input.email);
    if (!existingUser) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(input.password, existingUser.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = toSafeUser(existingUser);
    return {
      user,
      token: this.signToken(user),
    };
  }

  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }
    return toSafeUser(user);
  }

  private signToken(user: SafeUser): string {
    return jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      this.tokenConfig.jwtSecret,
      { expiresIn: this.tokenConfig.jwtExpiresIn as SignOptions['expiresIn'] },
    );
  }
}

