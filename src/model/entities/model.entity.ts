import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { IdWithTimestampEntity } from '@src/common/entities/id-with-timestamp.entity';
import { ModelType } from '@src/model/enums/model-type.enum';
import { ModelValidationStatus } from '@src/model/validation/validate-model-file.helper';
import { Project } from '@src/project/entities/project.entity';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { User } from '@src/user/entities/user.entity';

@Index('am_model_user_id_index', ['userId'])
@Index('am_model_project_id_index', ['projectId'])
@Entity('am_model')
export class Model extends IdWithTimestampEntity {
  @Column({ name: 'user_id', type: 'int4' })
  userId: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'project_id', type: 'int4' })
  projectId: number;

  @ManyToOne(() => Project, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ name: 'public_file_id', type: 'int4' })
  publicFileId: number;

  @ManyToOne(() => PublicFile, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'public_file_id' })
  publicFile: PublicFile;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'type', type: 'enum', enum: ModelType })
  type: ModelType;

  @Column({ name: 'pinned', type: 'boolean', default: false })
  pinned: boolean;

  @Column({
    name: 'validation_status',
    type: 'enum',
    enum: ModelValidationStatus,
    nullable: true,
  })
  validationStatus: ModelValidationStatus | null;

  @Column({ name: 'rig_report', type: 'jsonb', nullable: true })
  rigReport: Record<string, unknown> | null;
}
