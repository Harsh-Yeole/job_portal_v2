import { pool } from './db';
import { queueRedisConnection } from './queues/connection';
import { startWorkers } from './queues/workers';

const workers = startWorkers();
console.log('BullMQ workers started (job-embedding, email-notifications)');

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Shutting down workers...`);
  await workers.close();
  await queueRedisConnection.quit();
  await pool.end();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
