import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';

export const accessTokenUnauthorizedSwaggerResponseOption = {
  description: 'Access token is missing, expired, or invalid.',
  schema: {
    example: {
      statusCode: 401,
      message: AuthErrorCode.UNAUTHORIZED,
    },
  },
};
