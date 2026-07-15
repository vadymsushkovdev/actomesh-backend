import { NotFoundException } from '@nestjs/common';
import { Queue } from 'bullmq';

import { CloudFrontSignerService } from '@src/aws/cloudfront-signer.service';
import { S3Service } from '@src/aws/s3.service';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { Model } from '@src/model/entities/model.entity';
import { ModelService } from '@src/model/model.service';
import { ProjectService } from '@src/project/project.service';
import { ProjectWithRendersCount } from '@src/project/repositories/project.repository';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { PublicFileErrorCode } from '@src/public-file/enums/public-file-error-code.enum';
import { PublicFileService } from '@src/public-file/public-file.service';
import {
  PROCESS_RENDER_JOB,
  ProcessRenderJobData,
} from '@src/render/consts/render-queue.const';
import { CreateRenderBodyDto } from '@src/render/dtos/create-render-body.dto';
import { RenderJob } from '@src/render/entities/render-job.entity';
import { RenderDuration } from '@src/render/enums/render-duration.enum';
import { RenderFpsRate } from '@src/render/enums/render-fps-rate.enum';
import { RenderStatus } from '@src/render/enums/render-status.enum';
import { RenderService } from '@src/render/render.service';
import { RenderJobRepository } from '@src/render/repositories/render-job.repository';

type RenderJobRepositoryMock = jest.Mocked<
  Pick<
    RenderJobRepository,
    | 'create'
    | 'save'
    | 'remove'
    | 'findByIdAndUserId'
    | 'findManyByProjectId'
  >
>;

type PublicFileServiceMock = jest.Mocked<
  Pick<PublicFileService, 'findUserFileOrThrow'>
>;

type ProjectServiceMock = jest.Mocked<
  Pick<ProjectService, 'findUserProjectOrThrow'>
>;

type ModelServiceMock = jest.Mocked<
  Pick<ModelService, 'findUserProjectModelOrThrow'>
>;

type RenderQueueMock = jest.Mocked<Pick<Queue, 'add' | 'remove'>>;

type S3ServiceMock = jest.Mocked<
  Pick<S3Service, 'createPresignedDownloadUrl'>
>;

type CustomConfigServiceMock = jest.Mocked<
  Pick<CustomConfigService, 'get'>
>;

type CloudFrontSignerServiceMock = jest.Mocked<
  Pick<CloudFrontSignerService, 'createSignedUrl'>
>;

const userId = 7;
const now = new Date('2026-06-29T10:00:00.000Z');

const body: CreateRenderBodyDto = {
  projectId: 4,
  fileId: 3,
  duration: RenderDuration.FIFTEEN_SECONDS,
  fpsRate: RenderFpsRate.STANDARD,
};

const setup = () => {
  const renderJobRepository: RenderJobRepositoryMock = {
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    findByIdAndUserId: jest.fn(),
    findManyByProjectId: jest.fn(),
  };
  const publicFileService: PublicFileServiceMock = {
    findUserFileOrThrow: jest.fn(),
  };
  const projectService: ProjectServiceMock = {
    findUserProjectOrThrow: jest.fn(),
  };
  const modelService: ModelServiceMock = {
    findUserProjectModelOrThrow: jest.fn(),
  };
  const renderQueue: RenderQueueMock = {
    add: jest.fn(),
    remove: jest.fn(),
  };
  const s3Service: S3ServiceMock = {
    createPresignedDownloadUrl: jest.fn(),
  };
  const configService: CustomConfigServiceMock = {
    get: jest.fn().mockReturnValue('actomarrow-jobs'),
  };
  const cloudFrontSignerService: CloudFrontSignerServiceMock = {
    createSignedUrl: jest.fn(),
  };
  const renderService = new RenderService(
    renderJobRepository as unknown as RenderJobRepository,
    publicFileService as unknown as PublicFileService,
    projectService as unknown as ProjectService,
    modelService as unknown as ModelService,
    s3Service as unknown as S3Service,
    configService as unknown as CustomConfigService,
    cloudFrontSignerService as unknown as CloudFrontSignerService,
    renderQueue as unknown as Queue<ProcessRenderJobData>
  );

  return {
    renderService,
    renderJobRepository,
    publicFileService,
    projectService,
    modelService,
    renderQueue,
    s3Service,
    configService,
    cloudFrontSignerService,
  };
};

