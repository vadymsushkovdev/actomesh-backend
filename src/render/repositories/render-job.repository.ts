import { DataSource, Repository } from 'typeorm';

import { RenderJob } from '@src/render/entities/render-job.entity';

export class RenderJobRepository extends Repository<RenderJob> {
  constructor(dataSource: DataSource) {
    super(RenderJob, dataSource.createEntityManager());
  }

  public findByIdAndUserId(
    id: number,
    userId: number
  ): Promise<RenderJob | null> {
    return this.findOne({
      where: { id, userId },
      relations: { previewImagePublicFile: true },
    });
  }

  public findManyByProjectId(
    projectId: number,
    userId: number,
    limit: number,
    offset: number
  ): Promise<[RenderJob[], number]> {
    return this.findAndCount({
      where: { projectId, userId },
      relations: { previewImagePublicFile: true },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }
}
