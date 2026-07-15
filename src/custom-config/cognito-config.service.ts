import { Injectable } from '@nestjs/common';
import { CognitoIdentityProviderClientConfig } from '@aws-sdk/client-cognito-identity-provider';

import { CustomConfigService } from '@src/custom-config/custom-config.service';

const getRegionFromUserPoolId = (
  userPoolId: string
): string | undefined => {
  const separatorIndex = userPoolId.indexOf('_');

  if (separatorIndex <= 0) {
    return undefined;
  }

  return userPoolId.slice(0, separatorIndex);
};

@Injectable()
export class CognitoConfigService {
  private readonly config: CognitoIdentityProviderClientConfig;
  private readonly clientId: string;
  private readonly userPoolId: string;
  private readonly region: string;
  private readonly authority: string;

  constructor(configService: CustomConfigService) {
    this.userPoolId = configService.get<string>(
      'AWS_COGNITO_USER_POOL_ID'
    );
    this.region =
      configService.getOptional<string>('AWS_COGNITO_REGION') ??
      getRegionFromUserPoolId(this.userPoolId) ??
      configService.get<string>('AWS_REGION');

    const cognitoEndpoint =
      configService
        .getOptional<string>('AWS_COGNITO_ENDPOINT_URL')
        ?.trim() ||
      `https://cognito-idp.${this.region}.amazonaws.com`;

    this.config = {
      region: this.region,
      endpoint: cognitoEndpoint,
    };
    this.clientId = configService.get<string>(
      'AWS_COGNITO_USER_CLIENT_ID'
    );
    this.authority = `https://cognito-idp.${this.region}.amazonaws.com/${this.userPoolId}`;
  }

  public getConfig() {
    return {
      config: this.config,
      clientId: this.clientId,
      authority: this.authority,
      userPoolId: this.userPoolId,
    };
  }
}
