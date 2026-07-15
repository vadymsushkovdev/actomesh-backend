import { DataSource, FindOptionsSelect, Repository } from 'typeorm';

import { User } from '@src/user/entities/user.entity';
import { UserStatus } from '@src/user/enums/user-status.enum';

export class UserRepository extends Repository<User> {
  constructor(dataSource: DataSource) {
    super(User, dataSource.createEntityManager());
  }

  public findUserByEmail(
    email: string,
    select?: FindOptionsSelect<User>
  ): Promise<User | null> {
    return this.findOne({
      where: { email },
      ...(select ? { select } : {}),
    });
  }

  public findAuthUserByCognitoId(
    cognitoId: string
  ): Promise<User | null> {
    return this.findOne({
      where: { cognitoId, status: UserStatus.ACTIVE },
    });
  }
}
