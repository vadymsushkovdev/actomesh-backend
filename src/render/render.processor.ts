import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { randomUUID } from 'crypto';

import { S3Service } from '@src/aws/s3.service';
import {
  parseNonNegativeInt,
  parsePositiveInt,
} from '@src/common/helpers/parse-positive-int.helper';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { ModalService } from '@src/modal/modal.service';
import { ModalBatchJobInput } from '@src/modal/types/modal-batch.type';
import { projectPreviewImage } from '@src/project/consts/project-preview-image.const';
import { ProjectService } from '@src/project/project.service';
import { PublicFileService } from '@src/public-file/public-file.service';
import {
  ProcessRenderJobData,
  RENDER_QUEUE,
} from '@src/render/consts/render-queue.const';
import { RenderJob } from '@src/render/entities/render-job.entity';
import { RenderStatus } from '@src/render/enums/render-status.enum';
import { resolveAnimationUrl } from '@src/render/helpers/resolve-animation-url.helper';
import { RenderGateway } from '@src/render/render.gateway';
import { RenderBatchDispatcher } from '@src/render/render-batch.dispatcher';
import { RenderJobRepository } from '@src/render/repositories/render-job.repository';

const INPUT_URL_EXPIRES_SECONDS = 900;
const TARGET_ANIMATION_SAMPLE_FPS = 12;

// Up to 10 renders processed at once so the batch dispatcher can fill a
// full batch (matches the `MODAL_BATCH_SIZE` ceiling).
@Processor(RENDER_QUEUE, { concurrency: 10 })
export class RenderProcessor extends WorkerHost {
  private readonly logger = new Logger(RenderProcessor.name);

  private readonly maxPeople: number;
  private readonly maxFrames: number;
  private readonly device: string;
  private readonly inferenceType: string;
  private readonly defaultMaketS3Key: string;

  constructor(
    private readonly renderJobRepository: RenderJobRepository,
    private readonly s3Service: S3Service,
    private readonly dispatcher: RenderBatchDispatcher,
    private readonly modalService: ModalService,
    private readonly gateway: RenderGateway,
    private readonly configService: CustomConfigService,
    private readonly publicFileService: PublicFileService,
    private readonly projectService: ProjectService
  ) {
    super();
    this.maxPeople = parsePositiveInt(
      this.configService.getOptional<string>(
        'MODAL_PROCESS_MAX_PEOPLE'
      ),
      3
    );
    this.maxFrames = parseNonNegativeInt(
      this.configService.getOptional<string>(
        'MODAL_PROCESS_MAX_FRAMES'
      ),
      0
    );
    this.device =
      this.configService.getOptional<string>(
        'MODAL_PROCESS_DEVICE'
      ) ?? 'cuda';
    this.inferenceType =
      this.configService.getOptional<string>(
        'MODAL_PROCESS_INFERENCE_TYPE'
      ) ?? 'body';
    this.defaultMaketS3Key = this.configService.get<string>(
      'DEFAULT_MAKET_S3_KEY'
    );
  }

  public async process(
    job: Job<ProcessRenderJobData>
  ): Promise<void> {
    const renderJob = await this.renderJobRepository.findOne({
      where: { id: job.data.renderJobId },
      relations: { publicFile: true, model: { publicFile: true } },
    });

    if (!renderJob) {
      this.logger.warn(
        `Render job ${job.data.renderJobId} not found; skipping`
      );

      return;
    }

    const modalJobId = `${renderJob.id}-${randomUUID().replace(/-/g, '')}`;
    renderJob.status = RenderStatus.PROCESSING;
    renderJob.modalJobId = modalJobId;
    await this.renderJobRepository.save(renderJob);
    await this.emit(renderJob);

    const inputUrl = await this.s3Service.createPresignedDownloadUrl(
      renderJob.publicFile.key,
      INPUT_URL_EXPIRES_SECONDS
    );
    const requestedMaxFrames =
      renderJob.durationSeconds * renderJob.fpsRate;
    const input: ModalBatchJobInput = {
      jobId: modalJobId,
      inputUrl,
      filename: 'input.mp4',
      fps: renderJob.fpsRate,
      maxPeople: this.maxPeople,
      maxFrames: this.resolveMaxFrames(requestedMaxFrames),
      device: this.device,
      inferenceType: this.inferenceType,
      startTime: renderJob.startTimeSeconds,
    };

    let bodyResult: Awaited<
      ReturnType<RenderBatchDispatcher['dispatch']>
    >;

    try {
      bodyResult = await this.dispatcher.dispatch(input);
    } catch (error) {
      await this.fail(renderJob, (error as Error).message);

      return;
    }

    if (bodyResult.status !== 'succeeded') {
      await this.fail(renderJob, bodyResult.error ?? 'Render failed');

      return;
    }

    renderJob.resultPrefix = bodyResult.result_prefix ?? null;
    renderJob.status = RenderStatus.RENDERING_ANIMATION;
    await this.renderJobRepository.save(renderJob);
    await this.emit(renderJob);

    await this.renderAnimation(renderJob, modalJobId);
  }

