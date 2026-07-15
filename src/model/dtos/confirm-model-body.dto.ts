import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional } from 'class-validator';

export class ConfirmModelBodyDto {
  @ApiPropertyOptional({
    type: Object,
    example: { hips: 'Root_Hips' },
    description:
      'Explicit canonical-bone -> armature-bone-name overrides, applied after all automatic mapping tiers.',
  })
  @IsOptional()
  @IsObject()
  boneMapOverrides?: Record<string, string>;
}
