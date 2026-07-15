import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { UserStatus } from '@src/user/enums/user-status.enum';

export class UserProfileResponseDto {
  @ApiProperty({ type: Number, example: 1 })
  id: number;

  @ApiProperty({ type: String, example: 'example@email.com' })
  email: string;

  @ApiPropertyOptional({ type: String, example: 'John' })
  firstName?: string | null;

  @ApiPropertyOptional({ type: String, example: 'Wick' })
  lastName?: string | null;

  @ApiProperty({ enum: UserStatus, example: UserStatus.ACTIVE })
  status: UserStatus;

  @ApiProperty({ type: String, example: '2026-06-05T13:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ type: String, example: '2026-06-05T13:00:00.000Z' })
  updatedAt: Date;
}