  private async renderAnimation(
    renderJob: RenderJob,
    modalJobId: string
  ): Promise<void> {
    const modelKey =
      renderJob.model?.publicFile?.key ?? this.defaultMaketS3Key;
    const modelFilename = modelKey.split('/').pop()!;
    const modelUrl = await this.s3Service.createPresignedDownloadUrl(
      modelKey,
      INPUT_URL_EXPIRES_SECONDS
    );
    const tracksKey = `jobs/${modalJobId}/results/tracks/sam3d_body_tracks.pkl`;
    const animationKey = `jobs/${modalJobId}/results/uploaded_model/uploaded_model_sam3d_anim.mp4`;

    try {
      const animationResult =
        await this.modalService.renderUploadedModel({
          jobId: modalJobId,
          modelUrl,
          modelFilename,
          tracksKey,
          animationFps: renderJob.fpsRate,
          frameStep: this.resolveAnimationFrameStep(
            renderJob.fpsRate
          ),
          animationPreviewMode: false,
        });

      if (animationResult.status !== 'succeeded') {
        await this.fail(
          renderJob,
          animationResult.error ?? 'Animation render failed'
        );

        return;
      }
    } catch (error) {
      await this.fail(renderJob, (error as Error).message);

      return;
    }

    renderJob.status = RenderStatus.ACTIVE;
    renderJob.animationKey = animationKey;
    renderJob.error = null;
    await this.renderJobRepository.save(renderJob);
    await this.emit(renderJob);
    this.logger.log(
      `Render job ${renderJob.id} finished with status ${renderJob.status}`
    );

    await this.updatePreviewImages(renderJob, modalJobId);
  }

  /**
   * The engine drops a preview frame (first frame of the animation) next to
   * the animation MP4. Best-effort: a failure here shouldn't fail the render
   * itself, since the render already succeeded. The same uploaded public
   * file is assigned to both this render (its own, permanent preview) and
   * the parent project (always overwritten, so the project keeps the
   * freshest render's preview, not just the first one).
   */
  private async updatePreviewImages(
    renderJob: RenderJob,
    modalJobId: string
  ): Promise<void> {
    const jobsPreviewKey = `jobs/${modalJobId}/results/uploaded_model/uploaded_model_sam3d_preview.webp`;

    try {
      const jobsBucket = this.configService.get<string>(
        'ACTOMARROW_JOBS_BUCKET'
      );
      const destinationKey = `${projectPreviewImage.keyPrefix}/${renderJob.projectId}/${modalJobId}.${projectPreviewImage.fileExtension}`;

      await this.s3Service.copyObject(
        jobsBucket,
        jobsPreviewKey,
        destinationKey,
        projectPreviewImage.contentType
      );

      const publicFile = await this.publicFileService.createFromKey(
        renderJob.userId,
        destinationKey,
        projectPreviewImage.type,
        projectPreviewImage.contentType
      );

      renderJob.previewImagePublicFileId = publicFile.id;
      await this.renderJobRepository.save(renderJob);

      await this.projectService.setFreshPreviewImage(
        renderJob.projectId,
        publicFile.id
      );
    } catch (error) {
      this.logger.error(
        `Failed to update preview image for render ${renderJob.id} / project ${renderJob.projectId}: ${(error as Error).message}`
      );
    }
  }

  private async fail(
    renderJob: RenderJob,
    message: string
  ): Promise<void> {
    renderJob.status = RenderStatus.FAILED;
    renderJob.error = message;
    await this.renderJobRepository.save(renderJob);
    await this.emit(renderJob);
    this.logger.error(
      `Render job ${renderJob.id} failed: ${message}`
    );
  }

  private resolveMaxFrames(requestedMaxFrames: number): number {
    if (this.maxFrames > 0) {
      return Math.min(requestedMaxFrames, this.maxFrames);
    }

    return requestedMaxFrames;
  }

  private resolveAnimationFrameStep(fps: number): number {
    return Math.max(1, Math.round(fps / TARGET_ANIMATION_SAMPLE_FPS));
  }

  private async emit(renderJob: RenderJob): Promise<void> {
    const animationUrl = await resolveAnimationUrl(
      this.s3Service,
      this.configService,
      renderJob.animationKey
    );

    this.gateway.emitRenderUpdate(renderJob.userId, {
      id: renderJob.id,
      status: renderJob.status,
      resultPrefix: renderJob.resultPrefix,
      animationUrl,
      error: renderJob.error,
    });
  }
}
