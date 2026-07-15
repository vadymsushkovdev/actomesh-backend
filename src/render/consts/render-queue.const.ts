export const RENDER_QUEUE = 'render';

export const PROCESS_RENDER_JOB = 'process-render';

export type ProcessRenderJobData = {
  renderJobId: number;
};

/**
 * BullMQ rejects purely numeric custom job ids and ids containing ':', so the
 * render id is prefixed with a hyphen to keep a stable, removable id per render.
 */
export const renderQueueJobId = (renderJobId: number): string =>
  `render-${renderJobId}`;
