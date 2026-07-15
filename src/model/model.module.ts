import { Module } from '@nestjs/common';
import { getDataSourceToken, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AwsModule } from '@src/aws/aws.module';
import { Model } from '@src/model/entities/model.entity';
import { ModelController } from '@src/model/model.controller';
import { ModelService } from '@src/model/model.service';
import { ModelRepository } from '@src/model/repositories/model.repository';
import { ProjectModule } from '@src/project/project.module';
import { PublicFileModule } from '@src/public-file/public-file.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Model]),
    AwsModule,
    PublicFileModule,
    ProjectModule,
  ],
  controllers: [ModelController],
  providers: [
    ModelService,
    {
      provide: ModelRepository,
      inject: [getDataSourceToken()],
      useFactory: (dataSource: DataSource): ModelRepository =>
        new ModelRepository(dataSource),
    },
  ],
  exports: [ModelService],
})
export class ModelModule {}
