import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

import { jwtExample } from '@src/auth/consts/jwt-example.const';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';

export class RefreshTokenHeaderDto {
  @ApiProperty({ type: String, example: jwtExample, nullable: false })
  @IsString({ message: AuthErrorCode.REFRESH_TOKEN_MUST_BE_STRING })
  @IsNotEmpty({ message: AuthErrorCode.REFRESH_TOKEN_REQUIRED })
  public readonly refreshToken!: string;
}
