import { DataSource, Repository } from 'typeorm';

import { Model } from '@src/model/entities/model.entity';

export class ModelRepository extends Repository<Model> {
  constructor(dataSource: DataSource) {
    super(Model, dataSource.createEntityManager());
  }

  public findByIdAndUserId(
    id: number,
    userId: number
  ): Promise<Model | null> {
    return this.findOne({
      where: { id, userId },
      relations: { publicFile: true },
    });
  }

  public findByIdUserIdAndProjectId(
    id: number,
    userId: number,
    projectId: number
  ): Promise<Model | null> {
    return this.findOne({
      where: { id, userId, projectId },
      relations: { publicFile: true },
    });
  }

  public findManyByProjectId(
    projectId: number,
    userId: number,
    limit: number,
    offset: number
  ): Promise<[Model[], number]> {
    return this.findAndCount({
      where: { projectId, userId },
      order: { updatedAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }
}
