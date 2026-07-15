import { PickType } from '@nestjs/swagger';

import { CreateUserBodyDto } from '@src/user/dtos/create-user-body.dto';

export class SignInBodyDto extends PickType(CreateUserBodyDto, [
  'email',
  'password',
]) {}
