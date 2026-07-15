import { Injectable } from '@nestjs/common';
import { getSignedUrl } from '@aws-sdk/cloudfront-signer';

import { CustomConfigService } from '@src/custom-config/custom-config.service';

@Injectable()
export class CloudFrontSignerService {
  private readonly domain: string;
  private readonly keyPairId: string;
  private readonly privateKey: string;

  constructor(private readonly configService: CustomConfigService) {
    this.domain = this.configService.get<string>('CLOUDFRONT_DOMAIN');
    this.keyPairId = this.configService.get<string>(
      'CLOUDFRONT_KEY_PAIR_ID'
    );
    this.privateKey = this.configService.get<string>(
      'CLOUDFRONT_PRIVATE_KEY'
    );
  }

  public createSignedUrl(
    key: string,
    expiresInSeconds: number
  ): string {
    const url = `https://${this.domain}/${key}`;
    const dateLessThan = new Date(
      Date.now() + expiresInSeconds * 1000
    ).toISOString();

    return getSignedUrl({
      url,
      keyPairId: this.keyPairId,
      privateKey: this.privateKey,
      dateLessThan,
    });
  }
}
