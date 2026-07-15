import { ApiProperty } from '@nestjs/swagger';

import { ModelValidationStatus } from '@src/model/validation/validate-model-file.helper';

export class ConfirmModelResponseDto {
  @ApiProperty({ type: Number, example: 1 })
  modelId: number;

  @ApiProperty({
    enum: ModelValidationStatus,
    example: ModelValidationStatus.VALID,
    description:
      'valid: structurally sound and all 21 canonical bones resolved. ' +
      'needs_engine_validation: structurally sound but bone coverage is ' +
      'incomplete under this fast preflight (the engine may still resolve ' +
      'it via topology fallback, and remains the authoritative validator ' +
      'either way). rejected: structural problem (bad container, missing ' +
      'mesh/skin, unsupported compression, external textures, budget ' +
      'overrun).',
  })
  status: ModelValidationStatus;

  @ApiProperty({ type: [String], example: [] })
  errors: string[];

  @ApiProperty({ type: [String], example: [] })
  warnings: string[];

  @ApiProperty({ type: Number, example: 21 })
  boneMapCoverage: number;

  @ApiProperty({ type: Number, example: 21 })
  totalCanonicalBones: number;

  @ApiProperty({ type: [String], example: [] })
  missingBones: string[];

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 8,
    description:
      'Null if the file was rejected before mesh counting.',
  })
  meshCount: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 8 })
  skinnedMeshCount: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 3 })
  textureCount: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 24000 })
  approximateTriangleCount: number | null;
}
