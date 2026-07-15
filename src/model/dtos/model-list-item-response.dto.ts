import { ApiProperty } from '@nestjs/swagger';

import { ModelType } from '@src/model/enums/model-type.enum';

export class ModelListItemResponseDto {
  @ApiProperty({ type: Number, example: 1 })
  id: number;

  @ApiProperty({ type: String, example: 'My Character' })
  name: string;

  @ApiProperty({ enum: ModelType, example: ModelType.VRM })
  type: ModelType;

  @ApiProperty({ type: String, example: '2026-07-10T10:00:00.000Z' })
  updatedAt: Date;
}
