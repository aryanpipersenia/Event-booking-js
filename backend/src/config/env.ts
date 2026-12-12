import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
}

export function getEnvConfig(): EnvConfig {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 16) {
    throw new Error('JWT_SECRET environment variable must be at least 16 characters long.');
  }

  return {
    port: Number(process.env.PORT ?? 4000),
    databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}

