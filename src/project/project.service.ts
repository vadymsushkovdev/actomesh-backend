import { Injectable, NotFoundException } from '@nestjs/common';

import { CloudFrontSignerService } from '@src/aws/cloudfront-signer.service';
import { MessageDto } from '@src/common/dtos/message.dto';
import { SortOrder } from '@src/common/enums/sort-order.enum';
import { resolvePreviewImageUrl } from '@src/common/helpers/resolve-preview-image-url.helper';
import { CreateProjectBodyDto } from '@src/project/dtos/create-project-body.dto';
import { ProjectResponseDto } from '@src/project/dtos/project-response.dto';
import { ProjectsPageResponseDto } from '@src/project/dtos/projects-page-response.dto';
import { Project } from '@src/project/entities/project.entity';
import { ProjectErrorCode } from '@src/project/enums/project-error-code.enum';
import { ProjectOrderBy } from '@src/project/enums/project-order-by.enum';
import { ProjectSuccessCode } from '@src/project/enums/project-success-code.enum';
import {
  ProjectRepository,
  ProjectWithRendersCount,
} from '@src/project/repositories/project.repository';
import { PublicFileService } from '@src/public-file/public-file.service';

@Injectable()
export class ProjectService {
  constructor(
    private readonly projectRepository: ProjectRepository,
    private readonly publicFileService: PublicFileService,
    private readonly cloudFrontSignerService: CloudFrontSignerService
  ) {}

  public async createProject(
    userId: number,
    { name, previewImageFileId }: CreateProjectBodyDto
  ): Promise<ProjectResponseDto> {
    const previewImagePublicFile = previewImageFileId
      ? await this.publicFileService.findUserFileOrThrow(
          previewImageFileId,
          userId
        )
      : null;

    const project = await this.projectRepository.save(
      this.projectRepository.create({
        userId,
        name,
        previewImagePublicFileId: previewImagePublicFile?.id ?? null,
        previewImagePublicFile,
      })
    );

    return this.toResponse(project);
  }

  public async getProjects(
    userId: number,
    limit: number,
    offset: number,
    orderBy: ProjectOrderBy,
    order: SortOrder
  ): Promise<ProjectsPageResponseDto> {
    const [projects, total] =
      await this.projectRepository.findManyByUserId(
        userId,
        limit,
        offset,
        orderBy,
        order
      );

    const items = projects.map((project) => this.toResponse(project));

    return { items, total };
  }

  public async getProjectById(
    userId: number,
    id: number
  ): Promise<ProjectResponseDto> {
    const project = await this.findUserProjectOrThrow(id, userId);

    return this.toResponse(project);
  }

  public async deleteProject(
    userId: number,
    id: number
  ): Promise<MessageDto> {
    const project = await this.findUserProjectOrThrow(id, userId);

    await this.projectRepository.remove(project);

    return { message: ProjectSuccessCode.DELETED };
  }

  public async findUserProjectOrThrow(
    id: number,
    userId: number
  ): Promise<ProjectWithRendersCount> {
    const project = await this.projectRepository.findByIdAndUserId(
      id,
      userId
    );

    if (!project) {
      throw new NotFoundException(ProjectErrorCode.NOT_FOUND);
    }

    return project;
  }

  /**
   * Always overwrites so the project keeps the freshest render's preview,
   * not just the first one.
   */
  public async setFreshPreviewImage(
    projectId: number,
    previewImagePublicFileId: number
  ): Promise<void> {
    await this.projectRepository.setPreviewImage(
      projectId,
      previewImagePublicFileId
    );
  }

  private toResponse(
    project: Project & { rendersCount?: number }
  ): ProjectResponseDto {
    const previewImage = resolvePreviewImageUrl(
      this.cloudFrontSignerService,
      project.previewImagePublicFile?.key ?? null
    );

    return {
      id: project.id,
      name: project.name,
      previewImage,
      createdAt: project.createdAt,
      rendersCount: project.rendersCount ?? 0,
    };
  }
}
