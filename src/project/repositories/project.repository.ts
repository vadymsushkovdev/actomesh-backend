import { DataSource, Repository } from 'typeorm';

import { SortOrder } from '@src/common/enums/sort-order.enum';
import { Project } from '@src/project/entities/project.entity';
import { ProjectOrderBy } from '@src/project/enums/project-order-by.enum';

export type ProjectWithRendersCount = Project & {
  rendersCount: number;
};

// TypeORM's LIMIT/OFFSET-with-joins pagination path re-derives ORDER BY
// against the query's alias/select metadata (see
// createOrderByCombinedWithSelectExpression), so these must be an entity
// property path ("alias.propertyName", not the raw db column name) or a
// select alias — not an arbitrary SQL expression.
const ORDER_BY_COLUMN: Record<ProjectOrderBy, string> = {
  [ProjectOrderBy.UPDATED_AT]: 'project.updatedAt',
  [ProjectOrderBy.RENDERS_COUNT]: 'renderscount',
};

export class ProjectRepository extends Repository<Project> {
  constructor(dataSource: DataSource) {
    super(Project, dataSource.createEntityManager());
  }

  public async findByIdAndUserId(
    id: number,
    userId: number
  ): Promise<ProjectWithRendersCount | null> {
    const { entities, raw } = await this.withRendersCount()
      .where('project.id = :id', { id })
      .andWhere('project.user_id = :userId', { userId })
      .getRawAndEntities();

    if (!entities[0]) {
      return null;
    }

    return this.attachRendersCount(entities[0], raw[0]);
  }

  public async findManyByUserId(
    userId: number,
    limit: number,
    offset: number,
    orderBy: ProjectOrderBy,
    order: SortOrder
  ): Promise<[ProjectWithRendersCount[], number]> {
    const [total, { entities, raw }] = await Promise.all([
      this.count({ where: { userId } }),
      this.withRendersCount()
        .where('project.user_id = :userId', { userId })
        .orderBy(ORDER_BY_COLUMN[orderBy], order)
        .take(limit)
        .skip(offset)
        .getRawAndEntities(),
    ]);

    const projects = entities.map((project, index) =>
      this.attachRendersCount(project, raw[index])
    );

    return [projects, total];
  }

  public async setPreviewImage(
    id: number,
    previewImagePublicFileId: number
  ): Promise<void> {
    await this.update({ id }, { previewImagePublicFileId });
  }

  private withRendersCount() {
    return this.createQueryBuilder('project')
      .leftJoinAndSelect(
        'project.previewImagePublicFile',
        'previewImagePublicFile'
      )
      .leftJoin('project.renders', 'renders')
      .addSelect('COUNT(renders.id)', 'renderscount')
      .groupBy('project.id')
      .addGroupBy('previewImagePublicFile.id');
  }

  private attachRendersCount(
    project: Project,
    raw: Record<string, unknown> | undefined
  ): ProjectWithRendersCount {
    return Object.assign(project, {
      rendersCount: Number(raw?.renderscount ?? 0),
    });
  }
}
