import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';

import { CognitoJwtGuard } from '@src/auth/guards/cognito-jwt.guard';

export function AccessToken() {
  return applyDecorators(
    UseGuards(CognitoJwtGuard),
    ApiBearerAuth('Access Token')
  );
}
