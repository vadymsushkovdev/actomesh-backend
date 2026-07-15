import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

import { ModelErrorCode } from '@src/model/enums/model-error-code.enum';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class GetModelsQueryDto {
  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Project to list models for.',
  })
  @Type(() => Number)
  @IsInt({ message: ModelErrorCode.PROJECT_ID_MUST_BE_NUMBER })
  @Min(1, { message: ModelErrorCode.PROJECT_ID_MIN })
  projectId: number;

  @ApiProperty({
    type: Number,
    example: DEFAULT_LIMIT,
    required: false,
    description: `Max number of models to return. Defaults to ${DEFAULT_LIMIT}, up to ${MAX_LIMIT}.`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ModelErrorCode.LIMIT_INVALID })
  @Min(1, { message: ModelErrorCode.LIMIT_INVALID })
  @Max(MAX_LIMIT, { message: ModelErrorCode.LIMIT_INVALID })
  limit: number = DEFAULT_LIMIT;

  @ApiProperty({
    type: Number,
    example: 0,
    required: false,
    description: 'Number of models to skip. Defaults to 0.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ModelErrorCode.OFFSET_INVALID })
  @Min(0, { message: ModelErrorCode.OFFSET_INVALID })
  offset: number = 0;
}
