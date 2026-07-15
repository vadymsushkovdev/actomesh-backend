import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { CognitoPayload } from '@src/auth/types/cognito-payload.type';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';
import { CognitoConfigService } from '@src/custom-config/cognito-config.service';
import { User } from '@src/user/entities/user.entity';
import { UserService } from '@src/user/user.service';

@Injectable()
export class CognitoJwtStrategy extends PassportStrategy(
  Strategy,
  'cognitoJwtStrategy'
) {
  private readonly expectedIssuer: string;
  private readonly expectedClientId: string;

  constructor(
    awsCognitoConfigService: CognitoConfigService,
    private readonly userService: UserService
  ) {
    const { authority, clientId } =
      awsCognitoConfigService.getConfig();

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      algorithms: ['RS256'],
      // cache + rateLimit keep a flood of tokens with unknown `kid`s from
      // hammering the Cognito JWKS endpoint on every request.
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: `${authority}/.well-known/jwks.json`,
        cache: true,
        rateLimit: true,
      }),
    });

    this.expectedIssuer = authority;
    this.expectedClientId = clientId;
  }

  public async validate(payload: CognitoPayload): Promise<User> {
    if (
      !payload ||
      payload.token_use !== 'access' ||
      payload.client_id !== this.expectedClientId ||
      payload.iss !== this.expectedIssuer
    ) {
      throw new UnauthorizedException(AuthErrorCode.UNAUTHORIZED);
    }

    return this.userService.findAuthUserByCognitoId(payload.sub);
  }
}
