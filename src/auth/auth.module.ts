import { Module } from '@nestjs/common';

import { AuthController } from '@src/auth/auth.controller';
import { AuthService } from '@src/auth/auth.service';
import { CognitoTokenVerifier } from '@src/auth/services/cognito-token-verifier.service';
import { CognitoJwtStrategy } from '@src/auth/strategies/cognito-jwt.strategy';
import { AwsModule } from '@src/aws/aws.module';
import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { UserModule } from '@src/user/user.module';

@Module({
  imports: [CustomConfigModule, UserModule, AwsModule],
  controllers: [AuthController],
  providers: [AuthService, CognitoJwtStrategy, CognitoTokenVerifier],
  exports: [CognitoTokenVerifier],
})
export class AuthModule {}
