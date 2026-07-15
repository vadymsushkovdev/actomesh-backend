import { VersioningType } from '@nestjs/common';

export const versionConfig = {
  type: VersioningType.URI,
  defaultVersion: '1',
} as const;
