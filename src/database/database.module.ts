import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NodeEnv } from '@src/common/enums/node-env.enum';
import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { buildPostgresOptions } from '@src/database/helpers/build-postgres-options.helper';
import * as migrations from '@src/database/migrations';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [CustomConfigModule],
      inject: [CustomConfigService],
      useFactory: (configService: CustomConfigService) => ({
        ...buildPostgresOptions({
          url: configService.get<string>('POSTGRES_URL'),
          nodeEnv: configService.get<NodeEnv>('NODE_ENV'),
          poolMax: configService.getOptional<string>('DB_POOL_MAX'),
          poolMin: configService.getOptional<string>('DB_POOL_MIN'),
          connectionTimeoutMs: configService.getOptional<string>(
            'DB_CONNECTION_TIMEOUT_MS'
          ),
          statementTimeoutMs: configService.getOptional<string>(
            'DB_STATEMENT_TIMEOUT_MS'
          ),
          queryTimeoutMs: configService.getOptional<string>(
            'DB_QUERY_TIMEOUT_MS'
          ),
          slowQueryMs: configService.getOptional<string>(
            'DB_SLOW_QUERY_MS'
          ),
          sslRejectUnauthorized: configService.getOptional<string>(
            'DB_SSL_REJECT_UNAUTHORIZED'
          ),
        }),
        autoLoadEntities: true,
        migrations: Object.values(migrations),
      }),
    }),
  ],
})
export class DatabaseModule {}
