import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { tooManyRequestsSwaggerResponseOption } from '@src/common/swagger-response-options/too-many-requests.swagger-response-option';

@Controller()
@ApiTags('Health')
@ApiTooManyRequestsResponse(tooManyRequestsSwaggerResponseOption)
export class AppController {
  constructor() {}

  @Get('health-check')
  @ApiOkResponse({
    description: 'Service is healthy.',
    schema: {
      type: 'boolean',
      example: true,
    },
  })
  public healthCheck(): true {
    return true;
  }
}
