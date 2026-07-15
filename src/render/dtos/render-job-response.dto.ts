import { ApiProperty } from '@nestjs/swagger';

import { RenderDuration } from '@src/render/enums/render-duration.enum';
import { RenderFpsRate } from '@src/render/enums/render-fps-rate.enum';
import { RenderStatus } from '@src/render/enums/render-status.enum';

export class RenderJobResponseDto {
  @ApiProperty({ type: Number, example: 1 })
  id: number;

  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Project id this render belongs to.',
  })
  projectId: number;

  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Public file id this render is based on.',
  })
  fileId: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description:
      'Id of the uploaded model this render targets, if any; null when the default humanoid model was used.',
  })
  modelId: number | null;

  @ApiProperty({
    enum: RenderDuration,
    example: RenderDuration.FIFTEEN_SECONDS,
  })
  duration: RenderDuration;

  @ApiProperty({
    enum: RenderFpsRate,
    example: RenderFpsRate.STANDARD,
  })
  fpsRate: RenderFpsRate;

  @ApiProperty({
    type: Number,
    example: 0,
    description:
      'In-point, in seconds, of the trimmed clip within the source video.',
  })
  startTime: number;

  @ApiProperty({ enum: RenderStatus, example: RenderStatus.QUEUED })
  status: RenderStatus;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'jobs/12-ab34cd/results',
    description:
      'S3 prefix of the render artifacts once the job succeeds; null otherwise.',
  })
  resultPrefix: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Presigned, short-lived URL of the looped animation MP4 once ' +
      'status is ACTIVE; null otherwise.',
  })
  animationUrl: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      "Presigned URL of this render's preview image (the same frame " +
      'used to refresh the project preview); null until the render is ACTIVE.',
  })
  previewImage: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Failure reason when the render status is FAILED.',
  })
  error: string | null;

  @ApiProperty({ type: String, example: '2026-06-29T10:00:00.000Z' })
  createdAt: Date;
}
