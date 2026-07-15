import { RenderStatus } from '@src/render/enums/render-status.enum';

/** Payload emitted over Socket.IO whenever a render changes state. */
export type RenderEventDto = {
  id: number;
  status: RenderStatus;
  resultPrefix: string | null;
  animationUrl: string | null;
  error: string | null;
};
