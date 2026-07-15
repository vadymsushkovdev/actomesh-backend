import { DataSource, Repository } from 'typeorm';

import { PublicFile } from '@src/public-file/entities/public-file.entity';

export class PublicFileRepository extends Repository<PublicFile> {
  constructor(dataSource: DataSource) {
    super(PublicFile, dataSource.createEntityManager());
  }

  public findByIdAndUserId(
    id: number,
    userId: number
  ): Promise<PublicFile | null> {
    return this.findOne({ where: { id, userId } });
  }
}
