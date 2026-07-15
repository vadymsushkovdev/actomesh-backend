import { CloudFrontSignerService } from '@src/aws/cloudfront-signer.service';

const PREVIEW_IMAGE_URL_EXPIRES_SECONDS = 300;

export function resolvePreviewImageUrl(
  cloudFrontSignerService: CloudFrontSignerService,
  previewImage: string | null
): string | null {
  if (!previewImage) {
    return null;
  }

  return cloudFrontSignerService.createSignedUrl(
    previewImage,
    PREVIEW_IMAGE_URL_EXPIRES_SECONDS
  );
}
