import { PrimaryGeneratedColumn } from 'typeorm';

import { TimestampEntity } from '@src/common/entities/timestamp.entity';

export class IdWithTimestampEntity extends TimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;
}
