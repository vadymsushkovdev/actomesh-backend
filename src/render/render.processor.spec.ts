import { Job } from 'bullmq';

import { S3Service } from '@src/aws/s3.service';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { ModalService } from '@src/modal/modal.service';
import { ProjectService } from '@src/project/project.service';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { PublicFileService } from '@src/public-file/public-file.service';
import { ProcessRenderJobData } from '@src/render/consts/render-queue.const';
import { RenderJob } from '@src/render/entities/render-job.entity';
import { RenderFpsRate } from '@src/render/enums/render-fps-rate.enum';
import { RenderStatus } from '@src/render/enums/render-status.enum';
import { RenderGateway } from '@src/render/render.gateway';
import { RenderProcessor } from '@src/render/render.processor';
import { RenderBatchDispatcher } from '@src/render/render-batch.dispatcher';
import { RenderJobRepository } from '@src/render/repositories/render-job.repository';

const setup = () => {
  const renderJobRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (job: RenderJob) => job),
  };
  const s3Service = {
    createPresignedDownloadUrl: jest.fn(async (key: string) => {
      return `https://signed.example/${key}`;
    }),
    copyObject: jest.fn(),
  };
  const publicFileService = {
    createFromKey: jest.fn(async () =>
      Object.assign(new PublicFile(), {
        id: 99,
      })
    ),
  };
  const projectService = {
    setFreshPreviewImage: jest.fn(),
  };
  const dispatcher = {
    dispatch: jest.fn(),
  };
  const modalService = {
    renderUploadedModel: jest.fn(),
  };
  const gateway = {
    emitRenderUpdate: jest.fn(),
  };
  const configService = {
    get: jest.fn((key: string) => {
      if (key === 'DEFAULT_MAKET_S3_KEY') {
        return 'models/default/human_body_simplified_rig.glb';
      }

      if (key === 'ACTOMARROW_JOBS_BUCKET') {
        return 'actomarrow-jobs';
      }

      return '';
    }),
    getOptional: jest.fn(() => undefined),
  };

  const processor = new RenderProcessor(
    renderJobRepository as unknown as RenderJobRepository,
    s3Service as unknown as S3Service,
    dispatcher as unknown as RenderBatchDispatcher,
    modalService as unknown as ModalService,
    gateway as unknown as RenderGateway,
    configService as unknown as CustomConfigService,
    publicFileService as unknown as PublicFileService,
    projectService as unknown as ProjectService
  );

  return {
    processor,
    renderJobRepository,
    s3Service,
    dispatcher,
    modalService,
    publicFileService,
    projectService,
  };
};

