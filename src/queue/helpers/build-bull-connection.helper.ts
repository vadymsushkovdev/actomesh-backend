import { ConnectionOptions } from 'bullmq';

/**
 * Parses a redis(s):// URL (the same `CACHE_URL` Valkey uses) into the
 * discrete connection options BullMQ expects. BullMQ opens several blocking
 * connections of its own, so it must build them from options rather than share
 * the app's single ioredis client.
 */
export const buildBullConnection = (
  url: string
): ConnectionOptions => {
  const parsed = new URL(url);
  const db = parsed.pathname.replace('/', '');

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    username: parsed.username || undefined,
    password: parsed.password
      ? decodeURIComponent(parsed.password)
      : undefined,
    db: db ? Number(db) : 0,
  };
};
