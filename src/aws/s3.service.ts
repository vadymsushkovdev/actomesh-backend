import { Injectable } from '@nestjs/common';
import {
  CopyObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { S3MissingObjectErrors } from '@src/aws/consts/s3-missing-object-errors.const';
import { CustomConfigService } from '@src/custom-config/custom-config.service';

type PresignedUploadInput = {
  key: string;
  contentType: string;
  sizeBytes: number;
  expiresInSeconds: number;
};

type ObjectMetadata = {
  sizeBytes: number;
  contentType: string | null;
};

@Injectable()
export class S3Service {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(private readonly configService: CustomConfigService) {
    this.bucket = this.configService.get<string>('S3_FILES_BUCKET');

    const accessKeyId = this.getOptional('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.getOptional('AWS_SECRET_ACCESS_KEY');

    this.client = new S3Client({
      region: this.configService.get<string>('AWS_REGION'),
      credentials:
        accessKeyId && secretAccessKey
          ? { accessKeyId, secretAccessKey }
          : undefined,
      // Keep the SDK from baking an x-amz-checksum-* header into the
      // presigned URL signature; otherwise a plain client PUT (browser,
      // curl) that omits that header is rejected with HTTP 400.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  public async createPresignedUploadUrl({
    key,
    contentType,
    sizeBytes,
    expiresInSeconds,
  }: PresignedUploadInput): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: sizeBytes,
    });
    return getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });
  }

  public async createPresignedDownloadUrl(
    key: string,
    expiresInSeconds: number,
    bucket: string = this.bucket
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });
  }

  /**
   * Server-side copies an object from another bucket (e.g. the Modal jobs
   * bucket) into this service's own bucket, so the result is reachable
   * through the app's normal file-serving path (S3 presigned/CloudFront).
   */
  public async copyObject(
    sourceBucket: string,
    sourceKey: string,
    destinationKey: string,
    contentType: string
  ): Promise<void> {
    await this.client.send(
      new CopyObjectCommand({
        Bucket: this.bucket,
        Key: destinationKey,
        CopySource: `${sourceBucket}/${encodeURIComponent(sourceKey)}`,
        ContentType: contentType,
        MetadataDirective: 'REPLACE',
      })
    );
  }

  /**
   * Downloads an object's full contents into memory. Only intended for
   * small-to-moderate files (e.g. model preflight validation) — not
   * suitable for large media without streaming.
   */
  public async getObjectBuffer(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key })
    );
    const bytes = await response.Body!.transformToByteArray();

    return Buffer.from(bytes);
  }

  public async getObjectMetadata(
    key: string
  ): Promise<ObjectMetadata | null> {
    try {
      const response = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key })
      );

      return {
        sizeBytes: response.ContentLength ?? 0,
        contentType: response.ContentType ?? null,
      };
    } catch (error) {
      if (this.isMissingObjectError(error)) {
        return null;
      }

      throw error;
    }
  }

  private isMissingObjectError(error: unknown): boolean {
    const awsError = error as {
      name?: string;
      $metadata?: { httpStatusCode?: number };
    };

    return (
      (awsError.name !== undefined &&
        S3MissingObjectErrors.includes(awsError.name)) ||
      awsError.$metadata?.httpStatusCode === 404
    );
  }

  private getOptional(name: string): string | undefined {
    const value = this.configService
      .getOptional<string>(name)
      ?.trim();

    return value ? value : undefined;
  }
}
