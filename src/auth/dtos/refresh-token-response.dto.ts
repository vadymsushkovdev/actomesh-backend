import { PickType } from '@nestjs/swagger';

import { SignInResponseDto } from '@src/auth/dtos/sign-in-response.dto';

export class RefreshTokenResponseDto extends PickType(
  SignInResponseDto,
  ['accessToken']
) {}
