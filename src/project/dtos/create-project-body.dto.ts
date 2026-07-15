import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

import { Trimmed } from '@src/common/decorators/trimmed.decorator';
import { ProjectErrorCode } from '@src/project/enums/project-error-code.enum';

export class CreateProjectBodyDto {
  @ApiProperty({
    type: String,
    example: 'My Project',
    maxLength: 255,
  })
  @IsString({ message: ProjectErrorCode.NAME_MUST_BE_STRING })
  @Trimmed()
  @IsNotEmpty({ message: ProjectErrorCode.NAME_REQUIRED })
  @MaxLength(255, { message: ProjectErrorCode.NAME_MAX })
  name: string;

  @ApiPropertyOptional({
    type: Number,
    example: 1,
    description:
      'Public file id (an already-uploaded image) to use as the preview image.',
  })
  @IsOptional()
  @IsInt({
    message: ProjectErrorCode.PREVIEW_IMAGE_FILE_ID_MUST_BE_NUMBER,
  })
  @Min(1, { message: ProjectErrorCode.PREVIEW_IMAGE_FILE_ID_MIN })
  previewImageFileId?: number;
}
