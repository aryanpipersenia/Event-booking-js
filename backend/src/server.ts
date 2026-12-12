import { createApp } from './app';
import { getEnvConfig } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  const env = getEnvConfig();
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch(async (error) => {
  console.error('Failed to start server:', error);
  await prisma.$disconnect();
  process.exit(1);
});

