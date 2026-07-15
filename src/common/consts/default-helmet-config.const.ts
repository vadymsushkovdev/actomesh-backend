export const defaultHelmetConfig = {
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'no-referrer' },
  xssFilter: true,
  hidePoweredBy: true,
  frameguard: { action: 'deny' },
  noSniff: true,
  dnsPrefetchControl: { allow: false },
} as const;
