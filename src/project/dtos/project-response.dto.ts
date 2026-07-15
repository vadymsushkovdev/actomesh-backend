import { ApiProperty } from '@nestjs/swagger';

export class ProjectResponseDto {
  @ApiProperty({ type: Number, example: 1 })
  id: number;

  @ApiProperty({ type: String, example: 'My Project' })
  name: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://d3mq29c4psxpfx.cloudfront.net/previews/...',
    description:
      "Presigned URL of the project's preview image; null until one is set.",
  })
  previewImage: string | null;

  @ApiProperty({ type: String, example: '2026-06-29T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({
    type: Number,
    example: 3,
    description: 'Number of renders created under this project.',
  })
  rendersCount: number;
}
