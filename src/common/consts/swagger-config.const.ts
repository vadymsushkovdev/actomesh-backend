export const swaggerConfig = {
  title: 'Actomesh Backend',
  description: 'Actomesh backend API documentation',
  version: '1.0',
  path: 'swagger',
  tokens: {
    accessToken: [
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'jwt',
        name: 'Access Token',
        in: 'header',
      },
      'Access Token',
    ],
    refreshToken: [
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'jwt',
        name: 'Refresh Token',
        in: 'header',
      },
      'Refresh Token',
    ],
  },
} as const;
