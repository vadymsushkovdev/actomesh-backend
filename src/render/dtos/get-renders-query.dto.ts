import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

import { RenderErrorCode } from '@src/render/enums/render-error-code.enum';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class GetRendersQueryDto {
  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Project to list renders for.',
  })
  @Type(() => Number)
  @IsInt({ message: RenderErrorCode.PROJECT_ID_MUST_BE_NUMBER })
  @Min(1, { message: RenderErrorCode.PROJECT_ID_MIN })
  projectId: number;

  @ApiProperty({
    type: Number,
    example: DEFAULT_LIMIT,
    required: false,
    description: `Max number of renders to return. Defaults to ${DEFAULT_LIMIT}, up to ${MAX_LIMIT}.`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: RenderErrorCode.LIMIT_INVALID })
  @Min(1, { message: RenderErrorCode.LIMIT_INVALID })
  @Max(MAX_LIMIT, { message: RenderErrorCode.LIMIT_INVALID })
  limit: number = DEFAULT_LIMIT;

  @ApiProperty({
    type: Number,
    example: 0,
    required: false,
    description: 'Number of renders to skip. Defaults to 0.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: RenderErrorCode.OFFSET_INVALID })
  @Min(0, { message: RenderErrorCode.OFFSET_INVALID })
  offset: number = 0;
}
