import { S3Service } from '@src/aws/s3.service';
import { CustomConfigService } from '@src/custom-config/custom-config.service';

const ANIMATION_URL_EXPIRES_SECONDS = 900;

/**
 * The animation MP4 lives in the Modal jobs bucket (`ACTOMARROW_JOBS_BUCKET`),
 * not the app's own `S3_FILES_BUCKET`, so it needs an explicit bucket override.
 */
export async function resolveAnimationUrl(
  s3Service: S3Service,
  configService: CustomConfigService,
  animationKey: string | null
): Promise<string | null> {
  if (!animationKey) {
    return null;
  }

  const jobsBucket = configService.get<string>(
    'ACTOMARROW_JOBS_BUCKET'
  );

  return s3Service.createPresignedDownloadUrl(
    animationKey,
    ANIMATION_URL_EXPIRES_SECONDS,
    jobsBucket
  );
}
