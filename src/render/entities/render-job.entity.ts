import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { IdWithTimestampEntity } from '@src/common/entities/id-with-timestamp.entity';
import { Model } from '@src/model/entities/model.entity';
import { Project } from '@src/project/entities/project.entity';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { RenderDuration } from '@src/render/enums/render-duration.enum';
import { RenderFpsRate } from '@src/render/enums/render-fps-rate.enum';
import { RenderStatus } from '@src/render/enums/render-status.enum';
import { User } from '@src/user/entities/user.entity';

@Index('am_render_job_user_id_index', ['userId'])
@Index('am_render_job_project_id_index', ['projectId'])
@Entity('am_render_job')
export class RenderJob extends IdWithTimestampEntity {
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

  @Column({ name: 'model_id', type: 'int4', nullable: true })
  modelId: number | null;

  @ManyToOne(() => Model, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'model_id' })
  model: Model | null;

  @Column({ name: 'duration_seconds', type: 'int4' })
  durationSeconds: RenderDuration;

  @Column({ name: 'fps_rate', type: 'int4' })
  fpsRate: RenderFpsRate;

  @Column({ name: 'start_time_seconds', type: 'real', default: 0 })
  startTimeSeconds: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: RenderStatus,
    default: RenderStatus.QUEUED,
  })
  status: RenderStatus;

  @Column({
    name: 'modal_job_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  modalJobId: string | null;

  @Column({
    name: 'result_prefix',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  resultPrefix: string | null;

  @Column({
    name: 'animation_key',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  animationKey: string | null;

  @Column({
    name: 'preview_image_public_file_id',
    type: 'int4',
    nullable: true,
  })
  previewImagePublicFileId: number | null;

  @ManyToOne(() => PublicFile, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'preview_image_public_file_id' })
  previewImagePublicFile: PublicFile | null;

  @Column({ name: 'error', type: 'text', nullable: true })
  error: string | null;
}
