import { Module } from '@nestjs/common';
import { getDataSourceToken, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { User } from '@src/user/entities/user.entity';
import { UserRepository } from '@src/user/repositories/user.repository';
import { UserService } from '@src/user/user.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [
    UserService,
    {
      provide: UserRepository,
      inject: [getDataSourceToken()],
      useFactory: (dataSource: DataSource): UserRepository =>
        new UserRepository(dataSource),
    },
  ],
  exports: [UserService],
})
export class UserModule {}
