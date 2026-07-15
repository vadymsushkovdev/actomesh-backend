import { Column, Entity } from 'typeorm';

import { IdWithTimestampEntity } from '@src/common/entities/id-with-timestamp.entity';
import { UserStatus } from '@src/user/enums/user-status.enum';

@Entity('users')
export class User extends IdWithTimestampEntity {
  @Column({
    name: 'email',
    type: 'varchar',
    length: 100,
    unique: true,
  })
  email: string;

  @Column({
    name: 'cognito_id',
    type: 'varchar',
    length: 64,
    unique: true,
  })
  cognitoId: string;

  @Column({
    name: 'first_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  firstName: string | null;

  @Column({
    name: 'last_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  lastName: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: [UserStatus.PENDING, UserStatus.ACTIVE],
    nullable: false,
    default: UserStatus.PENDING,
  })
  status: UserStatus;
}
