import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { S3Service } from '@src/aws/s3.service';
import { publicFileUpload } from '@src/public-file/consts/public-file-upload.const';
import { CreateUploadUrlBodyDto } from '@src/public-file/dtos/create-upload-url-body.dto';
import { UploadUrlResponseDto } from '@src/public-file/dtos/upload-url-response.dto';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { PublicFileErrorCode } from '@src/public-file/enums/public-file-error-code.enum';
import { PublicFileRepository } from '@src/public-file/repositories/public-file.repository';
import { UploadConfig } from '@src/public-file/types/upload-config.type';

@Injectable()
export class PublicFileService {
  constructor(
    private readonly publicFileRepository: PublicFileRepository,
    private readonly s3Service: S3Service
  ) {}

  public async createUploadUrl(
    userId: number,
    { sizeBytes, fileName }: CreateUploadUrlBodyDto,
    config: UploadConfig = publicFileUpload
  ): Promise<UploadUrlResponseDto> {
    const key = this.buildKey(userId, config);
    const publicFile = await this.publicFileRepository.save(
      this.publicFileRepository.create({
        userId,
        key,
        type: config.type,
        contentType: config.contentType,
        sizeBytes,
        originalFileName: fileName ?? null,
      })
    );
    const uploadUrl = await this.s3Service.createPresignedUploadUrl({
      key,
      contentType: config.contentType,
      sizeBytes,
      expiresInSeconds: config.uploadUrlExpiresSeconds,
    });

    return {
      fileId: publicFile.id,
      uploadUrl,
      key,
      contentType: config.contentType,
      expiresInSeconds: config.uploadUrlExpiresSeconds,
    };
  }

  /**
   * Persists a PublicFile row for an object the server itself placed in the
   * bucket (e.g. a preview image copied from a render job), rather than one
   * uploaded by the client via a presigned URL.
   */
  public async createFromKey(
    userId: number,
    key: string,
    type: string,
    contentType: string
  ): Promise<PublicFile> {
    return this.publicFileRepository.save(
      this.publicFileRepository.create({
        userId,
        key,
        type,
        contentType,
        sizeBytes: null,
        originalFileName: null,
      })
    );
  }

  public async findUserFileOrThrow(
    fileId: number,
    userId: number
  ): Promise<PublicFile> {
    const publicFile =
      await this.publicFileRepository.findByIdAndUserId(
        fileId,
        userId
      );

    if (!publicFile) {
      throw new NotFoundException(PublicFileErrorCode.NOT_FOUND);
    }

    return publicFile;
  }

  private buildKey(userId: number, config: UploadConfig): string {
    return `${config.keyPrefix}/${userId}/${randomUUID()}.${config.fileExtension}`;
  }
}
