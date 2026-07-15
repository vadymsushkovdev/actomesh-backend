import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { CognitoConfigService } from '@src/custom-config/cognito-config.service';
import { CustomConfigService } from '@src/custom-config/custom-config.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  providers: [CustomConfigService, CognitoConfigService],
  exports: [CustomConfigService, CognitoConfigService],
})
export class CustomConfigModule {}
