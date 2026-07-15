import { IntersectionType, PickType } from '@nestjs/swagger';

import { ConfirmEmailBodyDto } from '@src/user/dtos/confirm-email-body.dto';
import { CreateUserBodyDto } from '@src/user/dtos/create-user-body.dto';

export class ConfirmForgotPasswordRequestBodyDto extends IntersectionType(
  ConfirmEmailBodyDto,
  PickType(CreateUserBodyDto, ['password'])
) {}
