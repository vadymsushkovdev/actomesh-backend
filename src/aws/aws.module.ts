import { Module } from '@nestjs/common';

import { CloudFrontSignerService } from '@src/aws/cloudfront-signer.service';
import { CognitoService } from '@src/aws/cognito.service';
import { S3Service } from '@src/aws/s3.service';
import { CustomConfigModule } from '@src/custom-config/custom-config.module';

@Module({
  imports: [CustomConfigModule],
  providers: [CognitoService, S3Service, CloudFrontSignerService],
  exports: [CognitoService, S3Service, CloudFrontSignerService],
})
export class AwsModule {}
