import { ApiProperty } from '@nestjs/swagger';

import { ProjectResponseDto } from '@src/project/dtos/project-response.dto';

export class ProjectsPageResponseDto {
  @ApiProperty({ type: [ProjectResponseDto] })
  items: ProjectResponseDto[];

  @ApiProperty({
    type: Number,
    example: 42,
    description: 'Total number of projects for the current user.',
  })
  total: number;
}
