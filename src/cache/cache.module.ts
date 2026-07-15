import {
  Global,
  Inject,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common';
import Redis from 'ioredis';

import { valkeyToken } from '@src/cache/consts/cache-token.const';
import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { CustomConfigService } from '@src/custom-config/custom-config.service';

@Global()
@Module({
  imports: [CustomConfigModule],
  providers: [
    {
      provide: valkeyToken,
      inject: [CustomConfigService],
      useFactory: (configService: CustomConfigService): Redis =>
        new Redis(configService.get<string>('CACHE_URL'), {
          maxRetriesPerRequest: null,
          enableReadyCheck: true,
          lazyConnect: false,
        }),
    },
  ],
  exports: [valkeyToken],
})
export class CacheModule implements OnApplicationShutdown {
  constructor(@Inject(valkeyToken) private readonly valkey: Redis) {}

  public async onApplicationShutdown(): Promise<void> {
    await this.valkey.quit();
  }
}
