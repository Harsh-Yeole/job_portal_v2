import IORedis from 'ioredis';
import { env } from '../config/env';

/**
 * BullMQ requires `maxRetriesPerRequest: null` on IORedis connections used by Workers.
 */
export function createRedisConnection(): IORedis {
  const connection = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    ...(env.REDIS_URL.startsWith('rediss://') ? { tls: {} } : {}),
  });

  connection.on('error', (err) => {
    console.error('[redis] Connection error:', err.message);
  });

  return connection;
}

export const queueRedisConnection = createRedisConnection();
