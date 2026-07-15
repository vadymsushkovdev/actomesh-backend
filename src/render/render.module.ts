import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { getDataSourceToken, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AuthModule } from '@src/auth/auth.module';
import { AwsModule } from '@src/aws/aws.module';
import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { ModalModule } from '@src/modal/modal.module';
import { ModelModule } from '@src/model/model.module';
import { ProjectModule } from '@src/project/project.module';
import { PublicFileModule } from '@src/public-file/public-file.module';
import { RENDER_QUEUE } from '@src/render/consts/render-queue.const';
import { RenderJob } from '@src/render/entities/render-job.entity';
import { RenderController } from '@src/render/render.controller';
import { RenderGateway } from '@src/render/render.gateway';
import { RenderProcessor } from '@src/render/render.processor';
import { RenderService } from '@src/render/render.service';
import { RenderBatchDispatcher } from '@src/render/render-batch.dispatcher';
import { RenderJobRepository } from '@src/render/repositories/render-job.repository';
import { UserModule } from '@src/user/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([RenderJob]),
    BullModule.registerQueue({ name: RENDER_QUEUE }),
    PublicFileModule,
    ProjectModule,
    AwsModule,
    ModalModule,
    ModelModule,
    CustomConfigModule,
    AuthModule,
    UserModule,
  ],
  controllers: [RenderController],
  providers: [
    RenderService,
    RenderProcessor,
    RenderBatchDispatcher,
    RenderGateway,
    {
      provide: RenderJobRepository,
      inject: [getDataSourceToken()],
      useFactory: (dataSource: DataSource): RenderJobRepository =>
        new RenderJobRepository(dataSource),
    },
  ],
  exports: [RenderService],
})
export class RenderModule {}
