import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';

import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { buildBullConnection } from '@src/queue/helpers/build-bull-connection.helper';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [CustomConfigModule],
      inject: [CustomConfigService],
      useFactory: (configService: CustomConfigService) => ({
        connection: buildBullConnection(
          configService.get<string>('CACHE_URL')
        ),
      }),
    }),
  ],
  exports: [BullModule],
})
export class QueueModule {}
