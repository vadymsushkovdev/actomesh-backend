import { ApiProperty } from '@nestjs/swagger';

import { ModelType } from '@src/model/enums/model-type.enum';

export class CreateModelResponseDto {
  @ApiProperty({ type: Number, example: 1 })
  modelId: number;

  @ApiProperty({
    type: String,
    example:
      'https://s3.eu-central-1.amazonaws.com/actomesh-files/models/1/uuid.glb?...',
    description: 'Presigned PUT URL to upload the model file to.',
  })
  uploadUrl: string;

  @ApiProperty({
    type: String,
    example: 'models/1/3f6c1e8a-....glb',
    description: 'Object key inside the bucket.',
  })
  key: string;

  @ApiProperty({ type: String, example: 'model/gltf-binary' })
  contentType: string;

  @ApiProperty({
    type: Number,
    example: 900,
    description: 'Seconds until the upload URL expires.',
  })
  expiresInSeconds: number;

  @ApiProperty({ type: String, example: 'My Character' })
  name: string;

  @ApiProperty({ enum: ModelType, example: ModelType.VRM })
  type: ModelType;

  @ApiProperty({ type: Boolean, example: false })
  pinned: boolean;

  @ApiProperty({ type: String, example: '2026-07-10T10:00:00.000Z' })
  createdAt: Date;
}
