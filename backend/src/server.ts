import { createApp } from './app';
import { env } from './config/env';
import { pool } from './db';
import { queueRedisConnection } from './queues/connection';
import { startWorkers, type ActiveWorkers } from './queues/workers';

const app = createApp();

let workers: ActiveWorkers | null = null;
if (process.env.RUN_WORKERS_IN_PROCESS !== 'false') {
  workers = startWorkers();
}

const server = app.listen(env.PORT, () => {
  console.log(`Job Portal API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    if (workers) {
      await workers.close();
    }
    await queueRedisConnection.quit();
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
