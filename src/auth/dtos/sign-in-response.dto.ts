import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

import { jwtExample } from '@src/auth/consts/jwt-example.const';
import { UserProfileResponseDto } from '@src/user/dtos/user-profile-response.dto';

export class SignInResponseDto {
  @ApiProperty({ type: String, example: jwtExample, nullable: false })
  @IsNotEmpty()
  @IsString()
  accessToken: string;

  @ApiProperty({ type: String, example: jwtExample, nullable: false })
  @IsNotEmpty()
  @IsString()
  refreshToken: string;

  @ApiProperty({ type: () => UserProfileResponseDto })
  @ValidateNested()
  user: UserProfileResponseDto;
}
