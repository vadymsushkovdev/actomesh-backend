import { ApiProperty } from '@nestjs/swagger';

import { publicFileUpload } from '@src/public-file/consts/public-file-upload.const';

export class UploadUrlResponseDto {
  @ApiProperty({
    type: Number,
    example: 1,
    description:
      'Public file identifier. Pass this as fileId when creating a render.',
  })
  fileId: number;

  @ApiProperty({
    type: String,
    example:
      'https://s3.eu-central-1.amazonaws.com/actomesh-files/videos/1/uuid.mp4?...',
    description:
      'Presigned PUT URL. Upload the mp4 with header Content-Type: video/mp4.',
  })
  uploadUrl: string;

  @ApiProperty({
    type: String,
    example: 'videos/1/3f6c1e8a-....mp4',
    description: 'Object key inside the bucket.',
  })
  key: string;

  @ApiProperty({
    type: String,
    example: publicFileUpload.contentType,
  })
  contentType: string;

  @ApiProperty({
    type: Number,
    example: publicFileUpload.uploadUrlExpiresSeconds,
    description: 'Seconds until the upload URL expires.',
  })
  expiresInSeconds: number;
}
