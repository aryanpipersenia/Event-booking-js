import { execSync } from 'node:child_process';
import path from 'node:path';

export default function globalSetup() {
  const testDbUrl = 'file:./test.db';
  process.env.DATABASE_URL = testDbUrl;

  const backendDir = path.resolve(__dirname, '..');
  execSync('npx prisma migrate deploy', {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: 'inherit',
  });
}

