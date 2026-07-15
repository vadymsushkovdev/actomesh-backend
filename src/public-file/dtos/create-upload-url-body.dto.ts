import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Trimmed } from '@src/common/decorators/trimmed.decorator';
import { publicFileUpload } from '@src/public-file/consts/public-file-upload.const';
import { PublicFileErrorCode } from '@src/public-file/enums/public-file-error-code.enum';

export class CreateUploadUrlBodyDto {
  @ApiProperty({
    type: Number,
    example: 5_242_880,
    description: `Declared file size in bytes. Max ${publicFileUpload.maxSizeBytes} (20 MB).`,
    maximum: publicFileUpload.maxSizeBytes,
  })
  @IsInt({ message: PublicFileErrorCode.SIZE_MUST_BE_NUMBER })
  @Min(1, { message: PublicFileErrorCode.SIZE_MIN })
  @Max(publicFileUpload.maxSizeBytes, {
    message: PublicFileErrorCode.SIZE_MAX,
  })
  sizeBytes: number;

  @ApiPropertyOptional({
    type: String,
    example: 'clip.mp4',
    description: 'Original file name, stored for reference.',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: PublicFileErrorCode.FILE_NAME_MUST_BE_STRING })
  @Trimmed()
  @MaxLength(255, { message: PublicFileErrorCode.FILE_NAME_MAX })
  fileName?: string;
}
