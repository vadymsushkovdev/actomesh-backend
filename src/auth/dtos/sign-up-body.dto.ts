import { PickType } from '@nestjs/swagger';

import { CreateUserBodyDto } from '@src/user/dtos/create-user-body.dto';

export class SignUpBodyDto extends PickType(CreateUserBodyDto, [
  'email',
  'password',
  'firstName',
  'lastName',
]) {}
