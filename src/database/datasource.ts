import { config } from 'dotenv';
import { DataSource } from 'typeorm';

import { NodeEnv } from '@src/common/enums/node-env.enum';
import { buildPostgresOptions } from '@src/database/helpers/build-postgres-options.helper';

import 'reflect-metadata';

config();

/**
 * Standalone DataSource used by the TypeORM CLI (migration generate/run/revert).
 * Entities and migrations are resolved via glob paths so the CLI does not need
 * the Nest DI container.
 */
export default new DataSource({
  ...buildPostgresOptions({
    url: process.env.POSTGRES_URL ?? '',
    nodeEnv: (process.env.NODE_ENV as NodeEnv) ?? NodeEnv.LOCAL,
    poolMax: process.env.DB_POOL_MAX,
    poolMin: process.env.DB_POOL_MIN,
    connectionTimeoutMs: process.env.DB_CONNECTION_TIMEOUT_MS,
    statementTimeoutMs: process.env.DB_STATEMENT_TIMEOUT_MS,
    queryTimeoutMs: process.env.DB_QUERY_TIMEOUT_MS,
    slowQueryMs: process.env.DB_SLOW_QUERY_MS,
    sslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED,
  }),
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
});
