import { Module } from '@nestjs/common';
import { getDataSourceToken, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AwsModule } from '@src/aws/aws.module';
import { PublicFile } from '@src/public-file/entities/public-file.entity';
import { PublicFileController } from '@src/public-file/public-file.controller';
import { PublicFileService } from '@src/public-file/public-file.service';
import { PublicFileRepository } from '@src/public-file/repositories/public-file.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PublicFile]), AwsModule],
  controllers: [PublicFileController],
  providers: [
    PublicFileService,
    {
      provide: PublicFileRepository,
      inject: [getDataSourceToken()],
      useFactory: (dataSource: DataSource): PublicFileRepository =>
        new PublicFileRepository(dataSource),
    },
  ],
  exports: [PublicFileService],
})
export class PublicFileModule {}
