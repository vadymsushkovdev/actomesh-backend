/**
 * Input to the engine's `render_uploaded_model_job`. `modelUrl` is a presigned
 * GET URL the Python sidecar downloads before re-uploading the rigged glb into
 * the `actomarrow-jobs` bucket under `jobs/<jobId>/input/<modelFilename>`.
 */
export type ModalRenderInput = {
  jobId: string;
  modelUrl: string;
  modelFilename: string;
  tracksKey: string;
  animationFps: number;
  frameStep: number;
  animationPreviewMode: boolean;
};

/** Result of `render_uploaded_model_job` (only the fields the backend uses). */
export type ModalRenderResult = {
  job_id: string;
  status: 'succeeded' | 'failed';
  error?: string;
};
