import { Injectable, Logger } from '@nestjs/common';

import { parsePositiveInt } from '@src/common/helpers/parse-positive-int.helper';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { ModalService } from '@src/modal/modal.service';
import {
  ModalBatchJobInput,
  ModalJobResult,
} from '@src/modal/types/modal-batch.type';

type PendingRender = {
  input: ModalBatchJobInput;
  resolve: (result: ModalJobResult) => void;
  reject: (error: Error) => void;
};

/**
 * Groups individual render jobs into a single `process_video_batch_job` call.
 * Renders that arrive close together (the worker runs them concurrently) are
 * buffered and flushed once the buffer reaches `batchSize` or `flushDelayMs`
 * elapses — whichever comes first — so the engine pays container/model startup
 * once per batch instead of once per render.
 */
@Injectable()
export class RenderBatchDispatcher {
  private readonly logger = new Logger(RenderBatchDispatcher.name);
  private readonly batchSize: number;
  private readonly flushDelayMs: number;

  private pending: PendingRender[] = [];
  private flushTimer?: NodeJS.Timeout;

  constructor(
    private readonly modalService: ModalService,
    private readonly configService: CustomConfigService
  ) {
    this.batchSize = Math.min(
      parsePositiveInt(
        this.configService.getOptional<string>('MODAL_BATCH_SIZE'),
        8
      ),
      10
    );
    this.flushDelayMs = parsePositiveInt(
      this.configService.getOptional<string>('MODAL_BATCH_FLUSH_MS'),
      2_000
    );
  }

  public dispatch(
    input: ModalBatchJobInput
  ): Promise<ModalJobResult> {
    return new Promise<ModalJobResult>((resolve, reject) => {
      this.pending.push({ input, resolve, reject });

      if (this.pending.length >= this.batchSize) {
        void this.flush();

        return;
      }

      this.scheduleFlush();
    });
  }

  private scheduleFlush(): void {
    if (this.flushTimer) {
      return;
    }

    this.flushTimer = setTimeout(
      () => void this.flush(),
      this.flushDelayMs
    );
  }

  private async flush(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }

    if (this.pending.length === 0) {
      return;
    }

    const batch = this.pending;
    this.pending = [];
    const batchId = `render-${Date.now()}-${batch.length}`;

    try {
      const result = await this.modalService.processVideoBatch(
        batchId,
        batch.map((item) => item.input)
      );
      const byJobId = new Map(
        result.results.map((entry) => [entry.job_id, entry])
      );

      for (const item of batch) {
        const entry = byJobId.get(item.input.jobId);

        if (entry) {
          item.resolve(entry);
        } else {
          item.reject(
            new Error(
              `Modal batch ${batchId} returned no result for job ${item.input.jobId}`
            )
          );
        }
      }
    } catch (error) {
      this.logger.error(
        `Modal batch ${batchId} failed: ${(error as Error).message}`
      );
      for (const item of batch) {
        item.reject(error as Error);
      }
    }
  }
}
