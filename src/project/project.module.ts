import { Module } from '@nestjs/common';
import { getDataSourceToken, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AwsModule } from '@src/aws/aws.module';
import { Project } from '@src/project/entities/project.entity';
import { ProjectController } from '@src/project/project.controller';
import { ProjectService } from '@src/project/project.service';
import { ProjectRepository } from '@src/project/repositories/project.repository';
import { PublicFileModule } from '@src/public-file/public-file.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project]),
    AwsModule,
    PublicFileModule,
  ],
  controllers: [ProjectController],
  providers: [
    ProjectService,
    {
      provide: ProjectRepository,
      inject: [getDataSourceToken()],
      useFactory: (dataSource: DataSource): ProjectRepository =>
        new ProjectRepository(dataSource),
    },
  ],
  exports: [ProjectService],
})
export class ProjectModule {}
