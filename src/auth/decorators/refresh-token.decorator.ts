import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { isNil } from 'lodash';

import { RefreshTokenHeaderDto } from '@src/auth/dtos/refresh-token-header.dto';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';

export const RefreshToken = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RefreshTokenHeaderDto => {
    const request = ctx.switchToHttp().getRequest<
      Request & {
        headers?: Record<string, string | string[] | undefined>;
        get?: (headerName: string) => string | undefined;
      }
    >();
    const authorizationHeader =
      typeof request.get === 'function'
        ? request.get('authorization')
        : request.headers?.authorization;
    const token = Array.isArray(authorizationHeader)
      ? authorizationHeader[0]
      : authorizationHeader;

    if (isNil(token)) {
      throw new UnauthorizedException(AuthErrorCode.UNAUTHORIZED);
    }

    const normalizedToken = token.trim();

    if (!normalizedToken.toLowerCase().startsWith('bearer ')) {
      throw new UnauthorizedException(AuthErrorCode.UNAUTHORIZED);
    }

    return { refreshToken: normalizedToken.substring(7).trim() };
  }
);
