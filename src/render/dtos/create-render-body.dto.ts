import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';

import { RenderDuration } from '@src/render/enums/render-duration.enum';
import { RenderErrorCode } from '@src/render/enums/render-error-code.enum';
import { RenderFpsRate } from '@src/render/enums/render-fps-rate.enum';

export class CreateRenderBodyDto {
  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Project id this render belongs to.',
  })
  @IsInt({ message: RenderErrorCode.PROJECT_ID_MUST_BE_NUMBER })
  @Min(1, { message: RenderErrorCode.PROJECT_ID_MIN })
  projectId: number;

  @ApiProperty({
    type: Number,
    example: 1,
    description:
      'Public file id returned by POST /public-files/upload-url.',
  })
  @IsInt({ message: RenderErrorCode.FILE_ID_MUST_BE_NUMBER })
  @Min(1, { message: RenderErrorCode.FILE_ID_MIN })
  fileId: number;

  @ApiProperty({
    enum: RenderDuration,
    example: RenderDuration.FIFTEEN_SECONDS,
    description: 'Render output duration in seconds (5, 10 or 15).',
  })
  @IsEnum(RenderDuration, {
    message: RenderErrorCode.DURATION_INVALID,
  })
  duration: RenderDuration;

  @ApiProperty({
    enum: RenderFpsRate,
    example: RenderFpsRate.STANDARD,
    description: 'Frames per second (8, 24 or 60).',
  })
  @IsEnum(RenderFpsRate, {
    message: RenderErrorCode.FPS_RATE_INVALID,
  })
  fpsRate: RenderFpsRate;

  @ApiProperty({
    type: Number,
    example: 0,
    required: false,
    description:
      'In-point, in seconds, of the trimmed clip within the source video. Defaults to 0.',
  })
  @IsOptional()
  @IsNumber({}, { message: RenderErrorCode.START_TIME_INVALID })
  @Min(0, { message: RenderErrorCode.START_TIME_INVALID })
  startTime?: number;

  @ApiProperty({
    type: Number,
    example: 1,
    required: false,
    description:
      'Id of a model uploaded to this project to render onto, in place of the default humanoid model. Must belong to the requesting user and the given project.',
  })
  @IsOptional()
  @IsInt({ message: RenderErrorCode.MODEL_ID_MUST_BE_NUMBER })
  @Min(1, { message: RenderErrorCode.MODEL_ID_MIN })
  modelId?: number;
}
