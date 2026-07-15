import { Injectable, NotFoundException } from '@nestjs/common';

import { S3Service } from '@src/aws/s3.service';
import { MessageDto } from '@src/common/dtos/message.dto';
import { modelUpload } from '@src/model/consts/model-upload.const';
import { ConfirmModelBodyDto } from '@src/model/dtos/confirm-model-body.dto';
import { ConfirmModelResponseDto } from '@src/model/dtos/confirm-model-response.dto';
import { CreateModelBodyDto } from '@src/model/dtos/create-model-body.dto';
import { CreateModelResponseDto } from '@src/model/dtos/create-model-response.dto';
import { ModelListItemResponseDto } from '@src/model/dtos/model-list-item-response.dto';
import { ModelsPageResponseDto } from '@src/model/dtos/models-page-response.dto';
import { Model } from '@src/model/entities/model.entity';
import { ModelErrorCode } from '@src/model/enums/model-error-code.enum';
import { ModelSuccessCode } from '@src/model/enums/model-success-code.enum';
import { ModelRepository } from '@src/model/repositories/model.repository';
import { validateModelFile } from '@src/model/validation/validate-model-file.helper';
import { ProjectService } from '@src/project/project.service';
import { PublicFileService } from '@src/public-file/public-file.service';

@Injectable()
export class ModelService {
  constructor(
    private readonly modelRepository: ModelRepository,
    private readonly publicFileService: PublicFileService,
    private readonly projectService: ProjectService,
    private readonly s3Service: S3Service
  ) {}

  public async createModel(
    userId: number,
    { projectId, name, type, sizeBytes, fileName }: CreateModelBodyDto
  ): Promise<CreateModelResponseDto> {
    await this.projectService.findUserProjectOrThrow(
      projectId,
      userId
    );

    const { fileId, uploadUrl, key, contentType, expiresInSeconds } =
      await this.publicFileService.createUploadUrl(
        userId,
        { sizeBytes, fileName },
        {
          type: modelUpload.type,
          contentType: modelUpload.contentType,
          keyPrefix: modelUpload.keyPrefix,
          fileExtension: this.resolveFileExtension(fileName),
          uploadUrlExpiresSeconds:
            modelUpload.uploadUrlExpiresSeconds,
        }
      );

    const model = await this.modelRepository.save(
      this.modelRepository.create({
        userId,
        projectId,
        publicFileId: fileId,
        name,
        type,
        pinned: false,
      })
    );

    return {
      modelId: model.id,
      uploadUrl,
      key,
      contentType,
      expiresInSeconds,
      name: model.name,
      type: model.type,
      pinned: model.pinned,
      createdAt: model.createdAt,
    };
  }

  public async getModels(
    userId: number,
    projectId: number,
    limit: number,
    offset: number
  ): Promise<ModelsPageResponseDto> {
    await this.projectService.findUserProjectOrThrow(
      projectId,
      userId
    );

    const [models, total] =
      await this.modelRepository.findManyByProjectId(
        projectId,
        userId,
        limit,
        offset
      );

    const items: ModelListItemResponseDto[] = models.map((model) => ({
      id: model.id,
      name: model.name,
      type: model.type,
      updatedAt: model.updatedAt,
    }));

    return { items, total };
  }

  public async deleteModel(
    userId: number,
    id: number
  ): Promise<MessageDto> {
    const model = await this.findUserModelOrThrow(id, userId);

    await this.modelRepository.remove(model);

    return { message: ModelSuccessCode.DELETED };
  }

  /**
   * Layer-1 preflight only (see validateModelFile) — downloads the object
   * the client already uploaded and runs fast structural + bone-mapping
   * checks. This is NOT the authoritative validator; the engine's
   * Blender-side import remains the source of truth for whether the asset
   * actually renders correctly.
   */
  public async confirmModel(
    userId: number,
    id: number,
    { boneMapOverrides }: ConfirmModelBodyDto
  ): Promise<ConfirmModelResponseDto> {
    const model = await this.findUserModelOrThrow(id, userId);
    const buffer = await this.s3Service.getObjectBuffer(
      model.publicFile.key
    );
    const result = validateModelFile(buffer, boneMapOverrides ?? {});

    model.validationStatus = result.status;
    model.rigReport = result.boneMapReport
      ? { ...result.boneMapReport, summary: result.summary }
      : null;
    await this.modelRepository.save(model);

    return {
      modelId: model.id,
      status: result.status,
      errors: result.errors,
      warnings: result.boneMapReport?.warnings ?? [],
      boneMapCoverage: result.boneMapReport?.resolved ?? 0,
      totalCanonicalBones: result.boneMapReport?.total ?? 0,
      missingBones: result.boneMapReport?.missing ?? [],
      meshCount: result.summary?.meshCount ?? null,
      skinnedMeshCount: result.summary?.skinnedMeshCount ?? null,
      textureCount: result.summary?.textureCount ?? null,
      approximateTriangleCount:
        result.summary?.approximateTriangleCount ?? null,
    };
  }

  /**
   * Used when a model is referenced from outside its own project scope
   * (e.g. render creation) to confirm it belongs to both the requesting
   * user and the given project before it can be used.
   */
  public async findUserProjectModelOrThrow(
    id: number,
    userId: number,
    projectId: number
  ): Promise<Model> {
    const model =
      await this.modelRepository.findByIdUserIdAndProjectId(
        id,
        userId,
        projectId
      );

    if (!model) {
      throw new NotFoundException(ModelErrorCode.NOT_FOUND);
    }

    return model;
  }

  private async findUserModelOrThrow(
    id: number,
    userId: number
  ): Promise<Model> {
    const model = await this.modelRepository.findByIdAndUserId(
      id,
      userId
    );

    if (!model) {
      throw new NotFoundException(ModelErrorCode.NOT_FOUND);
    }

    return model;
  }

  private resolveFileExtension(fileName: string | undefined): string {
    const extension = fileName?.split('.').pop()?.toLowerCase();

    return extension &&
      (
        modelUpload.allowedFileExtensions as readonly string[]
      ).includes(extension)
      ? extension
      : modelUpload.defaultFileExtension;
  }
}
