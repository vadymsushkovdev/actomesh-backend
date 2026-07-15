import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Trimmed } from '@src/common/decorators/trimmed.decorator';
import { modelUpload } from '@src/model/consts/model-upload.const';
import { ModelErrorCode } from '@src/model/enums/model-error-code.enum';
import { ModelType } from '@src/model/enums/model-type.enum';

export class CreateModelBodyDto {
  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Project this model belongs to.',
  })
  @IsInt({ message: ModelErrorCode.PROJECT_ID_MUST_BE_NUMBER })
  @Min(1, { message: ModelErrorCode.PROJECT_ID_MIN })
  projectId: number;

  @ApiProperty({
    type: String,
    example: 'My Character',
    maxLength: 255,
  })
  @IsString({ message: ModelErrorCode.NAME_MUST_BE_STRING })
  @Trimmed()
  @IsNotEmpty({ message: ModelErrorCode.NAME_REQUIRED })
  @MaxLength(255, { message: ModelErrorCode.NAME_MAX })
  name: string;

  @ApiProperty({
    enum: ModelType,
    example: ModelType.VRM,
    description: 'Skeleton/rig type of the uploaded model.',
  })
  @IsEnum(ModelType, { message: ModelErrorCode.TYPE_INVALID })
  type: ModelType;

  @ApiProperty({
    type: Number,
    example: 5_242_880,
    description: `Declared file size in bytes. Max ${modelUpload.maxSizeBytes} (100 MB).`,
    maximum: modelUpload.maxSizeBytes,
  })
  @IsInt({ message: ModelErrorCode.SIZE_MUST_BE_NUMBER })
  @Min(1, { message: ModelErrorCode.SIZE_MIN })
  @Max(modelUpload.maxSizeBytes, { message: ModelErrorCode.SIZE_MAX })
  sizeBytes: number;

  @ApiPropertyOptional({
    type: String,
    example: 'character.glb',
    description:
      'Original file name, stored for reference and used to infer the upload key extension (.glb/.vrm).',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: ModelErrorCode.FILE_NAME_MUST_BE_STRING })
  @Trimmed()
  @MaxLength(255, { message: ModelErrorCode.FILE_NAME_MAX })
  fileName?: string;
}
