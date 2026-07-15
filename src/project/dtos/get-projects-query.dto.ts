import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

import { SortOrder } from '@src/common/enums/sort-order.enum';
import { ProjectErrorCode } from '@src/project/enums/project-error-code.enum';
import { ProjectOrderBy } from '@src/project/enums/project-order-by.enum';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class GetProjectsQueryDto {
  @ApiProperty({
    type: Number,
    example: DEFAULT_LIMIT,
    required: false,
    description: `Max number of projects to return. Defaults to ${DEFAULT_LIMIT}, up to ${MAX_LIMIT}.`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ProjectErrorCode.LIMIT_INVALID })
  @Min(1, { message: ProjectErrorCode.LIMIT_INVALID })
  @Max(MAX_LIMIT, { message: ProjectErrorCode.LIMIT_INVALID })
  limit: number = DEFAULT_LIMIT;

  @ApiProperty({
    type: Number,
    example: 0,
    required: false,
    description: 'Number of projects to skip. Defaults to 0.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ProjectErrorCode.OFFSET_INVALID })
  @Min(0, { message: ProjectErrorCode.OFFSET_INVALID })
  offset: number = 0;

  @ApiPropertyOptional({
    enum: ProjectOrderBy,
    example: ProjectOrderBy.UPDATED_AT,
    default: ProjectOrderBy.UPDATED_AT,
    description: 'Field to sort projects by.',
  })
  @IsOptional()
  @IsEnum(ProjectOrderBy, {
    message: ProjectErrorCode.ORDER_BY_INVALID,
  })
  orderBy: ProjectOrderBy = ProjectOrderBy.UPDATED_AT;

  @ApiPropertyOptional({
    enum: SortOrder,
    example: SortOrder.DESC,
    default: SortOrder.DESC,
    description: 'Sort direction.',
  })
  @IsOptional()
  @IsEnum(SortOrder, { message: ProjectErrorCode.ORDER_INVALID })
  order: SortOrder = SortOrder.DESC;
}
