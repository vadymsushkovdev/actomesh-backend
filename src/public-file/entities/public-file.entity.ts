import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { IdWithTimestampEntity } from '@src/common/entities/id-with-timestamp.entity';
import { User } from '@src/user/entities/user.entity';

@Index('am_public_file_user_id_index', ['userId'])
@Entity('am_public_file')
export class PublicFile extends IdWithTimestampEntity {
  @Column({ name: 'user_id', type: 'int4' })
  userId: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    name: 'key',
    type: 'varchar',
    length: 1024,
    unique: true,
  })
  key: string;

  @Column({ name: 'type', type: 'varchar', length: 50 })
  type: string;

  @Column({ name: 'content_type', type: 'varchar', length: 100 })
  contentType: string;

  @Column({ name: 'size_bytes', type: 'int8', nullable: true })
  sizeBytes: number | null;

  @Column({
    name: 'original_file_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  originalFileName: string | null;
}
