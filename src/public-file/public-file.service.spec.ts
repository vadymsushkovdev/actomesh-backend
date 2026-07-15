import { NotFoundException } from '@nestjs/common';

import { S3Service } from '@src/aws/s3.service';
import { publicFileUpload } from '@src/public-file/consts/public-file-upload.const';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { PublicFileService } from '@src/public-file/public-file.service';
import { PublicFileRepository } from '@src/public-file/repositories/public-file.repository';

type PublicFileRepositoryMock = jest.Mocked<
  Pick<PublicFileRepository, 'create' | 'save' | 'findByIdAndUserId'>
>;

type S3ServiceMock = jest.Mocked<
  Pick<S3Service, 'createPresignedUploadUrl'>
>;

const userId = 42;

const setup = () => {
  const publicFileRepository: PublicFileRepositoryMock = {
    create: jest.fn(),
    save: jest.fn(),
    findByIdAndUserId: jest.fn(),
  };
  const s3Service: S3ServiceMock = {
    createPresignedUploadUrl: jest.fn(),
  };
  const publicFileService = new PublicFileService(
    publicFileRepository as unknown as PublicFileRepository,
    s3Service as unknown as S3Service
  );

  return { publicFileService, publicFileRepository, s3Service };
};

describe(PublicFileService.name, () => {
  beforeEach(() => jest.clearAllMocks());

  it('persists an mp4 public file and returns a presigned upload url', async () => {
    const { publicFileService, publicFileRepository, s3Service } =
      setup();

    publicFileRepository.create.mockImplementation(
      (input) => input as PublicFile
    );
    publicFileRepository.save.mockImplementation(
      async (file) =>
        Object.assign(new PublicFile(), file, {
          id: 100,
        }) as PublicFile
    );
    s3Service.createPresignedUploadUrl.mockResolvedValue(
      'https://signed-url'
    );

    const result = await publicFileService.createUploadUrl(userId, {
      sizeBytes: 5_242_880,
      fileName: 'clip.mp4',
    });

    expect(result.fileId).toBe(100);
    expect(result.uploadUrl).toBe('https://signed-url');
    expect(result.contentType).toBe(publicFileUpload.contentType);
    expect(result.key).toMatch(
      new RegExp(`^${publicFileUpload.keyPrefix}/${userId}/.*\\.mp4$`)
    );

    const createArg = publicFileRepository.create.mock.calls[0]?.[0];
    expect(createArg).toMatchObject({
      userId,
      contentType: publicFileUpload.contentType,
      type: publicFileUpload.type,
      sizeBytes: 5_242_880,
      originalFileName: 'clip.mp4',
    });
    expect(s3Service.createPresignedUploadUrl).toHaveBeenCalledWith({
      key: result.key,
      contentType: publicFileUpload.contentType,
      sizeBytes: 5_242_880,
      expiresInSeconds: publicFileUpload.uploadUrlExpiresSeconds,
    });
  });

  it('throws when a file is not found for the user', async () => {
    const { publicFileService, publicFileRepository } = setup();

    publicFileRepository.findByIdAndUserId.mockResolvedValue(null);

    await expect(
      publicFileService.findUserFileOrThrow(5, userId)
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
