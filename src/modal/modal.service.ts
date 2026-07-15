import { Injectable, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import { join } from 'path';

import { parsePositiveInt } from '@src/common/helpers/parse-positive-int.helper';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import {
  ModalBatchJobInput,
  ModalBatchResult,
} from '@src/modal/types/modal-batch.type';
import {
  ModalRenderInput,
  ModalRenderResult,
} from '@src/modal/types/modal-render.type';

@Injectable()
export class ModalService {
  private readonly logger = new Logger(ModalService.name);

  private readonly python: string;
  private readonly scriptPath: string;
  private readonly timeoutMs: number;
  private readonly appName: string;
  private readonly environment: string;
  private readonly bucket: string;
  private readonly region: string;

  constructor(private readonly configService: CustomConfigService) {
    this.python =
      this.configService.getOptional<string>('MODAL_SUBMIT_PYTHON') ??
      'python3';
    this.scriptPath =
      this.configService.getOptional<string>('MODAL_SUBMIT_SCRIPT') ??
      join(process.cwd(), 'scripts', 'modal_submit.py');
    this.timeoutMs = parsePositiveInt(
      this.configService.getOptional<string>(
        'MODAL_SUBMIT_TIMEOUT_MS'
      ),
      3_600_000
    );
    this.appName = this.configService.get<string>('MODAL_APP_NAME');
    this.environment = this.configService.get<string>(
      'MODAL_ENVIRONMENT'
    );
    this.bucket = this.configService.get<string>(
      'ACTOMARROW_JOBS_BUCKET'
    );
    this.region = this.configService.get<string>('AWS_REGION');
  }

  /**
   * Submits a batch of renders to the engine's `process_video_batch_job` and
   * resolves with the batch result once the (blocking) Modal call returns.
   */
  public async processVideoBatch(
    batchId: string,
    jobs: ModalBatchJobInput[]
  ): Promise<ModalBatchResult> {
    const request = {
      app_name: this.appName,
      environment: this.environment,
      bucket: this.bucket,
      region: this.region,
      batch_id: batchId,
      jobs: jobs.map((job) => ({
        job_id: job.jobId,
        input_url: job.inputUrl,
        filename: job.filename,
        fps: job.fps,
        max_people: job.maxPeople,
        max_frames: job.maxFrames,
        device: job.device,
        inference_type: job.inferenceType,
        start_time: job.startTime,
      })),
    };

    const raw = await this.runSidecar(JSON.stringify(request));
    const result = JSON.parse(raw) as ModalBatchResult & {
      error?: string;
    };

    if (result.error) {
      throw new Error(`Modal submission failed: ${result.error}`);
    }

    return result;
  }

  /**
   * Retargets the SAM3D tracks from a completed `processVideoBatch` job onto
   * a rigged glb model and renders the looped animation MP4 via the engine's
   * `render_uploaded_model_job`.
   */
  public async renderUploadedModel(
    input: ModalRenderInput
  ): Promise<ModalRenderResult> {
    const request = {
      action: 'render_uploaded_model',
      app_name: this.appName,
      environment: this.environment,
      bucket: this.bucket,
      region: this.region,
      job_id: input.jobId,
      model_url: input.modelUrl,
      model_filename: input.modelFilename,
      tracks_key: input.tracksKey,
      animation_fps: input.animationFps,
      frame_step: input.frameStep,
      animation_preview_mode: input.animationPreviewMode,
    };

    const raw = await this.runSidecar(JSON.stringify(request));
    const result = JSON.parse(raw) as ModalRenderResult & {
      error?: string;
    };

    if (result.error) {
      throw new Error(
        `Modal animation render failed: ${result.error}`
      );
    }

    return result;
  }

  private runSidecar(payload: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const child = spawn(this.python, [this.scriptPath], {
        env: process.env,
      });

      let stdout = '';
      let stderr = '';

      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(
          new Error(
            `Modal sidecar timed out after ${this.timeoutMs}ms`
          )
        );
      }, this.timeoutMs);

      child.stdout.on('data', (chunk) => (stdout += chunk));
      child.stderr.on('data', (chunk) => (stderr += chunk));

      child.on('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (stderr.trim()) {
          this.logger.debug(`modal_submit.py stderr: ${stderr}`);
        }
        if (!stdout.trim()) {
          reject(
            new Error(
              `Modal sidecar exited with code ${code} and no output`
            )
          );

          return;
        }
        resolve(stdout);
      });

      child.stdin.write(payload);
      child.stdin.end();
    });
  }
}