describe(RenderService.name, () => {
  beforeEach(() => jest.clearAllMocks());

  it('verifies ownership and creates a QUEUED render job', async () => {
    const {
      renderService,
      renderJobRepository,
      publicFileService,
      projectService,
      renderQueue,
    } = setup();
    const savedJob = Object.assign(new RenderJob(), {
      id: 1,
      userId,
      projectId: body.projectId,
      publicFileId: body.fileId,
      modelId: null,
      durationSeconds: body.duration,
      fpsRate: body.fpsRate,
      startTimeSeconds: 0,
      status: RenderStatus.QUEUED,
      createdAt: now,
      updatedAt: now,
    });

    projectService.findUserProjectOrThrow.mockResolvedValue(
      {} as ProjectWithRendersCount
    );
    publicFileService.findUserFileOrThrow.mockResolvedValue(
      {} as PublicFile
    );
    renderJobRepository.create.mockImplementation(
      (input) => input as RenderJob
    );
    renderJobRepository.save.mockResolvedValue(savedJob);

    await expect(
      renderService.createRender(userId, body)
    ).resolves.toEqual({
      id: 1,
      projectId: body.projectId,
      fileId: body.fileId,
      modelId: null,
      duration: RenderDuration.FIFTEEN_SECONDS,
      fpsRate: RenderFpsRate.STANDARD,
      startTime: 0,
      status: RenderStatus.QUEUED,
      resultPrefix: null,
      animationUrl: null,
      previewImage: null,
      error: null,
      createdAt: now,
    });
    expect(
      projectService.findUserProjectOrThrow
    ).toHaveBeenCalledWith(body.projectId, userId);
    expect(
      publicFileService.findUserFileOrThrow
    ).toHaveBeenCalledWith(body.fileId, userId);
    expect(renderJobRepository.create).toHaveBeenCalledWith({
      userId,
      projectId: body.projectId,
      publicFileId: body.fileId,
      modelId: null,
      durationSeconds: body.duration,
      fpsRate: body.fpsRate,
      startTimeSeconds: 0,
      status: RenderStatus.QUEUED,
    });
    expect(renderQueue.add).toHaveBeenCalledWith(
      PROCESS_RENDER_JOB,
      { renderJobId: savedJob.id },
      expect.objectContaining({ jobId: `render-${savedJob.id}` })
    );
  });

  it('persists the given clip start time', async () => {
    const {
      renderService,
      renderJobRepository,
      publicFileService,
      projectService,
    } = setup();
    const trimmedBody: CreateRenderBodyDto = {
      ...body,
      startTime: 4.5,
    };
    const savedJob = Object.assign(new RenderJob(), {
      id: 1,
      userId,
      projectId: body.projectId,
      publicFileId: body.fileId,
      durationSeconds: body.duration,
      fpsRate: body.fpsRate,
      startTimeSeconds: 4.5,
      status: RenderStatus.QUEUED,
      createdAt: now,
      updatedAt: now,
    });

    projectService.findUserProjectOrThrow.mockResolvedValue(
      {} as ProjectWithRendersCount
    );
    publicFileService.findUserFileOrThrow.mockResolvedValue(
      {} as PublicFile
    );
    renderJobRepository.create.mockImplementation(
      (input) => input as RenderJob
    );
    renderJobRepository.save.mockResolvedValue(savedJob);

    await expect(
      renderService.createRender(userId, trimmedBody)
    ).resolves.toEqual(expect.objectContaining({ startTime: 4.5 }));
    expect(renderJobRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ startTimeSeconds: 4.5 })
    );
  });

  it('does not create a job when the file is not owned by the user', async () => {
    const {
      renderService,
      renderJobRepository,
      publicFileService,
      projectService,
      renderQueue,
    } = setup();

    projectService.findUserProjectOrThrow.mockResolvedValue(
      {} as ProjectWithRendersCount
    );
    publicFileService.findUserFileOrThrow.mockRejectedValue(
      new NotFoundException(PublicFileErrorCode.NOT_FOUND)
    );

    await expect(
      renderService.createRender(userId, body)
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(renderJobRepository.save).not.toHaveBeenCalled();
    expect(renderQueue.add).not.toHaveBeenCalled();
  });

  it('validates and stores an uploaded modelId when given', async () => {
    const {
      renderService,
      renderJobRepository,
      publicFileService,
      projectService,
      modelService,
    } = setup();
    const modeledBody: CreateRenderBodyDto = {
      ...body,
      modelId: 9,
    };
    const savedJob = Object.assign(new RenderJob(), {
      id: 1,
      userId,
      projectId: body.projectId,
      publicFileId: body.fileId,
      modelId: 9,
      durationSeconds: body.duration,
      fpsRate: body.fpsRate,
      status: RenderStatus.QUEUED,
      createdAt: now,
      updatedAt: now,
    });

    projectService.findUserProjectOrThrow.mockResolvedValue(
      {} as ProjectWithRendersCount
    );
    publicFileService.findUserFileOrThrow.mockResolvedValue(
      {} as PublicFile
    );
    modelService.findUserProjectModelOrThrow.mockResolvedValue(
      {} as Model
    );
    renderJobRepository.create.mockImplementation(
      (input) => input as RenderJob
    );
    renderJobRepository.save.mockResolvedValue(savedJob);

    await expect(
      renderService.createRender(userId, modeledBody)
    ).resolves.toEqual(expect.objectContaining({ modelId: 9 }));
    expect(
      modelService.findUserProjectModelOrThrow
    ).toHaveBeenCalledWith(9, userId, body.projectId);
    expect(renderJobRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ modelId: 9 })
    );
  });

  it('does not create a job when the model does not belong to the user or project', async () => {
    const {
      renderService,
      renderJobRepository,
      publicFileService,
      projectService,
      modelService,
      renderQueue,
    } = setup();
    const modeledBody: CreateRenderBodyDto = {
      ...body,
      modelId: 9,
    };

    projectService.findUserProjectOrThrow.mockResolvedValue(
      {} as ProjectWithRendersCount
    );
    publicFileService.findUserFileOrThrow.mockResolvedValue(
      {} as PublicFile
    );
    modelService.findUserProjectModelOrThrow.mockRejectedValue(
      new NotFoundException()
    );

    await expect(
      renderService.createRender(userId, modeledBody)
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(renderJobRepository.save).not.toHaveBeenCalled();
    expect(renderQueue.add).not.toHaveBeenCalled();
  });

  it('lists the current project renders newest first', async () => {
    const { renderService, renderJobRepository, projectService } =
      setup();
    const renderJob = Object.assign(new RenderJob(), {
      id: 2,
      userId,
      projectId: 4,
      publicFileId: 9,
      modelId: null,
      durationSeconds: RenderDuration.TEN_SECONDS,
      fpsRate: RenderFpsRate.HIGH,
      startTimeSeconds: 0,
      status: RenderStatus.ACTIVE,
      resultPrefix: 'jobs/2-abc/results',
      error: null,
      createdAt: now,
    });

    projectService.findUserProjectOrThrow.mockResolvedValue(
      {} as ProjectWithRendersCount
    );
    renderJobRepository.findManyByProjectId.mockResolvedValue([
      [renderJob],
      1,
    ]);

    await expect(
      renderService.getRenders(userId, 4, 20, 0)
    ).resolves.toEqual({
      items: [
        {
          id: 2,
          projectId: 4,
          fileId: 9,
          modelId: null,
          duration: RenderDuration.TEN_SECONDS,
          fpsRate: RenderFpsRate.HIGH,
          startTime: 0,
          status: RenderStatus.ACTIVE,
          resultPrefix: 'jobs/2-abc/results',
          animationUrl: null,
          previewImage: null,
          error: null,
          createdAt: now,
        },
      ],
      total: 1,
    });
    expect(
      renderJobRepository.findManyByProjectId
    ).toHaveBeenCalledWith(4, userId, 20, 0);
  });

  it('resolves a signed preview image URL once the render has one', async () => {
    const {
      renderService,
      renderJobRepository,
      cloudFrontSignerService,
    } = setup();
    const renderJob = Object.assign(new RenderJob(), {
      id: 6,
      userId,
      projectId: 4,
      publicFileId: 9,
      durationSeconds: RenderDuration.TEN_SECONDS,
      fpsRate: RenderFpsRate.HIGH,
      status: RenderStatus.ACTIVE,
      resultPrefix: 'jobs/6-abc/results',
      error: null,
      createdAt: now,
      previewImagePublicFile: { key: 'previews/4/6-abc.webp' },
    });

    renderJobRepository.findByIdAndUserId.mockResolvedValue(
      renderJob
    );
    cloudFrontSignerService.createSignedUrl.mockReturnValue(
      'https://signed.example/previews/4/6-abc.webp'
    );

    await expect(
      renderService.getRenderById(userId, 6)
    ).resolves.toEqual(
      expect.objectContaining({
        previewImage: 'https://signed.example/previews/4/6-abc.webp',
      })
    );
    expect(
      cloudFrontSignerService.createSignedUrl
    ).toHaveBeenCalledWith('previews/4/6-abc.webp', 300);
  });

  it('throws NotFound when fetching a render the user does not own', async () => {
    const { renderService, renderJobRepository } = setup();

    renderJobRepository.findByIdAndUserId.mockResolvedValue(null);

    await expect(
      renderService.getRenderById(userId, 404)
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(
      renderJobRepository.findByIdAndUserId
    ).toHaveBeenCalledWith(404, userId);
  });

  it('removes the queued job and the render row on delete', async () => {
    const { renderService, renderJobRepository, renderQueue } =
      setup();
    const renderJob = Object.assign(new RenderJob(), {
      id: 5,
      userId,
      status: RenderStatus.QUEUED,
    });

    renderJobRepository.findByIdAndUserId.mockResolvedValue(
      renderJob
    );

    await expect(
      renderService.deleteRender(userId, 5)
    ).resolves.toEqual({ message: 'render.success.deleted' });
    expect(renderQueue.remove).toHaveBeenCalledWith('render-5');
    expect(renderJobRepository.remove).toHaveBeenCalledWith(
      renderJob
    );
  });

  it('does not delete a render the user does not own', async () => {
    const { renderService, renderJobRepository, renderQueue } =
      setup();

    renderJobRepository.findByIdAndUserId.mockResolvedValue(null);

    await expect(
      renderService.deleteRender(userId, 5)
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(renderQueue.remove).not.toHaveBeenCalled();
    expect(renderJobRepository.remove).not.toHaveBeenCalled();
  });
});