describe(RenderProcessor.name, () => {
  beforeEach(() => jest.clearAllMocks());

  it('turns requested duration and fps into Modal extraction and animation timing', async () => {
    const {
      processor,
      renderJobRepository,
      s3Service,
      dispatcher,
      modalService,
      publicFileService,
      projectService,
    } = setup();
    const renderJob = Object.assign(new RenderJob(), {
      id: 29,
      userId: 7,
      projectId: 4,
      publicFile: Object.assign(new PublicFile(), {
        key: 'uploads/mixkit-dancing.mp4',
      }),
      durationSeconds: 5,
      fpsRate: RenderFpsRate.HIGH,
      status: RenderStatus.QUEUED,
      resultPrefix: null,
      animationKey: null,
      error: null,
    });

    renderJobRepository.findOne.mockResolvedValue(renderJob);
    dispatcher.dispatch.mockResolvedValue({
      job_id: '29-modal',
      status: 'succeeded',
      result_prefix: 'jobs/29-modal/results',
    });
    modalService.renderUploadedModel.mockResolvedValue({
      job_id: '29-modal',
      status: 'succeeded',
    });

    await processor.process({
      data: { renderJobId: 29 },
    } as Job<ProcessRenderJobData>);

    const batchInput = dispatcher.dispatch.mock.calls[0]?.[0];

    if (!batchInput) {
      throw new Error('dispatch was not called');
    }

    expect(batchInput).toEqual(
      expect.objectContaining({
        filename: 'input.mp4',
        fps: 60,
        maxPeople: 3,
        maxFrames: 300,
        device: 'cuda',
        inferenceType: 'body',
      })
    );
    expect(batchInput.jobId).toMatch(/^29-[a-f0-9]+$/);
    expect(batchInput.inputUrl).toBe(
      'https://signed.example/uploads/mixkit-dancing.mp4'
    );
    expect(modalService.renderUploadedModel).toHaveBeenCalledWith({
      jobId: batchInput.jobId,
      modelUrl:
        'https://signed.example/models/default/human_body_simplified_rig.glb',
      modelFilename: 'human_body_simplified_rig.glb',
      tracksKey: `jobs/${batchInput.jobId}/results/tracks/sam3d_body_tracks.pkl`,
      animationFps: 60,
      frameStep: 5,
      animationPreviewMode: false,
    });
    expect(renderJob.animationKey).toBe(
      `jobs/${batchInput.jobId}/results/uploaded_model/uploaded_model_sam3d_anim.mp4`
    );
    expect(renderJob.status).toBe(RenderStatus.ACTIVE);
    expect(s3Service.createPresignedDownloadUrl).toHaveBeenCalledWith(
      renderJob.animationKey,
      900,
      'actomarrow-jobs'
    );
    expect(s3Service.copyObject).toHaveBeenCalledWith(
      'actomarrow-jobs',
      `jobs/${batchInput.jobId}/results/uploaded_model/uploaded_model_sam3d_preview.webp`,
      `previews/${renderJob.projectId}/${batchInput.jobId}.webp`,
      'image/webp'
    );
    expect(publicFileService.createFromKey).toHaveBeenCalledWith(
      renderJob.userId,
      `previews/${renderJob.projectId}/${batchInput.jobId}.webp`,
      'image',
      'image/webp'
    );
    expect(projectService.setFreshPreviewImage).toHaveBeenCalledWith(
      renderJob.projectId,
      99
    );
    expect(renderJob.previewImagePublicFileId).toBe(99);
  });

  it('renders onto the uploaded model when the render job has one', async () => {
    const {
      processor,
      renderJobRepository,
      dispatcher,
      modalService,
    } = setup();
    const renderJob = Object.assign(new RenderJob(), {
      id: 30,
      userId: 7,
      projectId: 4,
      modelId: 12,
      publicFile: Object.assign(new PublicFile(), {
        key: 'uploads/mixkit-dancing.mp4',
      }),
      model: {
        publicFile: Object.assign(new PublicFile(), {
          key: 'models/uploads/12/avatar.glb',
        }),
      },
      durationSeconds: 5,
      fpsRate: RenderFpsRate.HIGH,
      status: RenderStatus.QUEUED,
      resultPrefix: null,
      animationKey: null,
      error: null,
    });

    renderJobRepository.findOne.mockResolvedValue(renderJob);
    dispatcher.dispatch.mockResolvedValue({
      job_id: '30-modal',
      status: 'succeeded',
      result_prefix: 'jobs/30-modal/results',
    });
    modalService.renderUploadedModel.mockResolvedValue({
      job_id: '30-modal',
      status: 'succeeded',
    });

    await processor.process({
      data: { renderJobId: 30 },
    } as Job<ProcessRenderJobData>);

    const batchInput = dispatcher.dispatch.mock.calls[0]?.[0];

    if (!batchInput) {
      throw new Error('dispatch was not called');
    }

    expect(modalService.renderUploadedModel).toHaveBeenCalledWith(
      expect.objectContaining({
        modelUrl:
          'https://signed.example/models/uploads/12/avatar.glb',
        modelFilename: 'avatar.glb',
      })
    );
  });
});
