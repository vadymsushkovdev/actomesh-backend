import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtHeader, SigningKeyCallback, verify } from 'jsonwebtoken';
import { JwksClient } from 'jwks-rsa';

import { CognitoPayload } from '@src/auth/types/cognito-payload.type';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';
import { CognitoConfigService } from '@src/custom-config/cognito-config.service';

/**
 * Verifies Cognito access tokens outside the HTTP/passport pipeline (e.g. the
 * Socket.IO handshake) using the same JWKS source and claim checks as
 * {@link CognitoJwtStrategy}.
 */
@Injectable()
export class CognitoTokenVerifier {
  private readonly jwksClient: JwksClient;
  private readonly expectedIssuer: string;
  private readonly expectedClientId: string;

  constructor(cognitoConfigService: CognitoConfigService) {
    const { authority, clientId } = cognitoConfigService.getConfig();

    this.expectedIssuer = authority;
    this.expectedClientId = clientId;
    this.jwksClient = new JwksClient({
      jwksUri: `${authority}/.well-known/jwks.json`,
      cache: true,
      rateLimit: true,
    });
  }

  public async verifyAccessToken(
    token: string
  ): Promise<CognitoPayload> {
    const payload = await new Promise<CognitoPayload>(
      (resolve, reject) => {
        verify(
          token,
          (header: JwtHeader, callback: SigningKeyCallback) => {
            this.jwksClient
              .getSigningKey(header.kid)
              .then((key) => callback(null, key.getPublicKey()))
              .catch((error) => callback(error as Error));
          },
          { algorithms: ['RS256'], issuer: this.expectedIssuer },
          (error, decoded) => {
            if (error || !decoded || typeof decoded === 'string') {
              reject(
                new UnauthorizedException(AuthErrorCode.UNAUTHORIZED)
              );

              return;
            }

            resolve(decoded as CognitoPayload);
          }
        );
      }
    );

    if (
      payload.token_use !== 'access' ||
      payload.client_id !== this.expectedClientId
    ) {
      throw new UnauthorizedException(AuthErrorCode.UNAUTHORIZED);
    }

    return payload;
  }
}
