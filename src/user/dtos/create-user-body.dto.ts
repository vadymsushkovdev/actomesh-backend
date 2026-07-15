import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

import { Trimmed } from '@src/common/decorators/trimmed.decorator';
import { UserErrorCode } from '@src/common/enums/user-error-code.enum';
import { PasswordRegex } from '@src/user/regex/password.regex';

export class CreateUserBodyDto {
  @ApiProperty({ type: String, example: 'example@email.com' })
  @IsString({ message: UserErrorCode.EMAIL_MUST_BE_STRING })
  @Trimmed()
  @IsEmail({}, { message: UserErrorCode.EMAIL_NOT_VALID })
  @IsNotEmpty({ message: UserErrorCode.EMAIL_IS_REQUIRED })
  @MaxLength(100, { message: UserErrorCode.EMAIL_NOT_VALID })
  email: string;

  @ApiProperty({ type: String, example: 'Password12345!' })
  @IsString({ message: UserErrorCode.PASSWORD_MUST_BE_STRING })
  @Trimmed()
  @IsNotEmpty({ message: UserErrorCode.PASSWORD_IS_REQUIRED })
  @Matches(PasswordRegex, {
    message: UserErrorCode.PASSWORD_NOT_VALID,
  })
  password: string;

  @ApiPropertyOptional({ type: String, example: 'John' })
  @IsOptional()
  @IsString({ message: UserErrorCode.FIRST_NAME_MUST_BE_STRING })
  @Trimmed()
  @MaxLength(100, { message: UserErrorCode.FIRST_NAME_MAX })
  firstName?: string;

  @ApiPropertyOptional({ type: String, example: 'Wick' })
  @IsOptional()
  @IsString({ message: UserErrorCode.LAST_NAME_MUST_BE_STRING })
  @Trimmed()
  @MaxLength(100, { message: UserErrorCode.LAST_NAME_MAX })
  lastName?: string;
}
