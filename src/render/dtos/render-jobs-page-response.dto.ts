import { ApiProperty } from '@nestjs/swagger';

import { RenderJobResponseDto } from '@src/render/dtos/render-job-response.dto';

export class RenderJobsPageResponseDto {
  @ApiProperty({ type: [RenderJobResponseDto] })
  items: RenderJobResponseDto[];

  @ApiProperty({
    type: Number,
    example: 42,
    description: 'Total number of renders for the current user.',
  })
  total: number;
}
