import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  ThrottlerGuard,
  ThrottlerModule,
  ThrottlerModuleOptions,
} from '@nestjs/throttler';
import type Redis from 'ioredis';

import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { AuthModule } from '@src/auth/auth.module';
import { CacheModule } from '@src/cache/cache.module';
import { valkeyToken } from '@src/cache/consts/cache-token.const';
import { defaultThrottlerConfig } from '@src/common/consts/throttler-config.const';
import { CommonErrorCode } from '@src/common/enums/common-error-code.enum';
import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { DatabaseModule } from '@src/database/database.module';
import { ModelModule } from '@src/model/model.module';
import { ProjectModule } from '@src/project/project.module';
import { PublicFileModule } from '@src/public-file/public-file.module';
import { QueueModule } from '@src/queue/queue.module';
import { RenderModule } from '@src/render/render.module';
import { UserModule } from '@src/user/user.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    CustomConfigModule,
    CacheModule,
    ThrottlerModule.forRootAsync({
      imports: [CacheModule],
      inject: [valkeyToken],
      useFactory: (redis: Redis): ThrottlerModuleOptions => ({
        storage: new ThrottlerStorageRedisService(redis),
        errorMessage: CommonErrorCode.TOO_MANY_REQUESTS,
        throttlers: [defaultThrottlerConfig],
      }),
    }),
    DatabaseModule,
    QueueModule,
    UserModule,
    AuthModule,
    PublicFileModule,
    ProjectModule,
    ModelModule,
    RenderModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
