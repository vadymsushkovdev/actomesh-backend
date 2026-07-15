import { ApiProperty } from '@nestjs/swagger';

import { ModelListItemResponseDto } from '@src/model/dtos/model-list-item-response.dto';

export class ModelsPageResponseDto {
  @ApiProperty({ type: [ModelListItemResponseDto] })
  items: ModelListItemResponseDto[];

  @ApiProperty({
    type: Number,
    example: 12,
    description: 'Total number of models in the project.',
  })
  total: number;
}
