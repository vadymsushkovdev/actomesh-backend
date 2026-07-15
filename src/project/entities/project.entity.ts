import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { IdWithTimestampEntity } from '@src/common/entities/id-with-timestamp.entity';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { RenderJob } from '@src/render/entities/render-job.entity';
import { User } from '@src/user/entities/user.entity';

@Index('am_project_user_id_index', ['userId'])
@Entity('am_project')
export class Project extends IdWithTimestampEntity {
  @Column({ name: 'user_id', type: 'int4' })
  userId: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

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

  @OneToMany(() => RenderJob, (renderJob) => renderJob.project)
  renders: RenderJob[];
}
