import { ApiProperty, PickType } from '@nestjs/swagger';
import {
  IsNumberString,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { UserErrorCode } from '@src/common/enums/user-error-code.enum';
import { CreateUserBodyDto } from '@src/user/dtos/create-user-body.dto';

export class ConfirmEmailBodyDto extends PickType(CreateUserBodyDto, [
  'email',
]) {
  @ApiProperty({
    type: String,
    example: '364986',
  })
  @IsString({
    message: UserErrorCode.CONFIRM_CODE_MUST_BE_STRING,
  })
  @IsNumberString(
    {},
    { message: UserErrorCode.CONFIRM_CODE_MUST_BE_NUMBER_STRING }
  )
  @MinLength(6, {
    message: UserErrorCode.CONFIRM_CODE_LENGTH_MUST_BE_6_DIGITS,
  })
  @MaxLength(6, {
    message: UserErrorCode.CONFIRM_CODE_LENGTH_MUST_BE_6_DIGITS,
  })
  confirmationCode: string;
}
