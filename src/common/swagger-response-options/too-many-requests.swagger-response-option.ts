import { CommonErrorCode } from '@src/common/enums/common-error-code.enum';

export const tooManyRequestsSwaggerResponseOption = {
  schema: {
    example: {
      statusCode: 429,
      message: CommonErrorCode.TOO_MANY_REQUESTS,
    },
  },
  description: 'Too many requests',
};
