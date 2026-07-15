import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Queue } from 'bullmq';

import { CloudFrontSignerService } from '@src/aws/cloudfront-signer.service';
import { S3Service } from '@src/aws/s3.service';
import { MessageDto } from '@src/common/dtos/message.dto';
import { resolvePreviewImageUrl } from '@src/common/helpers/resolve-preview-image-url.helper';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { ModelService } from '@src/model/model.service';
import { ProjectService } from '@src/project/project.service';
import { PublicFileService } from '@src/public-file/public-file.service';
import {
  PROCESS_RENDER_JOB,
  ProcessRenderJobData,
  RENDER_QUEUE,
  renderQueueJobId,
} from '@src/render/consts/render-queue.const';
import { CreateRenderBodyDto } from '@src/render/dtos/create-render-body.dto';
import { RenderJobResponseDto } from '@src/render/dtos/render-job-response.dto';
import { RenderJobsPageResponseDto } from '@src/render/dtos/render-jobs-page-response.dto';
import { RenderJob } from '@src/render/entities/render-job.entity';
import { RenderErrorCode } from '@src/render/enums/render-error-code.enum';
import { RenderStatus } from '@src/render/enums/render-status.enum';
import { RenderSuccessCode } from '@src/render/enums/render-success-code.enum';
import { resolveAnimationUrl } from '@src/render/helpers/resolve-animation-url.helper';
import { RenderJobRepository } from '@src/render/repositories/render-job.repository';

@Injectable()
export class RenderService {
  constructor(
    private readonly renderJobRepository: RenderJobRepository,
    private readonly publicFileService: PublicFileService,
    private readonly projectService: ProjectService,
    private readonly modelService: ModelService,
    private readonly s3Service: S3Service,
    private readonly configService: CustomConfigService,
    private readonly cloudFrontSignerService: CloudFrontSignerService,
    @InjectQueue(RENDER_QUEUE)
    private readonly renderQueue: Queue<ProcessRenderJobData>
  ) {}

  public async createRender(
    userId: number,
    {
      projectId,
      fileId,
      duration,
      fpsRate,
      startTime,
      modelId,
    }: CreateRenderBodyDto
  ): Promise<RenderJobResponseDto> {
    await this.projectService.findUserProjectOrThrow(
      projectId,
      userId
    );
    await this.publicFileService.findUserFileOrThrow(fileId, userId);

    if (modelId !== undefined) {
      await this.modelService.findUserProjectModelOrThrow(
        modelId,
        userId,
        projectId
      );
    }

    const renderJob = await this.renderJobRepository.save(
      this.renderJobRepository.create({
        userId,
        projectId,
        publicFileId: fileId,
        modelId: modelId ?? null,
        durationSeconds: duration,
        fpsRate,
        startTimeSeconds: startTime ?? 0,
        status: RenderStatus.QUEUED,
      })
    );

    await this.renderQueue.add(
      PROCESS_RENDER_JOB,
      { renderJobId: renderJob.id },
      {
        jobId: renderQueueJobId(renderJob.id),
        attempts: 1,
        removeOnComplete: true,
        removeOnFail: 500,
      }
    );

    return this.toResponse(renderJob);
  }

  public async getRenders(
    userId: number,
    projectId: number,
    limit: number,
    offset: number
  ): Promise<RenderJobsPageResponseDto> {
    await this.projectService.findUserProjectOrThrow(
      projectId,
      userId
    );

    const [renderJobs, total] =
      await this.renderJobRepository.findManyByProjectId(
        projectId,
        userId,
        limit,
        offset
      );

    const items = await Promise.all(
      renderJobs.map((renderJob) => this.toResponse(renderJob))
    );

    return { items, total };
  }

  public async getRenderById(
    userId: number,
    id: number
  ): Promise<RenderJobResponseDto> {
    const renderJob = await this.findUserRenderOrThrow(id, userId);

    return this.toResponse(renderJob);
  }

  public async deleteRender(
    userId: number,
    id: number
  ): Promise<MessageDto> {
    const renderJob = await this.findUserRenderOrThrow(id, userId);

    await this.removeQueuedJob(renderJob.id);
    await this.renderJobRepository.remove(renderJob);

    return { message: RenderSuccessCode.DELETED };
  }

  private async findUserRenderOrThrow(
    id: number,
    userId: number
  ): Promise<RenderJob> {
    const renderJob =
      await this.renderJobRepository.findByIdAndUserId(id, userId);

    if (!renderJob) {
      throw new NotFoundException(RenderErrorCode.NOT_FOUND);
    }

    return renderJob;
  }

  /**
   * Best-effort removal of a not-yet-started queue job so a deleted render is
   * not picked up later. A job that is already active cannot be removed and is
   * left to finish; the processor skips persistence when the row is gone.
   */
  private async removeQueuedJob(renderJobId: number): Promise<void> {
    try {
      await this.renderQueue.remove(renderQueueJobId(renderJobId));
    } catch {
      // Job is locked/active — nothing to remove.
    }
  }

  private async toResponse(
    renderJob: RenderJob
  ): Promise<RenderJobResponseDto> {
    const animationUrl = await resolveAnimationUrl(
      this.s3Service,
      this.configService,
      renderJob.animationKey
    );
    const previewImage = resolvePreviewImageUrl(
      this.cloudFrontSignerService,
      renderJob.previewImagePublicFile?.key ?? null
    );

    return {
      id: renderJob.id,
      projectId: renderJob.projectId,
      fileId: renderJob.publicFileId,
      modelId: renderJob.modelId,
      duration: renderJob.durationSeconds,
      fpsRate: renderJob.fpsRate,
      startTime: renderJob.startTimeSeconds,
      status: renderJob.status,
      resultPrefix: renderJob.resultPrefix ?? null,
      animationUrl,
      previewImage,
      error: renderJob.error ?? null,
      createdAt: renderJob.createdAt,
    };
  }
}
