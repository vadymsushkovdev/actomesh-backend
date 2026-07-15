import { DataSourceOptions } from 'typeorm';

import { NodeEnv } from '@src/common/enums/node-env.enum';
import { parseBoolean } from '@src/common/helpers/parse-boolean.helper';
import {
  parseNonNegativeInt,
  parsePositiveInt,
} from '@src/common/helpers/parse-positive-int.helper';

type PostgresOptionsInput = {
  url: string;
  nodeEnv: NodeEnv;
  poolMax?: string;
  poolMin?: string;
  connectionTimeoutMs?: string;
  statementTimeoutMs?: string;
  queryTimeoutMs?: string;
  slowQueryMs?: string;
  sslRejectUnauthorized?: string;
};

/**
 * Builds the connection/pool portion of the TypeORM options that is shared
 * between the Nest runtime DataSource and the standalone CLI DataSource.
 * Entities and migrations are supplied by the caller because the runtime
 * uses `autoLoadEntities` while the CLI relies on glob paths.
 */
export const buildPostgresOptions = ({
  url,
  nodeEnv,
  poolMax,
  poolMin,
  connectionTimeoutMs,
  statementTimeoutMs,
  queryTimeoutMs,
  slowQueryMs,
  sslRejectUnauthorized,
}: PostgresOptionsInput): DataSourceOptions => {
  const isProd = nodeEnv === NodeEnv.PRODUCTION;
  const max = parsePositiveInt(poolMax, 15);
  const min = parseNonNegativeInt(poolMin, 0);
  const connectionTimeout = parsePositiveInt(
    connectionTimeoutMs,
    1_200
  );
  const statementTimeout = parsePositiveInt(
    statementTimeoutMs,
    1_500
  );
  const queryTimeout = parsePositiveInt(queryTimeoutMs, 2_000);
  const slowQueryThreshold = parsePositiveInt(slowQueryMs, 200);

  return {
    type: 'postgres',
    url,
    extra: {
      max,
      min: Math.min(min, max),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: connectionTimeout,
      keepAlive: true,
      statement_timeout: statementTimeout,
      query_timeout: queryTimeout,
      idle_in_transaction_session_timeout: queryTimeout,
    },
    migrationsRun: true,
    migrationsTransactionMode: 'each',
    migrationsTableName: 'am_migrations',
    synchronize: !isProd,
    logging: ['error', 'warn'],
    maxQueryExecutionTime: slowQueryThreshold,
    // Verify the server certificate by default; set
    // DB_SSL_REJECT_UNAUTHORIZED=false only for providers whose CA is not
    // in the trust store (and prefer wiring the CA bundle instead).
    ssl: isProd
      ? {
          rejectUnauthorized: parseBoolean(
            sslRejectUnauthorized,
            true
          ),
        }
      : false,
  };
};
