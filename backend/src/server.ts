import { createApp } from './app';
import { env } from './config/env';
import { initializeDatabase } from './db/init';
import { closePool } from './db/pool';

async function bootstrap(): Promise<void> {
  try {
    await initializeDatabase();
    console.log('Database schema verified and ready.');
  } catch (err) {
    console.error('Failed to initialize database on startup:', err);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap();
