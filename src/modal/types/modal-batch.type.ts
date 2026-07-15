/**
 * One render to submit to the engine's `process_video_batch_job`. `inputUrl`
 * is a presigned GET URL the Python sidecar downloads before re-uploading the
 * video into the `actomarrow-jobs` bucket under `jobs/<jobId>/input/<filename>`.
 */
export type ModalBatchJobInput = {
  jobId: string;
  inputUrl: string;
  filename: string;
  fps: number;
  maxPeople: number;
  maxFrames: number;
  device: string;
  inferenceType: string;
  /**
   * In-point, in seconds, of the trimmed clip within the source video.
   * Consumed by the engine's ffmpeg extraction as an input-side `-ss` seek.
   */
  startTime: number;
};

/** Per-job entry of the engine's batch response (`results[]`). */
export type ModalJobResult = {
  job_id: string;
  status: 'succeeded' | 'failed';
  result_prefix?: string;
  status_uri?: string;
  error?: string;
};

/** Full payload returned by `process_video_batch_job`. */
export type ModalBatchResult = {
  batch_id: string;
  status: 'completed' | 'completed_with_failures' | 'failed';
  bucket: string;
  succeeded: number;
  failed: number;
  results: ModalJobResult[];
  duration_seconds?: number;
  status_uri?: string;
  error?: string;
};
