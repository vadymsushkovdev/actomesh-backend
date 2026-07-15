import { Module } from '@nestjs/common';

import { CustomConfigModule } from '@src/custom-config/custom-config.module';
import { ModalService } from '@src/modal/modal.service';

@Module({
  imports: [CustomConfigModule],
  providers: [ModalService],
  exports: [ModalService],
})
export class ModalModule {}
