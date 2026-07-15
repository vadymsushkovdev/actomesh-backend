export const RENDER_SOCKET_NAMESPACE = 'renders';

export const RENDER_UPDATE_EVENT = 'render:update';

export const userRoom = (userId: number): string => `user:${userId}`;

/**
 * Read straight from process.env (not CustomConfigService) because the
 * `@WebSocketGateway` decorator is evaluated at import time, before Nest DI
 * exists. Comma-separated list; when unset (e.g. local dev) any origin is
 * allowed — auth still requires a valid Cognito token either way.
 */
export const renderSocketAllowedOrigins = ((): string[] | boolean => {
  const origins = (process.env.WS_CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : true;
})();
